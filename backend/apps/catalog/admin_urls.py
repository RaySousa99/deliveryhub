from rest_framework.routers import SimpleRouter as DefaultRouter

from .admin_views import CategoriaAdminViewSet, ImagemProdutoAdminViewSet, NichoAdminViewSet, ProdutoAdminViewSet

app_name = "catalog_admin"

router = DefaultRouter()
router.register("produtos", ProdutoAdminViewSet, basename="produto-admin")
router.register("categorias", CategoriaAdminViewSet, basename="categoria-admin")
router.register("nichos", NichoAdminViewSet, basename="nicho-admin")
router.register("imagens-produto", ImagemProdutoAdminViewSet, basename="imagem-produto-admin")

urlpatterns = router.urls
