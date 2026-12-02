from django.urls import path
from rest_framework.routers import SimpleRouter as DefaultRouter

from .admin_views import (
    DespesaAdminViewSet,
    FechamentoCaixaAdminViewSet,
    FluxoDeCaixaView,
    FormasPagamentoView,
    MovimentoCaixaAdminViewSet,
    PedidosPorPeriodoView,
    ProdutosMaisVendidosView,
    ReceitaPorPeriodoView,
    RelatorioDiarioView,
    ResumoDoDiaView,
    ResumoFinanceiroView,
    VendasPorCategoriaView,
)

app_name = "financeiro_admin"

router = DefaultRouter()
router.register("despesas", DespesaAdminViewSet, basename="despesa-admin")
router.register("movimentos-caixa", MovimentoCaixaAdminViewSet, basename="movimento-caixa-admin")
router.register("fechamentos-caixa", FechamentoCaixaAdminViewSet, basename="fechamento-caixa-admin")

urlpatterns = [
    path("resumo/", ResumoFinanceiroView.as_view(), name="resumo"),
    path("receita-por-periodo/", ReceitaPorPeriodoView.as_view(), name="receita-por-periodo"),
    path("pedidos-por-periodo/", PedidosPorPeriodoView.as_view(), name="pedidos-por-periodo"),
    path("vendas-por-categoria/", VendasPorCategoriaView.as_view(), name="vendas-por-categoria"),
    path("produtos-mais-vendidos/", ProdutosMaisVendidosView.as_view(), name="produtos-mais-vendidos"),
    path("formas-pagamento/", FormasPagamentoView.as_view(), name="formas-pagamento"),
    path("relatorio-diario/", RelatorioDiarioView.as_view(), name="relatorio-diario"),
    path("fluxo-de-caixa/", FluxoDeCaixaView.as_view(), name="fluxo-de-caixa"),
    path("resumo-do-dia/", ResumoDoDiaView.as_view(), name="resumo-do-dia"),
] + router.urls
