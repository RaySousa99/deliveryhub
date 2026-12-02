import django_filters

from .models import Pedido


class PedidoAdminFilter(django_filters.FilterSet):
    tipo_atendimento = django_filters.ChoiceFilter(choices=Pedido.TipoAtendimento.choices)
    status = django_filters.ChoiceFilter(choices=Pedido.Status.choices)
    forma_pagamento = django_filters.CharFilter(field_name="forma_pagamento__tipo")
    data_inicio = django_filters.DateFilter(field_name="criado_em", lookup_expr="date__gte")
    data_fim = django_filters.DateFilter(field_name="criado_em", lookup_expr="date__lte")

    class Meta:
        model = Pedido
        fields = ["tipo_atendimento", "status", "forma_pagamento", "data_inicio", "data_fim"]
