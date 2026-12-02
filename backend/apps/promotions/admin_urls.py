from rest_framework.routers import SimpleRouter as DefaultRouter

from .admin_views import CupomAdminViewSet

app_name = "promotions_admin"

router = DefaultRouter()
router.register("cupons", CupomAdminViewSet, basename="cupom-admin")

urlpatterns = router.urls
