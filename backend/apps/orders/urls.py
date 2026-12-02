from rest_framework.routers import DefaultRouter

from .admin_views import PedidoAdminViewSet
from .views import PedidoViewSet

app_name = "orders"

router = DefaultRouter()
router.register("pedidos", PedidoViewSet, basename="pedido")

admin_router = DefaultRouter()
admin_router.register("admin/pedidos", PedidoAdminViewSet, basename="pedido-admin")

urlpatterns = router.urls + admin_router.urls
