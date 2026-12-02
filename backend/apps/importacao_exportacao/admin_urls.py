from django.urls import path

from .admin_views import ExportarView, ImportarView

app_name = "importacao_exportacao_admin"

urlpatterns = [
    path("exportar/", ExportarView.as_view(), name="exportar"),
    path("importar/", ImportarView.as_view(), name="importar"),
]
