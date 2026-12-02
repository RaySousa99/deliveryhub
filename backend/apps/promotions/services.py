from decimal import Decimal

from django.db.models import Q
from django.utils import timezone

from .models import Cupom, Promocao


class CupomInvalidoError(Exception):
    pass


def promocoes_ativas():
    """Promoções vigentes agora: dentro da janela de datas, do horário (happy hour)
    e do dia da semana configurados. Centraliza a regra pra não duplicar em cada
    lugar que precisa saber "o que está ativo agora" (viewset, futuro cálculo de
    desconto no carrinho)."""

    agora = timezone.now()
    hoje_local = timezone.localtime(agora)

    qs = Promocao.objects.filter(ativo=True).filter(
        Q(valido_de__isnull=True) | Q(valido_de__lte=agora)
    ).filter(Q(valido_ate__isnull=True) | Q(valido_ate__gte=agora))

    ativas = []
    hora_atual = hoje_local.time()
    dia_atual = hoje_local.weekday()

    for promocao in qs:
        if promocao.dias_semana and dia_atual not in promocao.dias_semana:
            continue
        if promocao.hora_inicio and promocao.hora_fim:
            if not (promocao.hora_inicio <= hora_atual <= promocao.hora_fim):
                continue
        ativas.append(promocao)

    return ativas


def _cliente_e_novo(cliente) -> bool:
    """'Novo' = nunca fez um pedido válido antes — mais correto pra desconto de
    primeira compra do que 'cadastrado há poucos dias' (cliente pode se cadastrar e
    fazer vários pedidos na mesma semana e deixar de ser 'novo')."""
    from apps.orders.models import Pedido

    return not Pedido.objects.exclude(status=Pedido.Status.CANCELADO).filter(cliente=cliente).exists()


def validar_cupom(codigo: str, subtotal: Decimal, cliente=None, tipo_atendimento=None, produtos=None, bloquear=False) -> Cupom:
    """Levanta CupomInvalidoError com uma mensagem amigável em cada regra que falhar —
    o checkout mostra essa mensagem direto no campo de cupom. Chamada tanto pela
    pré-validação (CupomValidarView) quanto na hora de fato de criar o pedido
    (apps.orders.services.criar_pedido) — as duas precisam passar tipo_atendimento e
    produtos pra regra de segmentação valer nos dois lugares, não só na prévia."""

    try:
        qs = Cupom.objects.select_for_update() if bloquear else Cupom.objects
        cupom = qs.get(codigo__iexact=codigo.strip())
    except Cupom.DoesNotExist:
        raise CupomInvalidoError("Cupom não encontrado.")

    agora = timezone.now()

    if not cupom.ativo:
        raise CupomInvalidoError("Este cupom não está mais ativo.")
    if cupom.valido_de and agora < cupom.valido_de:
        raise CupomInvalidoError("Este cupom ainda não é válido.")
    if cupom.valido_ate and agora > cupom.valido_ate:
        raise CupomInvalidoError("Este cupom expirou.")
    if subtotal < cupom.valor_minimo_pedido:
        raise CupomInvalidoError(f"Pedido mínimo de R$ {cupom.valor_minimo_pedido} para usar este cupom.")
    if cupom.limite_uso_total is not None and cupom.usos_realizados >= cupom.limite_uso_total:
        raise CupomInvalidoError("Este cupom atingiu o limite de usos.")

    if cliente is not None:
        usos_cliente = cupom.pedidos.filter(cliente=cliente).count()
        if usos_cliente >= cupom.limite_uso_por_cliente:
            raise CupomInvalidoError("Você já utilizou este cupom.")

    if cupom.restringir_tipo_atendimento and tipo_atendimento is not None:
        if tipo_atendimento != cupom.restringir_tipo_atendimento:
            raise CupomInvalidoError(
                f"Este cupom é válido apenas para {cupom.get_restringir_tipo_atendimento_display()}."
            )

    if cupom.publico_alvo != Cupom.PublicoAlvo.TODOS:
        if cliente is None:
            raise CupomInvalidoError("Este cupom é exclusivo para clientes cadastrados.")
        if cupom.publico_alvo == Cupom.PublicoAlvo.NOVOS_CLIENTES and not _cliente_e_novo(cliente):
            raise CupomInvalidoError("Este cupom é exclusivo para novos clientes.")

    if cupom.aplicacao != Cupom.Aplicacao.TODOS:
        produtos = produtos or []
        if cupom.aplicacao == Cupom.Aplicacao.CATEGORIAS:
            categorias_permitidas = set(cupom.categorias.values_list("id", flat=True))
            if not any(p.categoria_id in categorias_permitidas for p in produtos):
                raise CupomInvalidoError("Este cupom não se aplica aos produtos do seu carrinho.")
        elif cupom.aplicacao == Cupom.Aplicacao.PRODUTOS:
            produtos_permitidos = set(cupom.produtos.values_list("id", flat=True))
            if not any(p.id in produtos_permitidos for p in produtos):
                raise CupomInvalidoError("Este cupom não se aplica aos produtos do seu carrinho.")

    return cupom


def calcular_desconto(cupom: Cupom, subtotal: Decimal, itens=None) -> Decimal:
    if cupom.aplicacao != Cupom.Aplicacao.TODOS:
        if itens is None:
            raise CupomInvalidoError('Informe os itens do carrinho para calcular este cupom.')
        permitidos = set(cupom.produtos.values_list('id', flat=True)) if cupom.aplicacao == Cupom.Aplicacao.PRODUTOS else set(cupom.categorias.values_list('id', flat=True))
        subtotal = sum((item['subtotal'] for item in itens if (item['produto'].pk if cupom.aplicacao == Cupom.Aplicacao.PRODUTOS else item['produto'].categoria_id) in permitidos), Decimal('0'))
    if cupom.tipo_desconto == Cupom.TipoDesconto.PERCENTUAL:
        return (subtotal * cupom.valor / Decimal("100")).quantize(Decimal("0.01"))
    if cupom.tipo_desconto == Cupom.TipoDesconto.VALOR_FIXO:
        return min(cupom.valor, subtotal)
    return Decimal("0")  # frete_gratis não desconta do subtotal, zera a taxa de entrega à parte
