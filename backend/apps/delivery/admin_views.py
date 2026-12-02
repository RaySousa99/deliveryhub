from django.db import transaction
from rest_framework import viewsets
from rest_framework.filters import OrderingFilter, SearchFilter

from apps.accounts.authentication import AdminCookieJWTAuthentication
from apps.accounts.permissions import IsAdminStaff

from .admin_serializers import AreaEntregaAdminSerializer
from .models import AreaEntrega, ConfiguracaoEntrega, CidadeEntrega, BloqueioEntrega
from .admin_serializers import ConfiguracaoEntregaSerializer, CidadeEntregaSerializer, BloqueioEntregaSerializer
from .localidades import listar_municipios, LocalidadeError
from rest_framework.views import APIView
from rest_framework.response import Response


class ConfiguracaoEntregaAdminView(APIView):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]

    def get(self, request):
        return Response(ConfiguracaoEntregaSerializer(ConfiguracaoEntrega.carregar()).data)

    def patch(self, request):
        serializer = ConfiguracaoEntregaSerializer(ConfiguracaoEntrega.carregar(), data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class CidadesEntregaAdminViewSet(viewsets.ModelViewSet):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]
    serializer_class = CidadeEntregaSerializer
    queryset = CidadeEntrega.objects.all()
    pagination_class = None


class BloqueiosEntregaAdminViewSet(viewsets.ModelViewSet):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]
    serializer_class = BloqueioEntregaSerializer
    queryset = BloqueioEntrega.objects.select_related('cidade').all()
    pagination_class = None


class MunicipiosAdminView(APIView):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]

    def get(self, request):
        try:
            return Response(listar_municipios(request.query_params.get('uf', '')))
        except LocalidadeError as exc:
            return Response({'detail': str(exc)}, status=400)


class AreaEntregaAdminViewSet(viewsets.ModelViewSet):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]
    serializer_class = AreaEntregaAdminSerializer
    queryset = AreaEntrega.objects.all()
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ["nome", "bairro"]
    ordering_fields = ["nome", "taxa_entrega", "criado_em"]
    ordering = ["-principal", "nome"]

    def _garantir_principal_unica(self, instancia_atual=None):
        qs = AreaEntrega.objects.filter(principal=True)
        if instancia_atual is not None:
            qs = qs.exclude(pk=instancia_atual.pk)
        qs.update(principal=False)

    def perform_create(self, serializer):
        with transaction.atomic():
            if serializer.validated_data.get("principal"):
                self._garantir_principal_unica()
            serializer.save()

    def perform_update(self, serializer):
        with transaction.atomic():
            if serializer.validated_data.get("principal"):
                self._garantir_principal_unica(serializer.instance)
            serializer.save()
