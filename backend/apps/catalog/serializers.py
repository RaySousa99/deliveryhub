from rest_framework import serializers

from .models import (
    Categoria,
    GrupoAdicional,
    ImagemProduto,
    Ingrediente,
    ItemAdicional,
    Nicho,
    Produto,
)


class NichoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Nicho
        fields = ["id", "nome", "slug", "icone", "cor"]


class CategoriaSerializer(serializers.ModelSerializer):
    produtos_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Categoria
        fields = ["id", "nome", "slug", "icone", "imagem", "descricao", "ordem", "produtos_count"]


class IngredienteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Ingrediente
        fields = ["id", "nome", "icone", "preco_adicional", "disponivel"]


class ImagemProdutoSerializer(serializers.ModelSerializer):
    class Meta:
        model = ImagemProduto
        fields = ["id", "imagem", "ordem"]


class ItemAdicionalSerializer(serializers.ModelSerializer):
    class Meta:
        model = ItemAdicional
        fields = ["id", "nome", "preco_adicional", "disponivel", "ordem"]


class GrupoAdicionalSerializer(serializers.ModelSerializer):
    itens = ItemAdicionalSerializer(many=True, read_only=True)

    class Meta:
        model = GrupoAdicional
        fields = [
            "id",
            "nome",
            "obrigatorio",
            "tipo_selecao",
            "quantidade_minima",
            "quantidade_maxima",
            "ordem",
            "itens",
        ]


class ProdutoListSerializer(serializers.ModelSerializer):
    preco_atual = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    categoria_slug = serializers.SlugField(source="categoria.slug", read_only=True)

    class Meta:
        model = Produto
        fields = [
            "id",
            "nome",
            "slug",
            "descricao",
            "imagem_principal",
            "preco",
            "preco_promocional",
            "preco_atual",
            "tempo_preparo_minutos",
            "disponivel",
            "destaque",
            "ordem",
            "categoria",
            "categoria_slug",
            "nicho",
        ]


class ProdutoDetailSerializer(ProdutoListSerializer):
    galeria = ImagemProdutoSerializer(many=True, read_only=True)
    ingredientes = IngredienteSerializer(many=True, read_only=True)
    grupos_adicionais = GrupoAdicionalSerializer(many=True, read_only=True)

    class Meta(ProdutoListSerializer.Meta):
        fields = ProdutoListSerializer.Meta.fields + [
            "galeria",
            "ingredientes",
            "grupos_adicionais",
            "alergenicos",
            "peso_gramas",
            "codigo",
        ]
