from rest_framework.routers import SimpleRouter as DefaultRouter

from .admin_views import AreaEntregaAdminViewSet, ConfiguracaoEntregaAdminView, CidadesEntregaAdminViewSet, BloqueiosEntregaAdminViewSet, MunicipiosAdminView
from django.urls import path

app_name = "delivery_admin"

router = DefaultRouter()
router.register("areas-entrega", AreaEntregaAdminViewSet, basename="area-entrega-admin")
router.register('cidades', CidadesEntregaAdminViewSet, basename='cidade-entrega-admin')
router.register('bloqueios', BloqueiosEntregaAdminViewSet, basename='bloqueio-entrega-admin')

urlpatterns = [path('configuracao/', ConfiguracaoEntregaAdminView.as_view()), path('municipios/', MunicipiosAdminView.as_view())] + router.urls
