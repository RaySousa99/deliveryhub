import django_filters
from django.db.models import Count, Q
from rest_framework import viewsets
from rest_framework.filters import SearchFilter
from django_filters.rest_framework import DjangoFilterBackend

from apps.core.permissions import ReadOnlyOrAdmin

from .models import Categoria, Nicho, Produto
from rest_framework.pagination import PageNumberPagination
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from django.db.models import F, Window
from django.db.models.functions import RowNumber
from .serializers import (
    CategoriaSerializer,
    NichoSerializer,
    ProdutoDetailSerializer,
    ProdutoListSerializer,
)


class ProdutoFilter(django_filters.FilterSet):
    categoria__slug = django_filters.CharFilter(field_name="categoria__slug")
    nicho__slug = django_filters.CharFilter(field_name="nicho__slug")
    destaque = django_filters.BooleanFilter()
    em_promocao = django_filters.BooleanFilter(method="filtrar_em_promocao")

    class Meta:
        model = Produto
        fields = ["categoria__slug", "nicho__slug", "destaque", "em_promocao"]

    def filtrar_em_promocao(self, queryset, name, value):
        return queryset.filter(preco_promocional__isnull=not value)


class CategoriaPagination(PageNumberPagination):
    page_size = 100


class VitrineView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        categorias = CategoriaViewSet().get_queryset().order_by('ordem', 'nome', 'pk')
        paginador = CategoriaPagination()
        pagina = paginador.paginate_queryset(categorias, request)
        produtos = Produto.objects.visiveis().filter(categoria_id__in=[c.pk for c in pagina]).annotate(
            posicao_vitrine=Window(RowNumber(), partition_by=[F('categoria_id')], order_by=[F('ordem').asc(), F('nome').asc(), F('pk').asc()])
        ).filter(posicao_vitrine__lte=4).select_related('categoria', 'nicho')
        mapa = {}
        for produto in produtos:
            mapa.setdefault(produto.categoria_id, []).append(produto)
        dados = []
        for categoria in pagina:
            item = CategoriaSerializer(categoria, context={'request': request}).data
            item['produtos_preview'] = ProdutoListSerializer(mapa.get(categoria.pk, []), many=True, context={'request': request}).data
            dados.append(item)
        return paginador.get_paginated_response(dados)


class NichoViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Nicho.objects.filter(ativo=True).order_by('ordem', 'nome', 'pk')
    serializer_class = NichoSerializer
    permission_classes = [ReadOnlyOrAdmin]
    lookup_field = "slug"


class CategoriaViewSet(viewsets.ReadOnlyModelViewSet):
    pagination_class = CategoriaPagination
    serializer_class = CategoriaSerializer
    permission_classes = [ReadOnlyOrAdmin]
    lookup_field = "slug"

    def get_queryset(self):
        return Categoria.objects.filter(ativo=True).order_by('ordem', 'nome', 'pk').annotate(
            produtos_count=Count(
                "produtos",
                filter=Q(produtos__disponivel=True, produtos__oculto=False, produtos__excluido_em__isnull=True)
                & (Q(produtos__controla_estoque=False) | Q(produtos__estoque__gt=0)),
            )
        )


class ProdutoViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [ReadOnlyOrAdmin]
    lookup_field = "slug"
    filter_backends = [DjangoFilterBackend, SearchFilter]
    filterset_class = ProdutoFilter
    search_fields = ["nome", "descricao"]

    def get_queryset(self):
        qs = Produto.objects.visiveis().select_related('categoria', 'nicho').order_by('ordem', 'nome', 'pk')
        if self.action == 'retrieve':
            qs = qs.prefetch_related('galeria', 'ingredientes', 'grupos_adicionais__itens')
        return qs

    def get_serializer_class(self):
        if self.action == "retrieve":
            return ProdutoDetailSerializer
        return ProdutoListSerializer
