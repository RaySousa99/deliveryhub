from rest_framework import viewsets
from django.conf import settings

from apps.core.permissions import ReadOnlyOrAdmin

from .models import FormaPagamento
from .serializers import FormaPagamentoSerializer


class FormaPagamentoViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = FormaPagamentoSerializer
    permission_classes = [ReadOnlyOrAdmin]

    def get_queryset(self):
        qs = FormaPagamento.objects.filter(ativo=True).exclude(tipo='online')
        if not settings.DEBUG and settings.PIX_PROVIDER.endswith('.MockPixProvider'):
            qs = qs.exclude(tipo='pix')
        return qs.order_by('id')
