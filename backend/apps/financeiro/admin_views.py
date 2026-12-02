from datetime import date

from django.utils import timezone
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView
from django_filters.rest_framework import DjangoFilterBackend

from apps.accounts.authentication import AdminCookieJWTAuthentication
from apps.accounts.permissions import IsAdminStaff

from . import services
from .admin_filters import DespesaAdminFilter, MovimentoCaixaAdminFilter
from .admin_serializers import DespesaAdminSerializer, FechamentoCaixaAdminSerializer, MovimentoCaixaAdminSerializer
from .models import Despesa, FechamentoCaixa, MovimentoCaixa


class DespesaAdminViewSet(viewsets.ModelViewSet):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]
    serializer_class = DespesaAdminSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_class = DespesaAdminFilter
    search_fields = ["nome", "descricao"]
    ordering_fields = ["data", "valor", "criado_em"]
    ordering = ["-data"]

    def get_queryset(self):
        return Despesa.objects.filter(excluido_em__isnull=True).select_related("forma_pagamento", "registrado_por")

    def perform_create(self, serializer):
        serializer.save(registrado_por=self.request.user)

    @action(detail=True, methods=['get'])
    def download_anexo(self, request, pk=None):
        from django.http import FileResponse, Http404
        despesa = self.get_object()
        if not despesa.anexo:
            raise Http404()
        try:
            arquivo = despesa.anexo.open('rb')
        except FileNotFoundError:
            raise Http404('Documento não encontrado.')
        response = FileResponse(arquivo, as_attachment=True, filename=despesa.anexo.name.split('/')[-1], content_type='application/octet-stream')
        response['Cache-Control'] = 'no-store'
        response['Content-Security-Policy'] = "default-src 'none'; sandbox"
        return response

    def destroy(self, request, *args, **kwargs):
        despesa = self.get_object()
        despesa.excluir()
        return Response(status=status.HTTP_204_NO_CONTENT)


class MovimentoCaixaAdminViewSet(mixins.CreateModelMixin, mixins.ListModelMixin, viewsets.GenericViewSet):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]
    serializer_class = MovimentoCaixaAdminSerializer
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_class = MovimentoCaixaAdminFilter
    ordering_fields = ["criado_em", "valor"]
    ordering = ["-criado_em"]
    queryset = MovimentoCaixa.objects.select_related("funcionario")

    def perform_create(self, serializer):
        serializer.save(funcionario=self.request.user)


class FechamentoCaixaAdminViewSet(
    mixins.CreateModelMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet
):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]
    serializer_class = FechamentoCaixaAdminSerializer
    queryset = FechamentoCaixa.objects.select_related("funcionario_responsavel")

    def create(self, request, *args, **kwargs):
        data_fechamento = request.data.get("data")
        if not data_fechamento:
            return Response({"detail": "Informe a data do fechamento."}, status=status.HTTP_400_BAD_REQUEST)
        if FechamentoCaixa.objects.filter(data=data_fechamento).exists():
            return Response(
                {"detail": "Já existe um fechamento registrado para esta data."}, status=status.HTTP_400_BAD_REQUEST
            )

        try:
            calculado = services.calcular_fechamento(date.fromisoformat(data_fechamento))
        except ValueError:
            return Response({"detail": "Data inválida."}, status=status.HTTP_400_BAD_REQUEST)

        payload = {
            "data": data_fechamento,
            "saldo_inicial": request.data.get("saldo_inicial"),
            "saldo_final_informado": request.data.get("saldo_final_informado"),
            "entradas": str(calculado["entradas"]),
            "saidas": str(calculado["saidas"]),
        }
        serializer = self.get_serializer(data=payload)
        serializer.is_valid(raise_exception=True)
        serializer.save(funcionario_responsavel=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["get"])
    def preview(self, request):
        data_param = request.query_params.get("data")
        if not data_param:
            return Response({"detail": "Informe a data (?data=AAAA-MM-DD)."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            calculado = services.calcular_fechamento(date.fromisoformat(data_param))
        except ValueError:
            return Response({"detail": "Data inválida."}, status=status.HTTP_400_BAD_REQUEST)
        return Response(calculado)


class FinanceiroAdminAPIView(APIView):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]

    def resolver_periodo_ou_erro(self, request):
        periodo = request.query_params.get("periodo", "hoje")
        data_inicio = request.query_params.get("data_inicio")
        data_fim = request.query_params.get("data_fim")
        try:
            di = date.fromisoformat(data_inicio) if data_inicio else None
            df = date.fromisoformat(data_fim) if data_fim else None
            return services.resolver_periodo(periodo, di, df), None
        except (services.PeriodoError, ValueError) as exc:
            return None, Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class ResumoFinanceiroView(FinanceiroAdminAPIView):
    def get(self, request):
        periodo, erro = self.resolver_periodo_ou_erro(request)
        if erro:
            return erro
        return Response(services.resumo_financeiro(*periodo))


class ReceitaPorPeriodoView(FinanceiroAdminAPIView):
    def get(self, request):
        periodo, erro = self.resolver_periodo_ou_erro(request)
        if erro:
            return erro
        return Response(services.receita_por_periodo(*periodo))


class PedidosPorPeriodoView(FinanceiroAdminAPIView):
    def get(self, request):
        periodo, erro = self.resolver_periodo_ou_erro(request)
        if erro:
            return erro
        return Response(services.pedidos_por_periodo(*periodo))


class VendasPorCategoriaView(FinanceiroAdminAPIView):
    def get(self, request):
        periodo, erro = self.resolver_periodo_ou_erro(request)
        if erro:
            return erro
        return Response(services.vendas_por_categoria(*periodo))


class ProdutosMaisVendidosView(FinanceiroAdminAPIView):
    def get(self, request):
        periodo, erro = self.resolver_periodo_ou_erro(request)
        if erro:
            return erro
        try:
            limite = int(request.query_params.get("limite", 10))
        except ValueError:
            limite = 10
        return Response(services.produtos_mais_vendidos_periodo(*periodo, limite=limite))


class FormasPagamentoView(FinanceiroAdminAPIView):
    def get(self, request):
        periodo, erro = self.resolver_periodo_ou_erro(request)
        if erro:
            return erro
        return Response(services.formas_pagamento_periodo(*periodo))


class RelatorioDiarioView(FinanceiroAdminAPIView):
    def get(self, request):
        periodo, erro = self.resolver_periodo_ou_erro(request)
        if erro:
            return erro
        return Response(services.relatorio_diario(*periodo))


class FluxoDeCaixaView(FinanceiroAdminAPIView):
    def get(self, request):
        periodo, erro = self.resolver_periodo_ou_erro(request)
        if erro:
            return erro
        return Response(services.fluxo_de_caixa(*periodo))


class ResumoDoDiaView(FinanceiroAdminAPIView):
    def get(self, request):
        data_param = request.query_params.get("data")
        try:
            data_alvo = date.fromisoformat(data_param) if data_param else timezone.localdate()
        except ValueError:
            return Response({"detail": "Data inválida."}, status=status.HTTP_400_BAD_REQUEST)
        return Response(services.resumo_do_dia(data_alvo))
