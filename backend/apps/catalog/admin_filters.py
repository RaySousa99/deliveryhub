import django_filters

from .models import Categoria, Produto

STATUS_CHOICES = [
    ("ativo", "Ativo"),
    ("inativo", "Inativo"),
    ("destaque", "Em Destaque"),
    ("esgotado", "Esgotado"),
]


class ProdutoAdminFilter(django_filters.FilterSet):
    categoria = django_filters.CharFilter(field_name="categoria__slug")
    disponivel = django_filters.BooleanFilter()
    destaque = django_filters.BooleanFilter()
    promocao = django_filters.BooleanFilter(method="filtrar_promocao")
    status = django_filters.ChoiceFilter(choices=STATUS_CHOICES, method="filtrar_status")

    class Meta:
        model = Produto
        fields = ["categoria", "disponivel", "destaque", "promocao", "status"]

    def filtrar_promocao(self, queryset, name, value):
        return queryset.filter(preco_promocional__isnull=not value)

    def filtrar_status(self, queryset, name, value):
        if value == "ativo":
            return queryset.filter(disponivel=True)
        if value == "inativo":
            return queryset.filter(disponivel=False)
        if value == "destaque":
            return queryset.filter(destaque=True)
        if value == "esgotado":
            return queryset.filter(controla_estoque=True, estoque__lte=0)
        return queryset


class CategoriaAdminFilter(django_filters.FilterSet):
    ativo = django_filters.BooleanFilter()

    class Meta:
        model = Categoria
        fields = ["ativo"]
