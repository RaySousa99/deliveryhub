from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.authentication import AdminCookieJWTAuthentication
from apps.accounts.permissions import IsAdminStaff

from . import services
from .serializers import ClientesResumoSerializer, PedidoResumoSerializer, ProdutoMaisVendidoSerializer


class AdminAPIView(APIView):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]


def _parse_limite(request, padrao):
    try:
        return int(request.query_params.get("limite", padrao))
    except (TypeError, ValueError):
        return padrao


class ResumoHojeView(AdminAPIView):
    def get(self, request):
        return Response(services.resumo_hoje())


class PedidosRecentesView(AdminAPIView):
    def get(self, request):
        pedidos = services.pedidos_recentes(limite=_parse_limite(request, 10))
        return Response(PedidoResumoSerializer(pedidos, many=True).data)


class PedidosEmAndamentoView(AdminAPIView):
    def get(self, request):
        pedidos = services.pedidos_em_andamento(limite=_parse_limite(request, None))
        return Response(PedidoResumoSerializer(pedidos, many=True).data)


class ProdutosMaisVendidosView(AdminAPIView):
    def get(self, request):
        itens = services.produtos_mais_vendidos(limite=_parse_limite(request, 5))
        return Response(ProdutoMaisVendidoSerializer(itens, many=True).data)


class CategoriasMaisVendidasView(AdminAPIView):
    def get(self, request):
        return Response(services.categorias_mais_vendidas())


class FaturamentoView(AdminAPIView):
    def get(self, request):
        periodo = request.query_params.get("periodo", "hoje")
        if periodo not in services.PERIODOS_FATURAMENTO:
            return Response({"detail": "Período inválido."}, status=status.HTTP_400_BAD_REQUEST)
        return Response(services.faturamento(periodo=periodo))


class FormasPagamentoView(AdminAPIView):
    def get(self, request):
        return Response(services.formas_pagamento())


class MovimentoPorHoraView(AdminAPIView):
    def get(self, request):
        return Response(services.movimento_por_hora())


class ClientesResumoView(AdminAPIView):
    def get(self, request):
        return Response(ClientesResumoSerializer(services.clientes_resumo()).data)


class EstatisticasEmpresaView(AdminAPIView):
    def get(self, request):
        return Response(services.estatisticas_empresa())


class InfoSistemaView(AdminAPIView):
    def get(self, request):
        return Response(services.info_sistema())
