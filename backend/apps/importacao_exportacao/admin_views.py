from django.http import HttpResponse
from rest_framework import status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.authentication import AdminCookieJWTAuthentication
from apps.accounts.permissions import IsAdminStaff

from . import services

EXTENSAO_PARA_FORMATO = {"json": "json", "csv": "csv", "xlsx": "excel", "xls": "excel"}


def _formato_por_nome_arquivo(nome: str) -> str | None:
    if "." not in nome:
        return None
    return EXTENSAO_PARA_FORMATO.get(nome.rsplit(".", 1)[-1].lower())


class ExportarView(APIView):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]

    def get(self, request):
        tipo = request.query_params.get("tipo", "")
        formato = request.query_params.get("formato", "json")
        try:
            conteudo, nome_arquivo, content_type = services.exportar(tipo, formato)
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        response = HttpResponse(conteudo, content_type=content_type)
        response["Content-Disposition"] = f'attachment; filename="{nome_arquivo}"'
        return response


class ImportarView(APIView):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        tipo = request.query_params.get("tipo", "")
        arquivo = request.FILES.get("arquivo")
        if not arquivo:
            return Response({"detail": "Nenhum arquivo enviado."}, status=status.HTTP_400_BAD_REQUEST)

        formato = request.query_params.get("formato") or _formato_por_nome_arquivo(arquivo.name)
        if not formato:
            return Response({"detail": "Não foi possível determinar o formato do arquivo."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            relatorio = services.importar(tipo, arquivo, formato)
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(relatorio)
