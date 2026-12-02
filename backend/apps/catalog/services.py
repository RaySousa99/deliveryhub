from django.db import transaction
from django.utils import timezone
from django.utils.text import slugify

from .models import Produto


def excluir_produto(produto: Produto) -> None:
    """Exclusão lógica — Produto é referenciado por ItemPedido (on_delete=PROTECT), então um
    delete real quebraria para qualquer produto já vendido. disponivel=False junto garante
    que o produto some do storefront público (ProdutoViewSet já filtra por isso) sem
    precisar mexer em nenhum arquivo customer-facing."""
    produto.excluido_em = timezone.now()
    produto.disponivel = False
    produto.save(update_fields=["excluido_em", "disponivel"])


def slug_unico(queryset, base: str) -> str:
    candidato = base
    n = 2
    while queryset.filter(slug=candidato).exists():
        candidato = f"{base}-{n}"
        n += 1
    return candidato


@transaction.atomic
def duplicar_produto(produto: Produto) -> Produto:
    clone = Produto.objects.get(pk=produto.pk)
    clone.pk = None
    clone._state.adding = True
    clone.nome = f"{produto.nome} (Cópia)"
    clone.slug = slug_unico(Produto.objects, slugify(clone.nome))
    clone.sku = None  # sku é unique=True — copiar o valor original quebraria com IntegrityError
    clone.excluido_em = None
    clone.save()

    clone.ingredientes.set(produto.ingredientes.all())

    for grupo in produto.grupos_adicionais.all():
        itens_originais = list(grupo.itens.all())
        grupo.pk = None
        grupo._state.adding = True
        grupo.produto = clone
        grupo.save()
        for item in itens_originais:
            item.pk = None
            item._state.adding = True
            item.grupo = grupo
            item.save()

    return clone
