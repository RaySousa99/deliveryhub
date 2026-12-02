from django.urls import path
from rest_framework.routers import SimpleRouter as DefaultRouter

from .admin_views import (
    AlterarStatusLojaView,
    BannerAdminViewSet,
    ConfiguracaoLojaAdminView,
    HorarioFuncionamentoAdminView,
    SistemaAdminView,
)

app_name = "store_admin"

router = DefaultRouter()
router.register("banners", BannerAdminViewSet, basename="banner-admin")

urlpatterns = [
    path("status/", AlterarStatusLojaView.as_view(), name="status"),
    path("config/", ConfiguracaoLojaAdminView.as_view(), name="config"),
    path("horarios/", HorarioFuncionamentoAdminView.as_view(), name="horarios"),
    path("sistema/", SistemaAdminView.as_view(), name="sistema"),
] + router.urls
