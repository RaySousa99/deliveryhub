from django.urls import path

from .views import (
    ComparativoView,
    InsightsView,
    RankingsView,
    RelatorioClientesView,
    RelatorioEntregasView,
    RelatorioFuncionariosView,
    RelatorioPedidosView,
    RelatorioProdutosView,
)

app_name = "relatorios_admin"

urlpatterns = [
    path("pedidos/", RelatorioPedidosView.as_view(), name="pedidos"),
    path("produtos/", RelatorioProdutosView.as_view(), name="produtos"),
    path("clientes/", RelatorioClientesView.as_view(), name="clientes"),
    path("entregas/", RelatorioEntregasView.as_view(), name="entregas"),
    path("funcionarios/", RelatorioFuncionariosView.as_view(), name="funcionarios"),
    path("comparativo/", ComparativoView.as_view(), name="comparativo"),
    path("rankings/", RankingsView.as_view(), name="rankings"),
    path("insights/", InsightsView.as_view(), name="insights"),
]
