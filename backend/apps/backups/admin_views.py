from django.http import FileResponse
from django.http import Http404
import logging
from .agendamento import BackupEmAndamento
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.authentication import AdminCookieJWTAuthentication
from apps.accounts.permissions import IsAdminStaff

from . import services
from .admin_serializers import BackupAdminSerializer, ConfiguracaoBackupAdminSerializer, RestaurarBackupSerializer
from .models import Backup, ConfiguracaoBackup


class BackupAdminViewSet(mixins.ListModelMixin, mixins.CreateModelMixin, viewsets.GenericViewSet):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]
    serializer_class = BackupAdminSerializer
    queryset = Backup.objects.select_related("criado_por")

    def create(self, request, *args, **kwargs):
        try:
            backup = services.criar_backup(request.user)
        except BackupEmAndamento as exc:
            return Response({'detail': str(exc)}, status=409)
        except Exception:
            logging.getLogger(__name__).exception('Falha no backup manual')
            return Response({'detail': 'Não foi possível criar o backup. Verifique espaço em disco e permissões.'}, status=503)
        return Response(self.get_serializer(backup).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["get"])
    def download(self, request, pk=None):
        backup = self.get_object()
        if backup.expirado_em:
            return Response({'detail': 'Arquivo removido pela retenção dos backups automáticos.'}, status=410)
        try:
            arquivo = backup.arquivo.open('rb')
        except FileNotFoundError:
            raise Http404('Arquivo de backup não encontrado.')
        response = FileResponse(arquivo, as_attachment=True, filename=backup.arquivo.name.split('/')[-1])
        response['Cache-Control'] = 'no-store'
        return response


class RestaurarBackupView(APIView):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        serializer = RestaurarBackupSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            services.restaurar_backup(serializer.validated_data["arquivo"])
        except BackupEmAndamento as exc:
            return Response({'detail': str(exc)}, status=409)
        except services.RestauracaoError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response({"detail": "Backup restaurado com sucesso."})


class ConfiguracaoBackupAdminView(APIView):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]

    def get(self, request):
        return Response(ConfiguracaoBackupAdminSerializer(ConfiguracaoBackup.carregar()).data)

    def patch(self, request):
        config = ConfiguracaoBackup.carregar()
        serializer = ConfiguracaoBackupAdminSerializer(config, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
