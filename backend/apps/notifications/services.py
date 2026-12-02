from django.utils import timezone
from datetime import timedelta

from .models import NotificacaoAdmin


def registrar_notificacao(*, tipo, titulo, corpo="", pedido=None):
    return NotificacaoAdmin.objects.create(tipo=tipo, titulo=titulo, corpo=corpo, pedido=pedido)


def marcar_todas_como_lidas():
    NotificacaoAdmin.objects.filter(lida=False).update(lida=True)


def listar_notificacoes(limite=15):
    """Mescla eventos persistidos (pedido novo/cancelado, cliente novo) com alertas
    calculados na hora a partir de dados reais — nunca dados fabricados. Os alertas não
    têm um "momento de criação" própria (são uma condição contínua, não um evento
    discreto), então usamos agora() só para posicioná-los no topo do feed. Alertas também
    não contam como "não lidos" — não são chegadas novas, são condições em andamento —
    por isso sempre retornam lida=True (um id sintético e estável evita que uma nova
    leitura do banco os trate como duplicados no polling do frontend)."""
    from apps.catalog.models import Produto
    from apps.promotions.models import Cupom

    eventos = [
        {
            "id": str(n.id),
            "tipo": n.tipo,
            "titulo": n.titulo,
            "corpo": n.corpo,
            "criado_em": n.criado_em,
            "lida": n.lida,
        }
        for n in NotificacaoAdmin.objects.order_by("-criado_em")[:limite]
    ]

    agora = timezone.now()
    alertas = []

    for produto in Produto.objects.filter(controla_estoque=True, estoque=0, disponivel=True)[:5]:
        alertas.append(
            {
                "id": f"estoque-{produto.id}",
                "tipo": "estoque_baixo",
                "titulo": "Produto sem estoque",
                "corpo": f"{produto.nome} está sem estoque.",
                "criado_em": agora,
                "lida": True,
            }
        )

    limite_vencimento = agora + timedelta(days=7)
    for cupom in Cupom.objects.filter(ativo=True, valido_ate__gte=agora, valido_ate__lte=limite_vencimento)[:5]:
        alertas.append(
            {
                "id": f"cupom-{cupom.id}",
                "tipo": "cupom_vencendo",
                "titulo": "Cupom próximo do vencimento",
                "corpo": f"O cupom {cupom.codigo} vence em {cupom.valido_ate:%d/%m/%Y}.",
                "criado_em": agora,
                "lida": True,
            }
        )

    return sorted(eventos + alertas, key=lambda item: item["criado_em"], reverse=True)
