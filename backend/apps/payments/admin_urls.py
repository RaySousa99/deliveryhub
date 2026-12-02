from rest_framework.routers import SimpleRouter as DefaultRouter

from .admin_views import FormaPagamentoAdminViewSet

app_name = "payments_admin"

router = DefaultRouter()
router.register("formas-pagamento", FormaPagamentoAdminViewSet, basename="forma-pagamento-admin")

urlpatterns = router.urls
