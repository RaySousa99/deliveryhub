from datetime import timedelta
from decimal import Decimal
import shutil
from pathlib import Path
from django.conf import settings
from config.release import RELEASE

from django.db import connection
from django.db.models import Avg, Count, DurationField, ExpressionWrapper, F, OuterRef, Q, Subquery, Sum
from django.db.models.functions import TruncDate, TruncHour, TruncMonth
from django.utils import timezone

from apps.accounts.models import Funcionario
from apps.catalog.models import Categoria, Ingrediente, Produto
from apps.customers.models import Cliente
from apps.orders.models import HistoricoStatusPedido, ItemPedido, Pedido

STATUS_TERMINAIS = [Pedido.Status.ENTREGUE, Pedido.Status.CANCELADO]


def _variacao_percentual(atual, anterior):
    if atual is None or anterior is None or not anterior:
        return None
    return round((float(atual) - float(anterior)) / float(anterior) * 100, 1)


def _tempo_medio_preparo_minutos(data):
    """Média, entre os pedidos do dia, do tempo decorrido entre a primeira marca de
    status 'preparando' e a primeira de 'pronto' no histórico de cada pedido."""
    preparando = (
        HistoricoStatusPedido.objects.filter(pedido=OuterRef("pk"), status=Pedido.Status.PREPARANDO)
        .order_by("criado_em")
        .values("criado_em")[:1]
    )
    pronto = (
        HistoricoStatusPedido.objects.filter(pedido=OuterRef("pk"), status=Pedido.Status.PRONTO)
        .order_by("criado_em")
        .values("criado_em")[:1]
    )

    media = (
        Pedido.objects.filter(criado_em__date=data)
        .annotate(inicio_preparo=Subquery(preparando), fim_preparo=Subquery(pronto))
        .filter(inicio_preparo__isnull=False, fim_preparo__isnull=False, fim_preparo__gt=F("inicio_preparo"))
        .annotate(duracao=ExpressionWrapper(F("fim_preparo") - F("inicio_preparo"), output_field=DurationField()))
        .aggregate(media=Avg("duracao"))["media"]
    )
    if media is None:
        return None
    return round(media.total_seconds() / 60, 1)


def _metricas_do_dia(data):
    pedidos_dia = Pedido.objects.filter(criado_em__date=data)
    pedidos_validos = pedidos_dia.exclude(status=Pedido.Status.CANCELADO)
    total_validos = pedidos_validos.count()

    faturamento = pedidos_validos.aggregate(total=Sum("total"))["total"] or Decimal("0")
    clientes_atendidos = pedidos_validos.exclude(cliente__isnull=True).values("cliente").distinct().count()

    return {
        "pedidos": pedidos_dia.count(),
        "faturamento": faturamento,
        "em_preparacao": pedidos_dia.filter(status=Pedido.Status.PREPARANDO).count(),
        "finalizados": pedidos_dia.filter(status=Pedido.Status.ENTREGUE).count(),
        "cancelados": pedidos_dia.filter(status=Pedido.Status.CANCELADO).count(),
        "clientes_atendidos": clientes_atendidos,
        "ticket_medio": (faturamento / total_validos) if total_validos else Decimal("0"),
        "tempo_medio_preparo_minutos": _tempo_medio_preparo_minutos(data),
    }


def resumo_hoje():
    hoje = timezone.localdate()
    ontem = hoje - timedelta(days=1)
    m_hoje = _metricas_do_dia(hoje)
    m_ontem = _metricas_do_dia(ontem)

    return {
        campo: {
            "valor": m_hoje[campo],
            "valor_ontem": m_ontem[campo],
            "variacao_percentual": _variacao_percentual(m_hoje[campo], m_ontem[campo]),
        }
        for campo in m_hoje
    }


def pedidos_recentes(limite=10):
    return Pedido.objects.select_related("forma_pagamento").order_by("-criado_em")[:limite]


def pedidos_em_andamento(limite=None):
    qs = (
        Pedido.objects.select_related("forma_pagamento")
        .exclude(status__in=STATUS_TERMINAIS)
        .order_by("-criado_em")
    )
    return qs[:limite] if limite else qs


def produtos_mais_vendidos(limite=5):
    itens_validos = ItemPedido.objects.exclude(pedido__status=Pedido.Status.CANCELADO)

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
                "produto": produto,
                "quantidade_vendida": item["quantidade_vendida"],
                "receita": item["receita"],
                "percentual": round(float(item["receita"]) / float(receita_total) * 100, 1) if receita_total else 0,
            }
        )
    return resultado


def categorias_mais_vendidas():
    itens_validos = ItemPedido.objects.exclude(pedido__status=Pedido.Status.CANCELADO)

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


PERIODOS_FATURAMENTO = ("hoje", "7d", "30d", "12m")


def faturamento(periodo="hoje"):
    if periodo not in PERIODOS_FATURAMENTO:
        raise ValueError(f"Período inválido: {periodo}")

    agora = timezone.now()
    pedidos_validos = Pedido.objects.exclude(status=Pedido.Status.CANCELADO)

    if periodo == "hoje":
        inicio = timezone.localtime(agora).replace(hour=0, minute=0, second=0, microsecond=0)
        trunc = TruncHour("criado_em")
    elif periodo == "7d":
        inicio = agora - timedelta(days=7)
        trunc = TruncDate("criado_em")
    elif periodo == "30d":
        inicio = agora - timedelta(days=30)
        trunc = TruncDate("criado_em")
    else:  # "12m"
        inicio = agora - timedelta(days=365)
        trunc = TruncMonth("criado_em")

    agregados = (
        pedidos_validos.filter(criado_em__gte=inicio)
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


def formas_pagamento(dias=30):
    desde = timezone.now() - timedelta(days=dias)
    agregados = list(
        Pedido.objects.exclude(status=Pedido.Status.CANCELADO)
        .filter(criado_em__gte=desde)
        .values("forma_pagamento__tipo", "forma_pagamento__nome_exibicao")
        .annotate(quantidade=Count("id"), total=Sum("total"))
        .order_by("-quantidade")
    )
    total_pedidos = sum(item["quantidade"] for item in agregados)
    for item in agregados:
        item["percentual"] = round(item["quantidade"] / total_pedidos * 100, 1) if total_pedidos else 0
    return agregados


def movimento_por_hora():
    hoje = timezone.localdate()
    agregados = (
        Pedido.objects.filter(criado_em__date=hoje)
        .annotate(hora=TruncHour("criado_em"))
        .values("hora")
        .annotate(quantidade=Count("id"))
    )
    por_hora = {item["hora"].hour: item["quantidade"] for item in agregados}
    return [{"hora": h, "quantidade": por_hora.get(h, 0)} for h in range(24)]


def clientes_resumo():
    hoje = timezone.localdate()
    novos_hoje = Cliente.objects.filter(criado_em__date=hoje).count()
    total_cadastrados = Cliente.objects.count()

    pedidos_validos = Pedido.objects.exclude(status=Pedido.Status.CANCELADO).exclude(cliente__isnull=True)
    recorrentes = pedidos_validos.values("cliente").annotate(qtd=Count("id")).filter(qtd__gt=1).count()

    cliente_destaque = (
        Cliente.objects.annotate(
            total_gasto=Sum("pedidos__total", filter=~Q(pedidos__status=Pedido.Status.CANCELADO))
        )
        .filter(total_gasto__isnull=False)
        .order_by("-total_gasto")
        .first()
    )

    return {
        "novos_hoje": novos_hoje,
        "recorrentes": recorrentes,
        "total_cadastrados": total_cadastrados,
        "cliente_destaque": cliente_destaque,
    }


def estatisticas_empresa():
    return {
        "total_produtos": Produto.objects.count(),
        "total_categorias": Categoria.objects.count(),
        "total_ingredientes": Ingrediente.objects.count(),
        "total_clientes": Cliente.objects.count(),
        "total_pedidos": Pedido.objects.count(),
        "total_funcionarios": Funcionario.objects.filter(ativo=True).count(),
    }


def info_sistema():
    banco_conectado = True
    try:
        connection.ensure_connection()
    except Exception:
        banco_conectado = False

    from apps.backups.services import ultimo_backup

    backup = ultimo_backup() if banco_conectado else None
    disco = None
    descricao_disco = None
    try:
        pasta = Path(settings.BACKUP_ROOT).resolve()
        while not pasta.exists() and pasta != pasta.parent:
            pasta = pasta.parent
        uso = shutil.disk_usage(pasta)
        disco = {'total_bytes': uso.total, 'usado_bytes': uso.used, 'livre_bytes': uso.free, 'percentual_usado': round(uso.used / uso.total * 100, 1)}
        descricao_disco = f'{uso.free / 1024**3:.1f} GB livres de {uso.total / 1024**3:.1f} GB ({disco["percentual_usado"]}% usado)'
    except OSError:
        pass

    return {
        "versao": RELEASE['version'],
        "banco_de_dados_conectado": banco_conectado,
        "api_online": True,
        "ultimo_backup": backup.criado_em if backup else None,
        "ultima_atualizacao": RELEASE['updated_at'],
        "espaco_em_disco": descricao_disco,
        "disco": disco,
    }
