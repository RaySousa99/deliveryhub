from rest_framework import viewsets
from rest_framework.filters import OrderingFilter, SearchFilter
from django_filters.rest_framework import DjangoFilterBackend

from apps.accounts.authentication import AdminCookieJWTAuthentication
from apps.accounts.permissions import IsAdminStaff

from .admin_serializers import CupomAdminSerializer
from .models import Cupom


class CupomAdminViewSet(viewsets.ModelViewSet):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]
    serializer_class = CupomAdminSerializer
    queryset = Cupom.objects.prefetch_related("categorias", "produtos")
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["ativo", "tipo_desconto"]
    search_fields = ["nome", "codigo", "descricao"]
    ordering_fields = ["codigo", "valido_de", "valido_ate", "criado_em"]
    ordering = ["-criado_em"]
