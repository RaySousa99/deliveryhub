from django.db.models import Count, Sum
from django.db.models.functions import Coalesce
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend

from apps.accounts.authentication import AdminCookieJWTAuthentication
from apps.accounts.permissions import IsAdminStaff

from .filters import PedidoAdminFilter
from .models import Pedido
from .serializers import PedidoDetailSerializer, PedidoListaAdminSerializer
from .services import PedidoError, avancar_status_pedido, cancelar_pedido_pela_loja


class PedidoAdminViewSet(viewsets.ReadOnlyModelViewSet):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]
    lookup_field = "numero"
    lookup_value_regex = "[^/]+"
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_class = PedidoAdminFilter
    search_fields = ["numero", "nome_contato", "telefone_contato"]
    ordering_fields = ["criado_em", "total"]
    ordering = ["-criado_em"]

    def get_queryset(self):
        qs = Pedido.objects.select_related("forma_pagamento", "transacao_pix").prefetch_related(
            "itens__adicionais", "itens__ingredientes_removidos", "historico_status"
        )
        if self.action == "list":
            qs = qs.annotate(quantidade_itens=Coalesce(Sum("itens__quantidade"), 0))
        return qs

    def get_serializer_class(self):
        if self.action == "list":
            return PedidoListaAdminSerializer
        return PedidoDetailSerializer

    @action(detail=False, methods=["get"])
    def contadores(self, request):
        contagens = (
            Pedido.objects.filter(status=Pedido.Status.RECEBIDO)
            .values("tipo_atendimento")
            .annotate(total=Count("id"))
        )
        mapa = {c["tipo_atendimento"]: c["total"] for c in contagens}
        return Response(
            {
                "entrega": mapa.get(Pedido.TipoAtendimento.DELIVERY, 0),
                "retirada": mapa.get(Pedido.TipoAtendimento.RETIRADA, 0),
                "local": mapa.get(Pedido.TipoAtendimento.LOCAL, 0),
            }
        )

    @action(detail=True, methods=["post"])
    def avancar_status(self, request, numero=None):
        pedido = self.get_object()
        try:
            avancar_status_pedido(pedido, usuario=request.user)
        except PedidoError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        pedido.refresh_from_db()
        return Response(PedidoDetailSerializer(pedido).data)

    @action(detail=True, methods=["post"])
    def cancelar(self, request, numero=None):
        pedido = self.get_object()
        try:
            cancelar_pedido_pela_loja(pedido, motivo=request.data.get("motivo", ""), usuario=request.user)
        except PedidoError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        pedido.refresh_from_db()
        return Response(PedidoDetailSerializer(pedido).data)
