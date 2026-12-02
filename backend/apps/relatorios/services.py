from datetime import datetime, timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db.models import Avg, Count, DurationField, ExpressionWrapper, F, OuterRef, Q, Subquery, Sum
from django.db.models.functions import Coalesce, ExtractHour, ExtractWeekDay
from django.utils import timezone

from apps.catalog.models import Produto
from apps.customers.models import Cliente
from apps.financeiro import services as financeiro_services
from apps.orders.models import HistoricoStatusPedido, ItemPedido, Pedido

User = get_user_model()

TIPOS_COMPARATIVO = ("hoje_ontem", "semana_atual_semana_anterior", "mes_atual_mes_anterior", "ano_atual_ano_anterior")

DIAS_SEMANA = {
    1: "Domingo",
    2: "Segunda-feira",
    3: "Terça-feira",
    4: "Quarta-feira",
    5: "Quinta-feira",
    6: "Sexta-feira",
    7: "Sábado",
}


class ComparativoError(Exception):
    pass


def _inicio_do_dia(data):
    return timezone.make_aware(datetime.combine(data, datetime.min.time()))


def _fim_do_dia(data):
    return timezone.make_aware(datetime.combine(data, datetime.max.time()))


def _variacao_percentual(atual, anterior):
    if atual is None or anterior is None or not anterior:
        return None
    return round((float(atual) - float(anterior)) / float(anterior) * 100, 1)


def _pedidos_validos(inicio, fim):
    return Pedido.objects.filter(criado_em__gte=inicio, criado_em__lte=fim).exclude(status=Pedido.Status.CANCELADO)


def _itens_validos(inicio, fim):
    return ItemPedido.objects.filter(pedido__criado_em__gte=inicio, pedido__criado_em__lte=fim).exclude(
        pedido__status=Pedido.Status.CANCELADO
    )


def _primeiro_status_subquery(status):
    return (
        HistoricoStatusPedido.objects.filter(pedido=OuterRef("pk"), status=status).order_by("criado_em").values("criado_em")[:1]
    )


def _tempo_medio_entre_status(inicio, fim, status_de, status_ate):
    """Média, entre os pedidos criados no período, do tempo decorrido entre a primeira marca
    de status_de e a primeira de status_ate no histórico de cada pedido. Generaliza a mesma
    técnica de apps/dashboard/services.py::_tempo_medio_preparo_minutos pra um intervalo."""
    de_sub = _primeiro_status_subquery(status_de)
    ate_sub = _primeiro_status_subquery(status_ate)

    media = (
        Pedido.objects.filter(criado_em__gte=inicio, criado_em__lte=fim)
        .annotate(inicio_evento=Subquery(de_sub), fim_evento=Subquery(ate_sub))
        .filter(inicio_evento__isnull=False, fim_evento__isnull=False, fim_evento__gt=F("inicio_evento"))
        .annotate(duracao=ExpressionWrapper(F("fim_evento") - F("inicio_evento"), output_field=DurationField()))
        .aggregate(media=Avg("duracao"))["media"]
    )
    if media is None:
        return None
    return round(media.total_seconds() / 60, 1)


def _tempo_medio_ate_entrega(inicio, fim):
    """Média de (primeiro registro ENTREGUE no histórico − criado_em do pedido), só pedidos
    delivery — usada tanto no Relatório de Pedidos quanto no de Entregas."""
    entregue_sub = _primeiro_status_subquery(Pedido.Status.ENTREGUE)

    media = (
        Pedido.objects.filter(criado_em__gte=inicio, criado_em__lte=fim, tipo_atendimento=Pedido.TipoAtendimento.DELIVERY)
        .annotate(entregue_em=Subquery(entregue_sub))
        .filter(entregue_em__isnull=False, entregue_em__gt=F("criado_em"))
        .annotate(duracao=ExpressionWrapper(F("entregue_em") - F("criado_em"), output_field=DurationField()))
        .aggregate(media=Avg("duracao"))["media"]
    )
    if media is None:
        return None
    return round(media.total_seconds() / 60, 1)


def relatorio_pedidos(inicio, fim):
    pedidos_periodo = Pedido.objects.filter(criado_em__gte=inicio, criado_em__lte=fim)
    validos = pedidos_periodo.exclude(status=Pedido.Status.CANCELADO)

    total_validos = validos.count()
    receita_liquida = validos.aggregate(total=Sum("total"))["total"] or Decimal("0")

    return {
        "total_pedidos": pedidos_periodo.count(),
        "finalizados": pedidos_periodo.filter(status=Pedido.Status.ENTREGUE).count(),
        "cancelados": pedidos_periodo.filter(status=Pedido.Status.CANCELADO).count(),
        "em_preparo": pedidos_periodo.filter(status=Pedido.Status.PREPARANDO).count(),
        "por_tipo": {
            "delivery": validos.filter(tipo_atendimento=Pedido.TipoAtendimento.DELIVERY).count(),
            "retirada": validos.filter(tipo_atendimento=Pedido.TipoAtendimento.RETIRADA).count(),
            "local": validos.filter(tipo_atendimento=Pedido.TipoAtendimento.LOCAL).count(),
        },
        "tempo_medio_preparo_minutos": _tempo_medio_entre_status(
            inicio, fim, Pedido.Status.PREPARANDO, Pedido.Status.PRONTO
        ),
        "tempo_medio_entrega_minutos": _tempo_medio_ate_entrega(inicio, fim),
        "ticket_medio": (receita_liquida / total_validos) if total_validos else Decimal("0"),
    }


def relatorio_produtos(inicio, fim, limite=20):
    agregados = list(
        _itens_validos(inicio, fim)
        .values("produto_id")
        .annotate(quantidade_vendida=Sum("quantidade"), receita=Sum(F("preco_unitario") * F("quantidade")))
    )
    produtos_por_id = Produto.objects.in_bulk([a["produto_id"] for a in agregados])

    linhas = []
    for item in agregados:
        produto = produtos_por_id.get(item["produto_id"])
        if produto is None:
            continue
        linhas.append(
            {
                "produto_id": produto.id,
                "nome": produto.nome,
                "categoria": produto.categoria.nome,
                "imagem": produto.imagem_principal.url if produto.imagem_principal else None,
                "quantidade_vendida": item["quantidade_vendida"],
                "receita": item["receita"] or Decimal("0"),
            }
        )

    ids_vendidos = {item["produto_id"] for item in agregados}
    sem_vendas = list(
        Produto.objects.ativos()
        .filter(disponivel=True)
        .exclude(id__in=ids_vendidos)
        .select_related("categoria")
        .values("id", "nome", "categoria__nome")[:limite]
    )

    return {
        "mais_vendidos": sorted(linhas, key=lambda x: x["quantidade_vendida"], reverse=True)[:limite],
        "menos_vendidos": sorted(linhas, key=lambda x: x["quantidade_vendida"])[:limite],
        "maior_faturamento": sorted(linhas, key=lambda x: x["receita"], reverse=True)[:limite],
        "sem_vendas": [
            {"produto_id": p["id"], "nome": p["nome"], "categoria": p["categoria__nome"]} for p in sem_vendas
        ],
    }


def relatorio_clientes(inicio, fim):
    limite_inatividade = timezone.now() - timedelta(days=60)

    novos = Cliente.objects.ativos().filter(criado_em__gte=inicio, criado_em__lte=fim).count()

    pedidos_periodo = (
        Pedido.objects.filter(criado_em__gte=inicio, criado_em__lte=fim)
        .exclude(status=Pedido.Status.CANCELADO)
        .exclude(cliente__isnull=True)
    )
    recorrentes = pedidos_periodo.values("cliente").annotate(qtd=Count("id")).filter(qtd__gte=2).count()

    clientes_ativos_ids = (
        Pedido.objects.filter(criado_em__gte=limite_inatividade)
        .exclude(status=Pedido.Status.CANCELADO)
        .exclude(cliente__isnull=True)
        .values_list("cliente_id", flat=True)
        .distinct()
    )
    inativos = Cliente.objects.ativos().exclude(id__in=clientes_ativos_ids).count()

    vip = Cliente.objects.ativos().filter(etiquetas__nome__iexact="VIP").distinct().count()

    filtro_periodo_valido = Q(pedidos__criado_em__gte=inicio, pedidos__criado_em__lte=fim) & ~Q(
        pedidos__status=Pedido.Status.CANCELADO
    )
    maior_gasto = list(
        Cliente.objects.ativos()
        .annotate(
            total_gasto_periodo=Coalesce(Sum("pedidos__total", filter=filtro_periodo_valido), Decimal("0")),
            total_pedidos_periodo=Count("pedidos", filter=filtro_periodo_valido),
        )
        .filter(total_gasto_periodo__gt=0)
        .order_by("-total_gasto_periodo")[:10]
        .values("id", "nome", "total_gasto_periodo", "total_pedidos_periodo")
    )

    receita_clientes = pedidos_periodo.aggregate(total=Sum("total"))["total"] or Decimal("0")
    clientes_distintos = pedidos_periodo.values("cliente").distinct().count()

    return {
        "novos": novos,
        "recorrentes": recorrentes,
        "inativos": inativos,
        "vip": vip,
        "maior_gasto": [
            {
                "cliente_id": c["id"],
                "nome": c["nome"],
                "total_gasto": c["total_gasto_periodo"],
                "total_pedidos": c["total_pedidos_periodo"],
            }
            for c in maior_gasto
        ],
        "ticket_medio_por_cliente": (receita_clientes / clientes_distintos) if clientes_distintos else Decimal("0"),
    }


def relatorio_entregas(inicio, fim):
    validos = _pedidos_validos(inicio, fim)
    valor_fretes = validos.aggregate(total=Sum("taxa_entrega"))["total"] or Decimal("0")

    bairros = list(
        validos.filter(tipo_atendimento=Pedido.TipoAtendimento.DELIVERY)
        .exclude(endereco_entrega__isnull=True)
        .values("endereco_entrega__bairro")
        .annotate(quantidade=Count("id"))
        .order_by("-quantidade")[:10]
    )

    return {
        "quantidade_entregas": validos.filter(tipo_atendimento=Pedido.TipoAtendimento.DELIVERY).count(),
        "quantidade_retiradas": validos.filter(tipo_atendimento=Pedido.TipoAtendimento.RETIRADA).count(),
        "quantidade_local": validos.filter(tipo_atendimento=Pedido.TipoAtendimento.LOCAL).count(),
        "tempo_medio_entrega_minutos": _tempo_medio_ate_entrega(inicio, fim),
        "valor_fretes": valor_fretes,
        "bairros_ranking": [
            {"bairro": b["endereco_entrega__bairro"] or "Não informado", "quantidade": b["quantidade"]} for b in bairros
        ],
    }


def relatorio_funcionarios(inicio, fim):
    """Estrutura inicial sobre HistoricoStatusPedido.alterado_por (já preenchido em toda
    mudança de status, ver apps/orders/services.py) — sem depender de nenhum campo novo."""
    historico_periodo = HistoricoStatusPedido.objects.filter(criado_em__gte=inicio, criado_em__lte=fim, alterado_por__isnull=False)
    usuarios = User.objects.filter(id__in=historico_periodo.values_list("alterado_por_id", flat=True).distinct())

    resultado = []
    for usuario in usuarios:
        eventos = historico_periodo.filter(alterado_por=usuario)
        duracao_media = (
            eventos.filter(status=Pedido.Status.ENTREGUE)
            .annotate(duracao=ExpressionWrapper(F("criado_em") - F("pedido__criado_em"), output_field=DurationField()))
            .aggregate(media=Avg("duracao"))["media"]
        )
        resultado.append(
            {
                "usuario_id": usuario.id,
                "nome": usuario.get_full_name() or usuario.username,
                "pedidos_atendidos": eventos.values("pedido").distinct().count(),
                "finalizados": eventos.filter(status=Pedido.Status.ENTREGUE).count(),
                "cancelados": eventos.filter(status=Pedido.Status.CANCELADO).count(),
                "tempo_medio_atendimento_minutos": round(duracao_media.total_seconds() / 60, 1) if duracao_media else None,
            }
        )

    resultado.sort(key=lambda x: x["pedidos_atendidos"], reverse=True)
    return resultado


def _intervalo_comparativo(tipo):
    if tipo not in TIPOS_COMPARATIVO:
        raise ComparativoError(f"Tipo de comparativo inválido: {tipo}")

    hoje = timezone.localdate()

    if tipo == "hoje_ontem":
        atual_ini = atual_fim = hoje
        anterior_ini = anterior_fim = hoje - timedelta(days=1)
    elif tipo == "semana_atual_semana_anterior":
        inicio_semana = hoje - timedelta(days=hoje.weekday())
        atual_ini, atual_fim = inicio_semana, hoje
        anterior_ini = inicio_semana - timedelta(days=7)
        anterior_fim = inicio_semana - timedelta(days=1)
    elif tipo == "mes_atual_mes_anterior":
        atual_ini = hoje.replace(day=1)
        atual_fim = hoje
        ultimo_dia_mes_anterior = atual_ini - timedelta(days=1)
        anterior_ini = ultimo_dia_mes_anterior.replace(day=1)
        anterior_fim = ultimo_dia_mes_anterior
    else:  # ano_atual_ano_anterior
        atual_ini = hoje.replace(month=1, day=1)
        atual_fim = hoje
        anterior_ini = atual_ini.replace(year=atual_ini.year - 1)
        anterior_fim = atual_fim.replace(year=atual_fim.year - 1)

    return (_inicio_do_dia(atual_ini), _fim_do_dia(atual_fim)), (_inicio_do_dia(anterior_ini), _fim_do_dia(anterior_fim))


def _metricas_resumo(inicio, fim):
    validos = _pedidos_validos(inicio, fim)
    total_pedidos = validos.count()
    receita_liquida = validos.aggregate(total=Sum("total"))["total"] or Decimal("0")
    return {
        "total_pedidos": total_pedidos,
        "receita_liquida": receita_liquida,
        "ticket_medio": (receita_liquida / total_pedidos) if total_pedidos else Decimal("0"),
    }


def comparativo(tipo):
    (atual_ini, atual_fim), (anterior_ini, anterior_fim) = _intervalo_comparativo(tipo)
    atual = _metricas_resumo(atual_ini, atual_fim)
    anterior = _metricas_resumo(anterior_ini, anterior_fim)
    return {
        "atual": atual,
        "anterior": anterior,
        "variacao_percentual": {campo: _variacao_percentual(atual[campo], anterior[campo]) for campo in atual},
    }


def rankings(inicio, fim, limite=10):
    produtos = relatorio_produtos(inicio, fim, limite=limite)
    clientes = relatorio_clientes(inicio, fim)
    entregas = relatorio_entregas(inicio, fim)

    return {
        "produtos": produtos["mais_vendidos"],
        "categorias": financeiro_services.vendas_por_categoria(inicio, fim)[:limite],
        "clientes": clientes["maior_gasto"],
        "bairros": entregas["bairros_ranking"],
        "formas_pagamento": financeiro_services.formas_pagamento_periodo(inicio, fim)[:limite],
    }


def insights(inicio, fim):
    produtos = relatorio_produtos(inicio, fim, limite=1)
    categorias = financeiro_services.vendas_por_categoria(inicio, fim)
    formas = financeiro_services.formas_pagamento_periodo(inicio, fim)
    entregas = relatorio_entregas(inicio, fim)
    validos = _pedidos_validos(inicio, fim)

    melhor_dia = (
        validos.annotate(dia_semana=ExtractWeekDay("criado_em"))
        .values("dia_semana")
        .annotate(receita=Sum("total"))
        .order_by("-receita")
        .first()
    )
    melhor_horario = (
        validos.annotate(hora=ExtractHour("criado_em")).values("hora").annotate(receita=Sum("total")).order_by("-receita").first()
    )

    duracao = fim - inicio
    periodo_anterior_fim = inicio - timedelta(microseconds=1)
    periodo_anterior_inicio = periodo_anterior_fim - duracao
    receita_atual = validos.aggregate(total=Sum("total"))["total"] or Decimal("0")
    receita_anterior = (
        Pedido.objects.filter(criado_em__gte=periodo_anterior_inicio, criado_em__lte=periodo_anterior_fim)
        .exclude(status=Pedido.Status.CANCELADO)
        .aggregate(total=Sum("total"))["total"]
        or Decimal("0")
    )

    return {
        "produto_mais_vendido": produtos["mais_vendidos"][0]["nome"] if produtos["mais_vendidos"] else None,
        "categoria_que_mais_faturou": categorias[0]["nome"] if categorias else None,
        "forma_pagamento_mais_utilizada": formas[0]["forma_pagamento__nome_exibicao"] if formas else None,
        "melhor_dia_semana": DIAS_SEMANA.get(melhor_dia["dia_semana"]) if melhor_dia else None,
        "melhor_horario": f"{melhor_horario['hora']:02d}h" if melhor_horario else None,
        "bairro_maior_numero_pedidos": entregas["bairros_ranking"][0]["bairro"] if entregas["bairros_ranking"] else None,
        "crescimento_receita_percentual": _variacao_percentual(receita_atual, receita_anterior),
    }
