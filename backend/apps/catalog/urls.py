from rest_framework.routers import DefaultRouter

from .views import CategoriaViewSet, NichoViewSet, ProdutoViewSet, VitrineView
from django.urls import path

app_name = "catalog"

router = DefaultRouter()
router.register("categorias", CategoriaViewSet, basename="categoria")
router.register("produtos", ProdutoViewSet, basename="produto")
router.register("nichos", NichoViewSet, basename="nicho")

urlpatterns = [path('vitrine/', VitrineView.as_view(), name='vitrine')] + router.urls
