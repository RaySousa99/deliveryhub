from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from django.conf import settings
from django.core import signing
from django.db import transaction
import hashlib
import json
import re
from .throttling import PedidoThrottle
from .models import SolicitacaoPedido

from .models import Pedido
from .serializers import PedidoCriarSerializer, PedidoDetailSerializer
from .services import PedidoError, cancelar_pedido_pelo_cliente, criar_pedido


class PedidoViewSet(mixins.CreateModelMixin, mixins.RetrieveModelMixin, mixins.ListModelMixin, viewsets.GenericViewSet):
    throttle_classes = [PedidoThrottle]
    lookup_field = "numero"
    lookup_value_regex = "[^/]+"

    def get_permissions(self):
        if self.action in ("list", "cancelar"):
            return [IsAuthenticated()]
        return [AllowAny()]

    def get_queryset(self):
        qs = Pedido.objects.select_related("forma_pagamento", "transacao_pix").prefetch_related(
            "itens__adicionais", "itens__ingredientes_removidos", "itens__produto", "historico_status"
        )
        if self.action == "list":
            cliente = getattr(self.request.user, "cliente", None)
            return qs.filter(cliente=cliente) if cliente else qs.none()
        if self.action == 'cancelar':
            cliente = getattr(self.request.user, 'cliente', None)
            return qs.filter(cliente=cliente) if cliente else qs.none()
        if self.action == 'retrieve':
            numero = self.kwargs.get('numero', '')
            cliente = getattr(self.request.user, 'cliente', None)
            try:
                autorizado = signing.loads(self.request.COOKIES.get(f'dh_pedido_{numero}', ''), salt='pedido-acesso', max_age=30 * 86400) == numero
            except signing.BadSignature:
                autorizado = False
            if autorizado:
                return qs.filter(numero=numero)
            return qs.filter(cliente=cliente) if cliente else qs.none()
        return qs

    def get_serializer_class(self):
        if self.action == "create":
            return PedidoCriarSerializer
        return PedidoDetailSerializer

    def create(self, request, *args, **kwargs):
        entrada = PedidoCriarSerializer(data=request.data)
        entrada.is_valid(raise_exception=True)

        chave = request.headers.get('Idempotency-Key', '')
        escopo = ''
        if chave:
            if not re.fullmatch(r'[a-zA-Z0-9_-]{8,100}', chave):
                return Response({'detail': 'Chave de solicitação inválida.'}, status=400)
            if request.user.is_authenticated:
                escopo = f'user:{request.user.pk}'
            else:
                try:
                    escopo = signing.loads(request.COOKIES.get('dh_checkout', ''), salt='checkout', max_age=7*86400)
                except signing.BadSignature:
                    return Response({'detail': 'Inicie a sessão segura antes de finalizar o pedido.'}, status=400)
            escopo = hashlib.sha256(escopo.encode()).hexdigest()
        with transaction.atomic():
            solicitacao = None
            pedido = None
            if chave:
                resumo = hashlib.sha256(json.dumps(request.data, sort_keys=True, separators=(',', ':')).encode()).hexdigest()
                solicitacao, _ = SolicitacaoPedido.objects.get_or_create(escopo=escopo, chave=chave, defaults={'resumo': resumo})
                solicitacao = SolicitacaoPedido.objects.select_for_update().get(pk=solicitacao.pk)
                if solicitacao.resumo != resumo:
                    return Response({'detail': 'Solicitação já utilizada com outros itens.'}, status=409)
                pedido = solicitacao.pedido
            if pedido is None:
                try:
                    pedido = criar_pedido(entrada.validated_data, usuario=request.user)
                except PedidoError as exc:
                    return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
                if solicitacao:
                    solicitacao.pedido = pedido
                    solicitacao.save(update_fields=['pedido'])

        response = Response(PedidoDetailSerializer(pedido).data, status=status.HTTP_201_CREATED)
        response.set_cookie(f'dh_pedido_{pedido.numero}', signing.dumps(pedido.numero, salt='pedido-acesso'), httponly=True, secure=settings.SIMPLE_JWT.get('AUTH_COOKIE_SECURE', False), samesite='Lax', max_age=30 * 86400)
        response['Cache-Control'] = 'no-store'
        return response

    @action(detail=True, methods=["post"])
    def cancelar(self, request, numero=None):
        pedido = self.get_object()
        cliente = getattr(request.user, "cliente", None)
        if cliente is None or pedido.cliente_id != cliente.id:
            raise PermissionDenied("Você não tem permissão para cancelar este pedido.")

        try:
            cancelar_pedido_pelo_cliente(pedido, motivo=request.data.get("motivo", ""), usuario=request.user)
        except PedidoError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        # Limpa o cache de prefetch (carregado em get_object antes do cancelamento) para
        # que a resposta traga a nova linha de historico_status recém-criada.
        pedido.refresh_from_db()
        return Response(PedidoDetailSerializer(pedido).data)
