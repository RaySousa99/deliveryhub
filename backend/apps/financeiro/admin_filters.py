import django_filters

from .models import Despesa, MovimentoCaixa


class DespesaAdminFilter(django_filters.FilterSet):
    categoria = django_filters.CharFilter()
    forma_pagamento = django_filters.CharFilter(field_name="forma_pagamento__tipo")
    data_inicio = django_filters.DateFilter(field_name="data", lookup_expr="gte")
    data_fim = django_filters.DateFilter(field_name="data", lookup_expr="lte")

    class Meta:
        model = Despesa
        fields = ["categoria", "forma_pagamento", "data_inicio", "data_fim"]


class MovimentoCaixaAdminFilter(django_filters.FilterSet):
    tipo = django_filters.ChoiceFilter(choices=MovimentoCaixa.Tipo.choices)
    data_inicio = django_filters.DateFilter(field_name="criado_em", lookup_expr="date__gte")
    data_fim = django_filters.DateFilter(field_name="criado_em", lookup_expr="date__lte")

    class Meta:
        model = MovimentoCaixa
        fields = ["tipo", "data_inicio", "data_fim"]
