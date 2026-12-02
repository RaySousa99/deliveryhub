from rest_framework.routers import DefaultRouter

from .views import AreaEntregaViewSet, CotacaoEntregaView, ConfiguracaoEntregaPublicaView, ConsultaCepPublicaView
from django.urls import path

app_name = "delivery"

router = DefaultRouter()
router.register("areas-entrega", AreaEntregaViewSet, basename="area-entrega")

urlpatterns = [path('entrega/cotar/', CotacaoEntregaView.as_view()), path('entrega/configuracao/', ConfiguracaoEntregaPublicaView.as_view()), path('entrega/cep/<str:cep>/', ConsultaCepPublicaView.as_view())] + router.urls
