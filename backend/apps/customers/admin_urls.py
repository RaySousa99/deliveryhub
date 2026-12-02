from rest_framework.routers import SimpleRouter as DefaultRouter

from .admin_views import ClienteAdminViewSet, EtiquetaClienteViewSet

app_name = "customers_admin"

router = DefaultRouter()
router.register("clientes", ClienteAdminViewSet, basename="cliente-admin")
router.register("etiquetas", EtiquetaClienteViewSet, basename="etiqueta-cliente-admin")

urlpatterns = router.urls
