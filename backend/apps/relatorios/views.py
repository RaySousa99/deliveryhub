from datetime import date

from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.authentication import AdminCookieJWTAuthentication
from apps.accounts.permissions import IsAdminStaff
from apps.financeiro import services as financeiro_services

from . import services


class RelatoriosAdminAPIView(APIView):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]

    def resolver_periodo_ou_erro(self, request):
        periodo = request.query_params.get("periodo", "hoje")
        data_inicio = request.query_params.get("data_inicio")
        data_fim = request.query_params.get("data_fim")
        try:
            di = date.fromisoformat(data_inicio) if data_inicio else None
            df = date.fromisoformat(data_fim) if data_fim else None
            return financeiro_services.resolver_periodo(periodo, di, df), None
        except (financeiro_services.PeriodoError, ValueError) as exc:
            return None, Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    def _limite(self, request, padrao=20):
        try:
            return int(request.query_params.get("limite", padrao))
        except ValueError:
            return padrao


class RelatorioPedidosView(RelatoriosAdminAPIView):
    def get(self, request):
        periodo, erro = self.resolver_periodo_ou_erro(request)
        if erro:
            return erro
        return Response(services.relatorio_pedidos(*periodo))


class RelatorioProdutosView(RelatoriosAdminAPIView):
    def get(self, request):
        periodo, erro = self.resolver_periodo_ou_erro(request)
        if erro:
            return erro
        return Response(services.relatorio_produtos(*periodo, limite=self._limite(request)))


class RelatorioClientesView(RelatoriosAdminAPIView):
    def get(self, request):
        periodo, erro = self.resolver_periodo_ou_erro(request)
        if erro:
            return erro
        return Response(services.relatorio_clientes(*periodo))


class RelatorioEntregasView(RelatoriosAdminAPIView):
    def get(self, request):
        periodo, erro = self.resolver_periodo_ou_erro(request)
        if erro:
            return erro
        return Response(services.relatorio_entregas(*periodo))


class RelatorioFuncionariosView(RelatoriosAdminAPIView):
    def get(self, request):
        periodo, erro = self.resolver_periodo_ou_erro(request)
        if erro:
            return erro
        return Response(services.relatorio_funcionarios(*periodo))


class ComparativoView(RelatoriosAdminAPIView):
    def get(self, request):
        tipo = request.query_params.get("tipo", "hoje_ontem")
        try:
            return Response(services.comparativo(tipo))
        except services.ComparativoError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class RankingsView(RelatoriosAdminAPIView):
    def get(self, request):
        periodo, erro = self.resolver_periodo_ou_erro(request)
        if erro:
            return erro
        return Response(services.rankings(*periodo, limite=self._limite(request, padrao=10)))


class InsightsView(RelatoriosAdminAPIView):
    def get(self, request):
        periodo, erro = self.resolver_periodo_ou_erro(request)
        if erro:
            return erro
        return Response(services.insights(*periodo))
