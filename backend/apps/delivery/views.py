from rest_framework import viewsets
from rest_framework import serializers
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.orders.serializers import EnderecoEntradaSerializer
from .services import calcular_frete, EntregaInvalidaError
from decimal import Decimal

from apps.core.permissions import ReadOnlyOrAdmin

from .models import AreaEntrega, ConfiguracaoEntrega
from .admin_serializers import ConfiguracaoEntregaSerializer
from .localidades import consultar_cep, LocalidadeError
from .serializers import AreaEntregaSerializer


class AreaEntregaViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AreaEntregaSerializer
    permission_classes = [ReadOnlyOrAdmin]

    def get_queryset(self):
        return AreaEntrega.objects.filter(ativo=True).order_by('-principal', 'id')


class CotacaoEntradaSerializer(serializers.Serializer):
    subtotal = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal('0'))
    endereco = EnderecoEntradaSerializer()


class CotacaoEntregaView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        entrada = CotacaoEntradaSerializer(data=request.data)
        entrada.is_valid(raise_exception=True)
        try:
            frete = calcular_frete(**entrada.validated_data)
        except EntregaInvalidaError as exc:
            return Response({'detail': str(exc)}, status=400)
        return Response({'taxa_entrega': str(frete.taxa_entrega), 'pedido_minimo': str(frete.pedido_minimo), 'area_id': frete.area.pk})


class ConfiguracaoEntregaPublicaView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response(ConfiguracaoEntregaSerializer(ConfiguracaoEntrega.carregar()).data)


class ConsultaCepPublicaView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, cep):
        try:
            dados = consultar_cep(cep)
        except LocalidadeError as exc:
            return Response({'detail': str(exc)}, status=400)
        return Response({'logradouro': dados.get('logradouro', ''), 'bairro': dados.get('bairro', ''), 'cidade': dados['localidade'], 'estado': dados['uf']})
