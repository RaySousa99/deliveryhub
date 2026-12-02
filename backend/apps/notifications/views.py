from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.authentication import AdminCookieJWTAuthentication
from apps.accounts.permissions import IsAdminStaff

from .serializers import NotificacaoFeedSerializer
from .services import listar_notificacoes, marcar_todas_como_lidas


class NotificacoesAdminView(APIView):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]

    def get(self, request):
        notificacoes = listar_notificacoes()
        return Response(NotificacaoFeedSerializer(notificacoes, many=True).data)


class MarcarNotificacoesLidasView(APIView):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]

    def post(self, request):
        marcar_todas_como_lidas()
        return Response(status=status.HTTP_204_NO_CONTENT)
