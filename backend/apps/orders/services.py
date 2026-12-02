from decimal import Decimal
from collections import Counter
from django.conf import settings

from django.db import transaction
from django.utils import timezone

from apps.customers.models import Endereco
from apps.delivery.services import EntregaInvalidaError, calcular_frete
from apps.catalog.models import Produto
from apps.store.services import loja_aberta
from apps.notifications.models import NotificacaoAdmin
from apps.notifications.services import registrar_notificacao
from apps.payments.models import FormaPagamento, TransacaoPix
from apps.payments.providers import get_pix_provider
from apps.promotions.services import CupomInvalidoError, calcular_desconto, validar_cupom

from .models import HistoricoStatusPedido, ItemPedido, ItemPedidoAdicional, Pedido, SequenciaPedido


class PedidoError(Exception):
    pass


STATUS_CANCELAVEIS_PELO_CLIENTE = {Pedido.Status.RECEBIDO, Pedido.Status.CONFIRMADO}
STATUS_TERMINAIS = {Pedido.Status.ENTREGUE, Pedido.Status.CANCELADO}

PROXIMO_STATUS = {
    Pedido.Status.RECEBIDO: Pedido.Status.CONFIRMADO,
    Pedido.Status.CONFIRMADO: Pedido.Status.PREPARANDO,
    Pedido.Status.PREPARANDO: Pedido.Status.PRONTO,
    Pedido.Status.PRONTO: Pedido.Status.SAIU_ENTREGA,
    Pedido.Status.SAIU_ENTREGA: Pedido.Status.ENTREGUE,
}


@transaction.atomic
def avancar_status_pedido(pedido: Pedido, *, usuario=None) -> Pedido:
    pedido_atual = Pedido.objects.select_for_update().get(pk=pedido.pk)
    pedido.status = pedido_atual.status
    if pedido.status in STATUS_TERMINAIS:
        raise PedidoError("Esse pedido já está finalizado.")

    proximo = PROXIMO_STATUS.get(pedido.status)
    if proximo == Pedido.Status.SAIU_ENTREGA and pedido.tipo_atendimento != Pedido.TipoAtendimento.DELIVERY:
        proximo = Pedido.Status.ENTREGUE  # retirada/local pulam "saiu para entrega"

    if proximo is None:
        raise PedidoError("Esse pedido já está no último status.")

    pedido.status = proximo
    pedido.save(update_fields=["status"])
    HistoricoStatusPedido.objects.create(pedido=pedido, status=proximo, alterado_por=usuario)
    return pedido


def _registrar_cancelamento(pedido: Pedido, *, motivo: str, usuario) -> Pedido:
    quantidades = Counter()
    for item in pedido.itens.all():
        quantidades[item.produto_id] += item.estoque_reservado
    for produto in Produto.objects.select_for_update().filter(pk__in=quantidades).order_by('pk'):
        if quantidades[produto.pk]:
            produto.estoque += quantidades[produto.pk]
            produto.save(update_fields=['estoque', 'atualizado_em'])
    pedido.status = Pedido.Status.CANCELADO
    pedido.save(update_fields=["status"])
    HistoricoStatusPedido.objects.create(
        pedido=pedido, status=Pedido.Status.CANCELADO, observacao=motivo, alterado_por=usuario
    )
    registrar_notificacao(
        tipo=NotificacaoAdmin.Tipo.PEDIDO_CANCELADO,
        titulo="Pedido cancelado",
        corpo=f"Pedido #{pedido.numero} foi cancelado.",
        pedido=pedido,
    )
    return pedido


@transaction.atomic
def cancelar_pedido_pelo_cliente(pedido: Pedido, *, motivo: str = "", usuario=None) -> Pedido:
    pedido = Pedido.objects.select_for_update().get(pk=pedido.pk)
    if pedido.status not in STATUS_CANCELAVEIS_PELO_CLIENTE:
        raise PedidoError("Esse pedido não pode mais ser cancelado — o preparo já foi iniciado.")
    return _registrar_cancelamento(pedido, motivo=motivo, usuario=usuario)


@transaction.atomic
def cancelar_pedido_pela_loja(pedido: Pedido, *, motivo: str = "", usuario=None) -> Pedido:
    pedido = Pedido.objects.select_for_update().get(pk=pedido.pk)
    if pedido.status in STATUS_TERMINAIS:
        raise PedidoError("Esse pedido já está finalizado.")
    return _registrar_cancelamento(pedido, motivo=motivo, usuario=usuario)


def _gerar_numero() -> str:
    # A linha é travada até a conclusão da compra, inclusive sob concorrência.
    SequenciaPedido.objects.get_or_create(pk=1)
    sequencia = SequenciaPedido.objects.select_for_update().get(pk=1)
    sequencia.ultimo_numero += 1
    while Pedido.objects.filter(numero=f'{sequencia.ultimo_numero:06d}').exists():
        sequencia.ultimo_numero += 1
    sequencia.save(update_fields=['ultimo_numero'])
    return f'{sequencia.ultimo_numero:06d}'


@transaction.atomic
def criar_pedido(dados: dict, usuario=None, cliente_override=None) -> Pedido:
    if not loja_aberta():
        raise PedidoError('A loja está fechada no momento.')
    if cliente_override is not None:
        # Pedido manual criado pelo staff em nome do cliente — não depende da sessão dele.
        cliente = cliente_override
    else:
        cliente = None
        if usuario is not None and usuario.is_authenticated:
            cliente = getattr(usuario, "cliente", None)

    if cliente is not None and cliente.bloqueado:
        raise PedidoError("Este cliente está bloqueado e não pode realizar pedidos.")

    try:
        forma_pagamento = FormaPagamento.objects.get(pk=dados["forma_pagamento_id"], ativo=True)
    except FormaPagamento.DoesNotExist:
        raise PedidoError("Forma de pagamento inválida.")
    if forma_pagamento.tipo == 'online':
        raise PedidoError('O pagamento online ainda não foi configurado.')
    if forma_pagamento.tipo == 'pix' and not settings.DEBUG and settings.PIX_PROVIDER.endswith('.MockPixProvider'):
        raise PedidoError('O pagamento PIX real ainda não foi configurado.')

    tipo_atendimento = dados['tipo_atendimento']
    quantidades = Counter()
    for item in dados['itens']:
        quantidades[item['produto_id'].pk] += item['quantidade']
    produtos = {p.pk: p for p in Produto.objects.select_for_update().filter(pk__in=quantidades).order_by('pk')}
    for produto_id, quantidade in quantidades.items():
        produto = produtos.get(produto_id)
        modalidade = {'delivery': 'disponivel_entrega', 'retirada': 'disponivel_retirada', 'local': 'disponivel_local'}[tipo_atendimento]
        if produto is None or not produto.disponivel or produto.oculto or produto.excluido_em or not getattr(produto, modalidade):
            raise PedidoError('Um produto não está disponível para esta modalidade de atendimento.')
        if produto.controla_estoque:
            if produto.estoque < quantidade:
                raise PedidoError(f'Estoque insuficiente para {produto.nome}.')
            produto.estoque -= quantidade
            produto.save(update_fields=['estoque', 'atualizado_em'])

    # Monta itens e calcula subtotal a partir do preço atual no banco — nunca confia em preço vindo do client.
    itens_montados = []
    subtotal = Decimal("0")
    for item in dados["itens"]:
        produto = produtos[item['produto_id'].pk]
        if not produto.disponivel:
            raise PedidoError(f"O produto '{produto.nome}' não está mais disponível.")

        preco_unitario = produto.preco_atual
        preco_adicionais_unit = Decimal("0")
        adicionais_montados = []
        grupos = {g.pk: g for g in produto.grupos_adicionais.filter(ativo=True)}
        selecionados = Counter()
        vistos = set()
        for adicional in item["adicionais"]:
            item_adicional = adicional["item_adicional_id"]
            if item_adicional.pk in vistos or item_adicional.grupo_id not in grupos:
                raise PedidoError('Adicional inválido para este produto.')
            vistos.add(item_adicional.pk)
            item_adicional.refresh_from_db()
            if not item_adicional.disponivel:
                raise PedidoError(f"O adicional '{item_adicional.nome}' não está mais disponível.")
            qtd = adicional["quantidade"]
            selecionados[item_adicional.grupo_id] += qtd
            adicionais_montados.append(
                {
                    "item_adicional": item_adicional,
                    "nome": item_adicional.nome,
                    "preco_adicional": item_adicional.preco_adicional,
                    "quantidade": qtd,
                }
            )
            preco_adicionais_unit += item_adicional.preco_adicional * qtd

        for grupo in grupos.values():
            quantidade_grupo = selecionados[grupo.pk]
            minimo = max(grupo.quantidade_minima, 1) if grupo.obrigatorio else (grupo.quantidade_minima if quantidade_grupo else 0)
            maximo = min(grupo.quantidade_maxima, 1) if grupo.tipo_selecao == 'unica' else grupo.quantidade_maxima
            if quantidade_grupo < minimo or quantidade_grupo > maximo:
                raise PedidoError(f'Selecione entre {minimo} e {maximo} opções em {grupo.nome}.')
        removidos = item['ingredientes_removidos_ids']
        if produto.ingredientes.filter(pk__in=removidos).count() != len(set(removidos)):
            raise PedidoError('Ingrediente removido não pertence ao produto.')

        quantidade = item["quantidade"]
        subtotal += (preco_unitario + preco_adicionais_unit) * quantidade
        if subtotal > Decimal('99999999.99'):
            raise PedidoError('O valor do pedido ultrapassa o limite permitido.')
        itens_montados.append(
            {
                "produto": produto,
                "subtotal": (preco_unitario + preco_adicionais_unit) * quantidade,
                "nome_produto": produto.nome,
                "preco_unitario": preco_unitario,
                "quantidade": quantidade,
                "observacao": item["observacao"],
                "ingredientes_removidos_ids": item["ingredientes_removidos_ids"],
                "adicionais": adicionais_montados,
            }
        )

    tipo_atendimento = dados["tipo_atendimento"]

    desconto = Decimal("0")
    cupom = None
    codigo_cupom = dados.get("cupom_codigo")
    if codigo_cupom:
        try:
            cupom = validar_cupom(
                codigo_cupom,
                subtotal,
                cliente=cliente,
                tipo_atendimento=tipo_atendimento,
                produtos=[item["produto"] for item in itens_montados],
                bloquear=True,
            )
        except CupomInvalidoError as exc:
            raise PedidoError(str(exc))
        desconto = calcular_desconto(cupom, subtotal, itens=itens_montados)

    taxa_entrega = Decimal("0")
    endereco_snapshot = None

    if tipo_atendimento == Pedido.TipoAtendimento.DELIVERY:
        try:
            resultado_frete = calcular_frete(subtotal, endereco=dados['endereco'])
        except EntregaInvalidaError as exc:
            raise PedidoError(str(exc))
        taxa_entrega = resultado_frete.taxa_entrega
        if cupom and cupom.tipo_desconto == cupom.TipoDesconto.FRETE_GRATIS:
            taxa_entrega = Decimal("0")

        endereco = dados["endereco"]
        endereco_snapshot = {
            "cep": endereco.get("cep", ""),
            "logradouro": endereco["logradouro"],
            "numero": endereco["numero"],
            "complemento": endereco.get("complemento", ""),
            "bairro": endereco["bairro"],
            "cidade": endereco.get("cidade", ""),
            "estado": endereco.get("estado", ""),
            "referencia": endereco.get("referencia", ""),
        }

        if cliente and endereco.get("salvar"):
            Endereco.objects.create(
                cliente=cliente,
                apelido=endereco.get("apelido", ""),
                cep=endereco.get("cep", ""),
                logradouro=endereco["logradouro"],
                numero=endereco["numero"],
                complemento=endereco.get("complemento", ""),
                bairro=endereco["bairro"],
                cidade=endereco.get("cidade", ""),
                estado=endereco.get("estado", ""),
                referencia=endereco.get("referencia", ""),
            )

    total = max(subtotal - desconto + taxa_entrega, Decimal("0"))
    if total > Decimal('99999999.99'):
        raise PedidoError('O valor do pedido ultrapassa o limite permitido.')

    troco_para = dados.get("troco_para") if forma_pagamento.tipo == FormaPagamento.Tipo.DINHEIRO else None

    pedido = Pedido.objects.create(
        numero=_gerar_numero(),
        cliente=cliente,
        nome_contato=dados["nome_contato"],
        telefone_contato=dados["telefone_contato"],
        tipo_atendimento=tipo_atendimento,
        endereco_entrega=endereco_snapshot,
        forma_pagamento=forma_pagamento,
        troco_para=troco_para,
        cupom=cupom,
        subtotal=subtotal,
        desconto=desconto,
        taxa_entrega=taxa_entrega,
        total=total,
        observacao=dados.get("observacao", ""),
    )

    for item in itens_montados:
        item_pedido = ItemPedido.objects.create(
            pedido=pedido,
            produto=item["produto"],
            nome_produto=item["nome_produto"],
            preco_unitario=item["preco_unitario"],
            quantidade=item["quantidade"],
            estoque_reservado=item['quantidade'] if item['produto'].controla_estoque else 0,
            observacao=item["observacao"],
        )
        if item["ingredientes_removidos_ids"]:
            item_pedido.ingredientes_removidos.set(item["ingredientes_removidos_ids"])
        for adicional in item["adicionais"]:
            ItemPedidoAdicional.objects.create(
                item_pedido=item_pedido,
                item_adicional=adicional["item_adicional"],
                nome=adicional["nome"],
                preco_adicional=adicional["preco_adicional"],
                quantidade=adicional["quantidade"],
            )

    HistoricoStatusPedido.objects.create(pedido=pedido, status=Pedido.Status.RECEBIDO)
    registrar_notificacao(
        tipo=NotificacaoAdmin.Tipo.NOVO_PEDIDO,
        titulo="Novo pedido recebido",
        corpo=f"Pedido #{pedido.numero} de {pedido.nome_contato}.",
        pedido=pedido,
    )

    if cupom:
        # Incremento simples (não F()) — o post_save do django-simple-history precisa
        # do valor Python já resolvido pra gravar o histórico, F() quebra esse insert.
        cupom.usos_realizados += 1
        cupom.save(update_fields=["usos_realizados"])

    if forma_pagamento.tipo == FormaPagamento.Tipo.PIX:
        provider = get_pix_provider()
        try:
            cobranca = provider.criar_cobranca(pedido_numero=pedido.numero, valor=total)
        except ValueError as exc:
            raise PedidoError(str(exc))
        TransacaoPix.objects.create(
            pedido=pedido,
            identificador=cobranca.identificador,
            valor=total,
            qr_code_base64=cobranca.qr_code_base64,
            copia_e_cola=cobranca.copia_e_cola,
            expira_em=cobranca.expira_em,
            chave_pix=cobranca.chave_pix,
            nome_beneficiario=cobranca.nome_beneficiario,
            banco=cobranca.banco,
        )

    return pedido
