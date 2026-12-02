from django.contrib.auth import authenticate
from django.shortcuts import get_object_or_404
from rest_framework import status, viewsets
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import Produto

from .models import Endereco, Favorito
from .serializers import EnderecoSerializer, FavoritoSerializer, PerfilSerializer, TrocarSenhaSerializer


def _cliente_do_usuario(usuario):
    cliente = getattr(usuario, "cliente", None)
    if cliente is None:
        raise PermissionDenied("Apenas clientes cadastrados possuem perfil.")
    return cliente


class EnderecoViewSet(viewsets.ModelViewSet):
    serializer_class = EnderecoSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        cliente = getattr(self.request.user, "cliente", None)
        if cliente is None:
            return Endereco.objects.none()
        return Endereco.objects.filter(cliente=cliente)

    def _definir_padrao_se_necessario(self, cliente, endereco, dados):
        if dados.get("padrao"):
            Endereco.objects.filter(cliente=cliente).exclude(pk=endereco.pk).update(padrao=False)

    def perform_create(self, serializer):
        cliente = _cliente_do_usuario(self.request.user)
        endereco = serializer.save(cliente=cliente)
        self._definir_padrao_se_necessario(cliente, endereco, serializer.validated_data)

    def perform_update(self, serializer):
        cliente = _cliente_do_usuario(self.request.user)
        endereco = serializer.save()
        self._definir_padrao_se_necessario(cliente, endereco, serializer.validated_data)


class PerfilView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        cliente = _cliente_do_usuario(request.user)
        return Response(PerfilSerializer(cliente).data)

    def patch(self, request):
        cliente = _cliente_do_usuario(request.user)
        serializer = PerfilSerializer(cliente, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class TrocarSenhaView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = TrocarSenhaSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        usuario = request.user
        if not authenticate(username=usuario.username, password=serializer.validated_data["senha_atual"]):
            return Response({"detail": "Senha atual incorreta."}, status=status.HTTP_400_BAD_REQUEST)

        usuario.set_password(serializer.validated_data["nova_senha"])
        usuario.save(update_fields=["password"])
        return Response(status=status.HTTP_204_NO_CONTENT)


class BoasVindasVistoView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        cliente = _cliente_do_usuario(request.user)
        cliente.boas_vindas_exibido = True
        cliente.save(update_fields=["boas_vindas_exibido"])
        return Response(status=status.HTTP_204_NO_CONTENT)


class FavoritoListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        cliente = _cliente_do_usuario(request.user)
        favoritos = Favorito.objects.filter(cliente=cliente).select_related("produto").order_by("-criado_em")
        return Response(FavoritoSerializer(favoritos, many=True).data)


class FavoritoToggleView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        produto_id = request.data.get("produto_id")
        from rest_framework import serializers
        entrada = serializers.IntegerField(min_value=1)
        produto_id = entrada.run_validation(produto_id)
        if not produto_id:
            return Response({"detail": "produto_id é obrigatório."}, status=status.HTTP_400_BAD_REQUEST)

        cliente = _cliente_do_usuario(request.user)
        favorito = Favorito.objects.filter(cliente=cliente, produto_id=produto_id).first()
        if favorito:
            favorito.delete()
            return Response({"favoritado": False})

        produto = get_object_or_404(Produto, pk=produto_id)
        Favorito.objects.create(cliente=cliente, produto=produto)
        return Response({"favoritado": True}, status=status.HTTP_201_CREATED)
