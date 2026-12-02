from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import BannerViewSet, ConfiguracaoLojaView, HorarioFuncionamentoViewSet

app_name = "store"

router = DefaultRouter()
router.register("banners", BannerViewSet, basename="banner")
router.register("horarios", HorarioFuncionamentoViewSet, basename="horario")

urlpatterns = [
    path("configuracao/", ConfiguracaoLojaView.as_view(), name="configuracao"),
] + router.urls
