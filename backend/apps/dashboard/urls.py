from django.urls import path

from . import views

app_name = "dashboard"

urlpatterns = [
    path("resumo/", views.ResumoHojeView.as_view(), name="resumo"),
    path("pedidos-recentes/", views.PedidosRecentesView.as_view(), name="pedidos-recentes"),
    path("pedidos-andamento/", views.PedidosEmAndamentoView.as_view(), name="pedidos-andamento"),
    path("produtos-mais-vendidos/", views.ProdutosMaisVendidosView.as_view(), name="produtos-mais-vendidos"),
    path("categorias-mais-vendidas/", views.CategoriasMaisVendidasView.as_view(), name="categorias-mais-vendidas"),
    path("faturamento/", views.FaturamentoView.as_view(), name="faturamento"),
    path("formas-pagamento/", views.FormasPagamentoView.as_view(), name="formas-pagamento"),
    path("movimento/", views.MovimentoPorHoraView.as_view(), name="movimento"),
    path("clientes/", views.ClientesResumoView.as_view(), name="clientes"),
    path("estatisticas/", views.EstatisticasEmpresaView.as_view(), name="estatisticas"),
    path("sistema/", views.InfoSistemaView.as_view(), name="sistema"),
]
