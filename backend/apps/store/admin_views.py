from django.db import transaction
from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.authentication import AdminCookieJWTAuthentication
from apps.accounts.permissions import IsAdminStaff
from apps.dashboard import services as dashboard_services

from .admin_serializers import (
    BannerAdminSerializer,
    ConfiguracaoLojaAdminSerializer,
    HorarioFuncionamentoAdminSerializer,
)
from .models import Banner, ConfiguracaoLoja, HorarioFuncionamento, JanelaHorario


class StatusManualSerializer(serializers.Serializer):
    status_manual = serializers.BooleanField(allow_null=True)


class AlterarStatusLojaView(APIView):
    """Override manual do status aberta/fechada — None faz a loja voltar a seguir o
    horário de funcionamento cadastrado (comportamento padrão, nada muda pra quem nunca
    usar o override)."""

    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]

    def patch(self, request):
        serializer = StatusManualSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        config = ConfiguracaoLoja.carregar()
        config.status_manual = serializer.validated_data["status_manual"]
        config.save(update_fields=["status_manual"])

        return Response(ConfiguracaoLojaAdminSerializer(config).data, status=status.HTTP_200_OK)


class ConfiguracaoLojaAdminView(APIView):
    """Configuração é um singleton — expõe direto o objeto, sem rota de lista/pk."""

    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        return Response(ConfiguracaoLojaAdminSerializer(ConfiguracaoLoja.carregar()).data)

    def patch(self, request):
        config = ConfiguracaoLoja.carregar()
        serializer = ConfiguracaoLojaAdminSerializer(config, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class HorarioFuncionamentoAdminView(APIView):
    """Os 7 dias são um conjunto fixo (não um CRUD genérico) — GET lista todos com suas
    janelas, PUT substitui o conjunto inteiro numa transação só."""

    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]

    def get(self, request):
        for dia in range(7):
            HorarioFuncionamento.objects.get_or_create(dia_semana=dia, defaults={'fechado': True})
        horarios = HorarioFuncionamento.objects.prefetch_related("janelas").order_by("dia_semana")
        return Response(HorarioFuncionamentoAdminSerializer(horarios, many=True).data)

    def put(self, request):
        serializer = HorarioFuncionamentoAdminSerializer(data=request.data, many=True)
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            for item in serializer.validated_data:
                janelas_dados = item.pop("janelas")
                horario, _ = HorarioFuncionamento.objects.update_or_create(
                    dia_semana=item["dia_semana"], defaults={"fechado": item["fechado"]}
                )
                horario.janelas.all().delete()
                JanelaHorario.objects.bulk_create(
                    [
                        JanelaHorario(horario=horario, abre_em=j["abre_em"], fecha_em=j["fecha_em"], ordem=i)
                        for i, j in enumerate(janelas_dados)
                    ]
                )

        horarios = HorarioFuncionamento.objects.prefetch_related("janelas").order_by("dia_semana")
        return Response(HorarioFuncionamentoAdminSerializer(horarios, many=True).data)


class BannerAdminViewSet(viewsets.ModelViewSet):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]
    serializer_class = BannerAdminSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    queryset = Banner.objects.all()
    filter_backends = [OrderingFilter]
    ordering_fields = ["ordem", "criado_em"]
    ordering = ["ordem"]

    @action(detail=True, methods=["post"])
    def duplicar(self, request, pk=None):
        original = self.get_object()
        clone = Banner.objects.get(pk=original.pk)
        clone.pk = None
        clone._state.adding = True
        clone.titulo = f"{original.titulo} (Cópia)" if original.titulo else ""
        clone.ativo = False
        clone.save()
        return Response(self.get_serializer(clone).data, status=status.HTTP_201_CREATED)


class SistemaAdminView(APIView):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]

    def get(self, request):
        return Response(dashboard_services.info_sistema())
