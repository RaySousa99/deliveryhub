from django.db.models import Q
from django.utils import timezone
from rest_framework import viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.permissions import ReadOnlyOrAdmin

from .models import Banner, ConfiguracaoLoja, HorarioFuncionamento
from .serializers import BannerSerializer, ConfiguracaoLojaSerializer, HorarioFuncionamentoSerializer


class ConfiguracaoLojaView(APIView):
    """Configuração é um singleton — expõe direto o objeto, sem rota de lista/pk."""

    permission_classes = [AllowAny]

    def get(self, request):
        return Response(ConfiguracaoLojaSerializer(ConfiguracaoLoja.carregar()).data)


class HorarioFuncionamentoViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = HorarioFuncionamento.objects.all()
    serializer_class = HorarioFuncionamentoSerializer
    permission_classes = [ReadOnlyOrAdmin]


class BannerViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = BannerSerializer
    permission_classes = [ReadOnlyOrAdmin]

    def get_queryset(self):
        agora = timezone.now()
        return (
            Banner.objects.filter(ativo=True)
            .filter(Q(valido_de__isnull=True) | Q(valido_de__lte=agora))
            .filter(Q(valido_ate__isnull=True) | Q(valido_ate__gte=agora))
        )
