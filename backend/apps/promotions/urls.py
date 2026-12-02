from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import CupomValidarView, PromocaoViewSet

app_name = "promotions"

router = DefaultRouter()
router.register("promocoes", PromocaoViewSet, basename="promocao")

urlpatterns = [
    path("cupons/validar/", CupomValidarView.as_view(), name="cupom-validar"),
] + router.urls
