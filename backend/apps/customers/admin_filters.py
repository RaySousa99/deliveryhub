import django_filters
from django.db.models import Q
from django.utils import timezone

from .models import Cliente

ANIVERSARIANTE_CHOICES = [
    ("hoje", "Hoje"),
    ("semana", "Semana"),
    ("mes", "Mês"),
]


class ClienteAdminFilter(django_filters.FilterSet):
    cidade = django_filters.CharFilter(method="filtrar_cidade")
    bloqueado = django_filters.BooleanFilter()
    cliente_novo = django_filters.BooleanFilter(method="filtrar_cliente_novo")
    cliente_frequente = django_filters.BooleanFilter(method="filtrar_cliente_frequente")
    aniversariante = django_filters.ChoiceFilter(choices=ANIVERSARIANTE_CHOICES, method="filtrar_aniversariante")
    etiqueta = django_filters.CharFilter(field_name="etiquetas__nome")

    class Meta:
        model = Cliente
        fields = ["cidade", "bloqueado", "cliente_novo", "cliente_frequente", "aniversariante", "etiqueta"]

    def filtrar_cidade(self, queryset, name, value):
        return queryset.filter(enderecos__cidade__icontains=value).distinct()

    def filtrar_cliente_novo(self, queryset, name, value):
        limite = timezone.now() - timezone.timedelta(days=30)
        return queryset.filter(criado_em__gte=limite) if value else queryset.filter(criado_em__lt=limite)

    def filtrar_cliente_frequente(self, queryset, name, value):
        return queryset.filter(total_pedidos__gt=1) if value else queryset.filter(total_pedidos__lte=1)

    def filtrar_aniversariante(self, queryset, name, value):
        hoje = timezone.localdate()
        if value == "hoje":
            return queryset.filter(data_nascimento__month=hoje.month, data_nascimento__day=hoje.day)
        if value == "mes":
            return queryset.filter(data_nascimento__month=hoje.month)
        if value == "semana":
            condicao = Q()
            for i in range(7):
                dia = hoje + timezone.timedelta(days=i)
                condicao |= Q(data_nascimento__month=dia.month, data_nascimento__day=dia.day)
            return queryset.filter(condicao)
        return queryset
