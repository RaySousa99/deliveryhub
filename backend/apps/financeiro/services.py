from datetime import datetime, timedelta
from decimal import Decimal

from django.db.models import Count, F, Sum
from django.db.models.functions import TruncDate, TruncHour, TruncMonth
from django.utils import timezone

from apps.catalog.models import Produto
from apps.orders.models import ItemPedido, Pedido
from apps.payments.models import FormaPagamento

from .models import Despesa, MovimentoCaixa

PERIODOS_VALIDOS = ("hoje", "ontem", "7d", "30d", "este_mes", "este_ano", "personalizado")


class PeriodoError(Exception):
    pass


def _inicio_do_dia(data):
    return timezone.make_aware(datetime.combine(data, datetime.min.time()))


def _fim_do_dia(data):
    return timezone.make_aware(datetime.combine(data, datetime.max.time()))


def resolver_periodo(periodo, data_inicio=None, data_fim=None):
    """Traduz um dos 7 valores de período (ou um intervalo personalizado) num par de
    datetimes timezone-aware (início do primeiro dia, fim do último dia)."""
    if periodo not in PERIODOS_VALIDOS:
        raise PeriodoError(f"Período inválido: {periodo}")

    hoje = timezone.localdate()

    if periodo == "hoje":
        return _inicio_do_dia(hoje), _fim_do_dia(hoje)
    if periodo == "ontem":
        ontem = hoje - timedelta(days=1)
        return _inicio_do_dia(ontem), _fim_do_dia(ontem)
    if periodo == "7d":
        return _inicio_do_dia(hoje - timedelta(days=6)), _fim_do_dia(hoje)
    if periodo == "30d":
        return _inicio_do_dia(hoje - timedelta(days=29)), _fim_do_dia(hoje)
    if periodo == "este_mes":
        return _inicio_do_dia(hoje.replace(day=1)), _fim_do_dia(hoje)
    if periodo == "este_ano":
        return _inicio_do_dia(hoje.replace(month=1, day=1)), _fim_do_dia(hoje)

    # personalizado
    if not data_inicio or not data_fim:
        raise PeriodoError("Período personalizado exige data_inicio e data_fim.")
    return _inicio_do_dia(data_inicio), _fim_do_dia(data_fim)


def escolher_trunc(inicio, fim):
    duracao = fim - inicio
    if duracao <= timedelta(days=2):
        return TruncHour("criado_em")
    if duracao <= timedelta(days=90):
        return TruncDate("criado_em")
    return TruncMonth("criado_em")


def _pedidos_validos(inicio, fim):
    return Pedido.objects.filter(criado_em__gte=inicio, criado_em__lte=fim).exclude(status=Pedido.Status.CANCELADO)


def _despesas_do_periodo(inicio, fim):
    return Despesa.objects.filter(excluido_em__isnull=True, data__gte=inicio.date(), data__lte=fim.date())


def resumo_financeiro(inicio, fim):
    pedidos = _pedidos_validos(inicio, fim)
    agregado = pedidos.aggregate(
        receita_bruta=Sum("subtotal"),
        receita_liquida=Sum("total"),
        total_fretes=Sum("taxa_entrega"),
        total_descontos=Sum("desconto"),
        total_pedidos=Count("id"),
    )
    total_pedidos = agregado["total_pedidos"] or 0
    receita_bruta = agregado["receita_bruta"] or Decimal("0")
    receita_liquida = agregado["receita_liquida"] or Decimal("0")
    total_fretes = agregado["total_fretes"] or Decimal("0")
    total_descontos = agregado["total_descontos"] or Decimal("0")
    ticket_medio = (receita_liquida / total_pedidos) if total_pedidos else Decimal("0")

    total_cupons = pedidos.filter(cupom__isnull=False).aggregate(total=Sum("desconto"))["total"] or Decimal("0")

    formas = {tipo: Decimal("0") for tipo, _ in FormaPagamento.Tipo.choices}
    for item in pedidos.values("forma_pagamento__tipo").annotate(total=Sum("total")):
        if item["forma_pagamento__tipo"] in formas:
            formas[item["forma_pagamento__tipo"]] = item["total"] or Decimal("0")

    total_despesas = _despesas_do_periodo(inicio, fim).aggregate(total=Sum("valor"))["total"] or Decimal("0")
    lucro_estimado = receita_liquida - total_despesas

    return {
        "receita_bruta": receita_bruta,
        "receita_liquida": receita_liquida,
        "total_pedidos": total_pedidos,
        "ticket_medio": ticket_medio,
        "total_fretes": total_fretes,
        "total_descontos": total_descontos,
        "total_cupons": total_cupons,
        "total_pix": formas[FormaPagamento.Tipo.PIX],
        "total_dinheiro": formas[FormaPagamento.Tipo.DINHEIRO],
        "total_credito": formas[FormaPagamento.Tipo.CREDITO],
        "total_debito": formas[FormaPagamento.Tipo.DEBITO],
        "total_vale_alimentacao": formas[FormaPagamento.Tipo.VALE_ALIMENTACAO],
        "total_vale_refeicao": formas[FormaPagamento.Tipo.VALE_REFEICAO],
        "total_despesas": total_despesas,
        "lucro_estimado": lucro_estimado,
    }


def receita_por_periodo(inicio, fim):
    trunc = escolher_trunc(inicio, fim)
    agregados = (
        _pedidos_validos(inicio, fim)
        .annotate(bucket=trunc)
        .values("bucket")
        .annotate(
            receita_bruta=Sum("subtotal"),
            descontos=Sum("desconto"),
            frete=Sum("taxa_entrega"),
            receita_liquida=Sum("total"),
        )
        .order_by("bucket")
    )
    return list(agregados)


def pedidos_por_periodo(inicio, fim):
    trunc = escolher_trunc(inicio, fim)
    agregados = (
        _pedidos_validos(inicio, fim).annotate(bucket=trunc).values("bucket").annotate(quantidade=Count("id")).order_by("bucket")
    )
    return list(agregados)


def _itens_validos(inicio, fim):
    return ItemPedido.objects.filter(pedido__criado_em__gte=inicio, pedido__criado_em__lte=fim).exclude(
        pedido__status=Pedido.Status.CANCELADO
    )


def vendas_por_categoria(inicio, fim):
    itens_validos = _itens_validos(inicio, fim)

    agregados = list(
        itens_validos.values("produto__categoria_id", "produto__categoria__nome")
        .annotate(quantidade_vendida=Sum("quantidade"), receita=Sum(F("preco_unitario") * F("quantidade")))
        .order_by("-receita")
    )
    receita_total = sum((a["receita"] for a in agregados), Decimal("0"))

    return [
        {
            "categoria_id": item["produto__categoria_id"],
            "nome": item["produto__categoria__nome"],
            "quantidade_vendida": item["quantidade_vendida"],
            "receita": item["receita"],
            "percentual": round(float(item["receita"]) / float(receita_total) * 100, 1) if receita_total else 0,
        }
        for item in agregados
    ]


def produtos_mais_vendidos_periodo(inicio, fim, limite=10):
    itens_validos = _itens_validos(inicio, fim)

    agregados = list(
        itens_validos.values("produto_id")
        .annotate(quantidade_vendida=Sum("quantidade"), receita=Sum(F("preco_unitario") * F("quantidade")))
        .order_by("-quantidade_vendida")[:limite]
    )
    produtos_por_id = Produto.objects.in_bulk([a["produto_id"] for a in agregados])
    receita_total = itens_validos.aggregate(total=Sum(F("preco_unitario") * F("quantidade")))["total"] or Decimal("0")

    resultado = []
    for item in agregados:
        produto = produtos_por_id.get(item["produto_id"])
        if produto is None:
            continue
        resultado.append(
            {
                "produto_id": produto.id,
                "nome": produto.nome,
                "imagem": produto.imagem_principal.url if produto.imagem_principal else None,
                "quantidade_vendida": item["quantidade_vendida"],
                "receita": item["receita"],
                "percentual": round(float(item["receita"]) / float(receita_total) * 100, 1) if receita_total else 0,
            }
        )
    return resultado


def formas_pagamento_periodo(inicio, fim):
    agregados = list(
        _pedidos_validos(inicio, fim)
        .values("forma_pagamento__tipo", "forma_pagamento__nome_exibicao")
        .annotate(quantidade=Count("id"), total=Sum("total"))
        .order_by("-quantidade")
    )
    total_pedidos = sum(item["quantidade"] for item in agregados)
    for item in agregados:
        item["percentual"] = round(item["quantidade"] / total_pedidos * 100, 1) if total_pedidos else 0
    return agregados


def relatorio_diario(inicio, fim):
    agregados = (
        _pedidos_validos(inicio, fim)
        .annotate(dia=TruncDate("criado_em"))
        .values("dia")
        .annotate(quantidade_pedidos=Count("id"), receita=Sum("total"))
        .order_by("-dia")
    )

    despesas_por_dia = dict(
        _despesas_do_periodo(inicio, fim).values("data").annotate(total=Sum("valor")).values_list("data", "total")
    )

    resultado = []
    for item in agregados:
        despesas_dia = despesas_por_dia.get(item["dia"]) or Decimal("0")
        receita = item["receita"] or Decimal("0")
        resultado.append(
            {
                "data": item["dia"],
                "quantidade_pedidos": item["quantidade_pedidos"],
                "receita": receita,
                "lucro_estimado": receita - despesas_dia,
            }
        )
    return resultado


def resumo_do_dia(data):
    inicio, fim = _inicio_do_dia(data), _fim_do_dia(data)
    resumo = resumo_financeiro(inicio, fim)
    pedidos = _pedidos_validos(inicio, fim)

    clientes_atendidos = pedidos.exclude(cliente__isnull=True).values("cliente").distinct().count()

    produtos = produtos_mais_vendidos_periodo(inicio, fim, limite=1)
    categorias = vendas_por_categoria(inicio, fim)
    formas = formas_pagamento_periodo(inicio, fim)

    return {
        "data": data,
        "total_pedidos": resumo["total_pedidos"],
        "faturamento": resumo["receita_liquida"],
        "fretes": resumo["total_fretes"],
        "descontos": resumo["total_descontos"],
        "clientes_atendidos": clientes_atendidos,
        "ticket_medio": resumo["ticket_medio"],
        "produto_mais_vendido": produtos[0]["nome"] if produtos else None,
        "categoria_mais_vendida": categorias[0]["nome"] if categorias else None,
        "forma_pagamento_mais_utilizada": formas[0]["forma_pagamento__nome_exibicao"] if formas else None,
        "lucro_estimado": resumo["lucro_estimado"],
    }


def fluxo_de_caixa(inicio, fim):
    total_pedidos = _pedidos_validos(inicio, fim).aggregate(total=Sum("total"))["total"] or Decimal("0")

    movimentos = MovimentoCaixa.objects.filter(criado_em__gte=inicio, criado_em__lte=fim)
    total_suprimentos = (
        movimentos.filter(tipo=MovimentoCaixa.Tipo.SUPRIMENTO).aggregate(total=Sum("valor"))["total"] or Decimal("0")
    )
    total_sangrias = movimentos.filter(tipo=MovimentoCaixa.Tipo.SANGRIA).aggregate(total=Sum("valor"))["total"] or Decimal("0")

    total_despesas = _despesas_do_periodo(inicio, fim).aggregate(total=Sum("valor"))["total"] or Decimal("0")

    entradas_total = total_pedidos + total_suprimentos
    saidas_total = total_despesas + total_sangrias

    return {
        "entradas": {"pedidos": total_pedidos, "suprimentos": total_suprimentos, "total": entradas_total},
        "saidas": {"despesas": total_despesas, "sangrias": total_sangrias, "total": saidas_total},
        "saldo": entradas_total - saidas_total,
    }


def calcular_fechamento(data):
    inicio, fim = _inicio_do_dia(data), _fim_do_dia(data)
    fluxo = fluxo_de_caixa(inicio, fim)
    return {"entradas": fluxo["entradas"]["total"], "saidas": fluxo["saidas"]["total"]}
