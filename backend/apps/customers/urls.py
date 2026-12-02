from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    BoasVindasVistoView,
    EnderecoViewSet,
    FavoritoListView,
    FavoritoToggleView,
    PerfilView,
    TrocarSenhaView,
)

app_name = "customers"

router = DefaultRouter()
router.register("enderecos", EnderecoViewSet, basename="endereco")

urlpatterns = [
    path("perfil/", PerfilView.as_view(), name="perfil"),
    path("perfil/trocar-senha/", TrocarSenhaView.as_view(), name="trocar-senha"),
    path("perfil/boas-vindas-visto/", BoasVindasVistoView.as_view(), name="boas-vindas-visto"),
    path("favoritos/", FavoritoListView.as_view(), name="favoritos"),
    path("favoritos/toggle/", FavoritoToggleView.as_view(), name="favoritos-toggle"),
] + router.urls
