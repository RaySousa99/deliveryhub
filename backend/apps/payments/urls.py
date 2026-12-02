from rest_framework.routers import DefaultRouter

from .views import FormaPagamentoViewSet

app_name = "payments"

router = DefaultRouter()
router.register("formas-pagamento", FormaPagamentoViewSet, basename="forma-pagamento")

urlpatterns = router.urls
