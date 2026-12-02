from rest_framework import mixins, viewsets

from apps.accounts.authentication import AdminCookieJWTAuthentication
from apps.accounts.permissions import IsAdminStaff

from .admin_serializers import FormaPagamentoAdminSerializer
from .models import FormaPagamento


class FormaPagamentoAdminViewSet(
    mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet
):
    """As linhas de FormaPagamento são um conjunto fixo (referenciado em todo o sistema,
    ver Pedido.forma_pagamento e apps/financeiro/services.py) — o admin liga/desliga e
    edita, mas não cria nem exclui tipos novos."""

    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]
    serializer_class = FormaPagamentoAdminSerializer
    queryset = FormaPagamento.objects.all().order_by("tipo")
