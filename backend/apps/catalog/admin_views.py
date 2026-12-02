from django.db.models import Count, ProtectedError, Q, Sum
from django.db.models.functions import Coalesce
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend

from apps.accounts.authentication import AdminCookieJWTAuthentication
from apps.accounts.permissions import IsAdminStaff
from apps.orders.models import Pedido

from .admin_filters import CategoriaAdminFilter, ProdutoAdminFilter
from .admin_serializers import (
    CategoriaAdminSerializer,
    ImagemProdutoAdminSerializer,
    NichoAdminSerializer,
    ProdutoAdminDetailSerializer,
    ProdutoAdminListSerializer,
    ProdutoAdminWriteSerializer,
)
from .models import Categoria, ImagemProduto, Nicho, Produto
from .services import duplicar_produto, excluir_produto

MENSAGEM_CATEGORIA_COM_PRODUTOS = (
    "Esta categoria possui produtos cadastrados. Transfira ou exclua os produtos antes de remover esta categoria."
)
MENSAGEM_NICHO_COM_PRODUTOS = (
    "Este nicho possui produtos cadastrados. Transfira ou exclua os produtos antes de remover este nicho."
)


class NichoAdminViewSet(viewsets.ModelViewSet):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]
    serializer_class = NichoAdminSerializer
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ["nome"]
    ordering_fields = ["nome", "ordem"]
    ordering = ["ordem", "nome"]

    def get_queryset(self):
        return Nicho.objects.annotate(
            produtos_count=Count("produtos", filter=Q(produtos__excluido_em__isnull=True))
        )

    def destroy(self, request, *args, **kwargs):
        # Produto.nicho é SET_NULL (ao contrário de categoria, que é PROTECT) — o bloqueio
        # aqui é só uma escolha de UX pra não desvincular produtos silenciosamente.
        instance = self.get_object()
        if Produto.objects.filter(nicho=instance).exists():
            return Response({"detail": MENSAGEM_NICHO_COM_PRODUTOS}, status=status.HTTP_400_BAD_REQUEST)
        return super().destroy(request, *args, **kwargs)


class AdminProdutosPagination(PageNumberPagination):
    page_size = 24


class ProdutoAdminViewSet(viewsets.ModelViewSet):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]
    lookup_field = "slug"
    lookup_value_regex = "[^/]+"
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_class = ProdutoAdminFilter
    search_fields = ["nome", "sku", "codigo"]
    ordering_fields = ["nome", "preco", "categoria__nome", "total_vendido", "criado_em", "destaque"]
    ordering = ["-criado_em"]
    pagination_class = AdminProdutosPagination

    def get_queryset(self):
        qs = Produto.objects.filter(excluido_em__isnull=True).select_related("categoria", "nicho")
        if self.action == "list":
            qs = qs.annotate(
                total_vendido=Coalesce(
                    Sum("itens_pedido__quantidade", filter=~Q(itens_pedido__pedido__status=Pedido.Status.CANCELADO)),
                    0,
                )
            )
        else:
            qs = qs.prefetch_related("galeria", "ingredientes", "grupos_adicionais__itens")
        return qs

    def get_serializer_class(self):
        if self.action == "list":
            return ProdutoAdminListSerializer
        if self.action in ("create", "update", "partial_update"):
            return ProdutoAdminWriteSerializer
        return ProdutoAdminDetailSerializer

    def _detalhe(self, produto):
        return ProdutoAdminDetailSerializer(produto, context=self.get_serializer_context()).data

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        produto = serializer.save()
        return Response(self._detalhe(produto), status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        produto = serializer.save()
        # A instância veio de uma queryset com prefetch_related — o upsert de
        # grupos_adicionais/itens muda o banco via .filter()/.exclude() (não usa o cache de
        # prefetch), mas .all() na resposta abaixo ainda leria o cache antigo sem refazer a
        # busca. Recarrega do banco pra a resposta refletir o estado pós-upsert de verdade.
        produto = self.get_queryset().get(pk=produto.pk)
        return Response(self._detalhe(produto))

    def destroy(self, request, *args, **kwargs):
        excluir_produto(self.get_object())
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"])
    def duplicar(self, request, slug=None):
        clone = duplicar_produto(self.get_object())
        return Response(self._detalhe(clone), status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["patch"], parser_classes=[MultiPartParser, FormParser])
    def imagem_principal(self, request, slug=None):
        produto = self.get_object()
        arquivo = request.FILES.get("imagem")
        if not arquivo:
            return Response({"detail": "Nenhum arquivo enviado."}, status=status.HTTP_400_BAD_REQUEST)
        produto.imagem_principal = arquivo
        produto.save(update_fields=["imagem_principal"])
        return Response(self._detalhe(produto))


class CategoriaAdminViewSet(viewsets.ModelViewSet):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]
    serializer_class = CategoriaAdminSerializer
    lookup_field = "slug"
    lookup_value_regex = "[^/]+"
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_class = CategoriaAdminFilter
    search_fields = ["nome"]
    ordering_fields = ["nome", "ordem"]
    ordering = ["ordem", "nome"]

    def get_queryset(self):
        return Categoria.objects.annotate(
            produtos_count=Count("produtos", filter=Q(produtos__excluido_em__isnull=True))
        )

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        # Produto.categoria é PROTECT — mesmo um produto com exclusão lógica (soft-delete)
        # continua referenciando a categoria de verdade no banco, então o pré-check precisa
        # considerar TODOS os produtos (não só os ativos) pra bater com o que o banco vai
        # de fato impedir.
        if Produto.objects.filter(categoria=instance).exists():
            return Response({"detail": MENSAGEM_CATEGORIA_COM_PRODUTOS}, status=status.HTTP_400_BAD_REQUEST)
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response({"detail": MENSAGEM_CATEGORIA_COM_PRODUTOS}, status=status.HTTP_400_BAD_REQUEST)


class ImagemProdutoAdminViewSet(viewsets.ModelViewSet):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]
    serializer_class = ImagemProdutoAdminSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    http_method_names = ["get", "post", "delete", "head", "options"]

    def get_queryset(self):
        qs = ImagemProduto.objects.select_related("produto")
        produto_id = self.request.query_params.get("produto")
        if produto_id:
            qs = qs.filter(produto_id=produto_id)
        return qs

    @action(detail=False, methods=["post"])
    def reordenar(self, request):
        ids_em_ordem = request.data.get("ids", [])
        for ordem, imagem_id in enumerate(ids_em_ordem):
            ImagemProduto.objects.filter(pk=imagem_id).update(ordem=ordem)
        return Response(status=status.HTTP_204_NO_CONTENT)
