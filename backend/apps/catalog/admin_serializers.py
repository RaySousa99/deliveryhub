from decimal import Decimal

from django.utils.text import slugify
from rest_framework import serializers

from .models import Categoria, GrupoAdicional, ImagemProduto, ItemAdicional, Nicho, Produto
from .services import slug_unico


class NichoAdminSerializer(serializers.ModelSerializer):
    produtos_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Nicho
        fields = ["id", "nome", "slug", "icone", "cor", "configuracoes", "ativo", "ordem", "produtos_count"]
        read_only_fields = ["slug"]

    def create(self, validated_data):
        validated_data["slug"] = slug_unico(Nicho.objects, slugify(validated_data["nome"]))
        return super().create(validated_data)


class CategoriaAdminSerializer(serializers.ModelSerializer):
    produtos_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Categoria
        fields = ["id", "nome", "slug", "nicho", "descricao", "icone", "cor", "imagem", "ativo", "ordem", "produtos_count"]
        read_only_fields = ["slug"]

    def create(self, validated_data):
        validated_data["slug"] = slug_unico(Categoria.objects, slugify(validated_data["nome"]))
        return super().create(validated_data)


class ImagemProdutoAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = ImagemProduto
        fields = ["id", "produto", "imagem", "ordem"]
        extra_kwargs = {"produto": {"write_only": True}}


class ItemAdicionalAdminSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(required=False)

    class Meta:
        model = ItemAdicional
        fields = ["id", "nome", "preco_adicional", "disponivel", "ordem"]


class GrupoAdicionalAdminSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(required=False)
    itens = ItemAdicionalAdminSerializer(many=True, required=False)

    class Meta:
        model = GrupoAdicional
        fields = ["id", "nome", "obrigatorio", "tipo_selecao", "quantidade_minima", "quantidade_maxima", "ativo", "ordem", "itens"]


class ProdutoAdminListSerializer(serializers.ModelSerializer):
    categoria_nome = serializers.CharField(source="categoria.nome", read_only=True)
    categoria_slug = serializers.SlugField(source="categoria.slug", read_only=True)
    preco_atual = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    esgotado = serializers.BooleanField(read_only=True)
    total_vendido = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Produto
        fields = [
            "id",
            "nome",
            "slug",
            "descricao_curta",
            "imagem_principal",
            "categoria",
            "categoria_nome",
            "categoria_slug",
            "preco",
            "preco_promocional",
            "preco_atual",
            "tempo_preparo_minutos",
            "controla_estoque",
            "estoque",
            "disponivel",
            "destaque",
            "esgotado",
            "oculto",
            "total_vendido",
            "ordem",
            "criado_em",
        ]


class ProdutoAdminDetailSerializer(serializers.ModelSerializer):
    categoria_nome = serializers.CharField(source="categoria.nome", read_only=True)
    preco_atual = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    esgotado = serializers.BooleanField(read_only=True)
    galeria = ImagemProdutoAdminSerializer(many=True, read_only=True)
    grupos_adicionais = GrupoAdicionalAdminSerializer(many=True, read_only=True)
    desconto_percentual = serializers.SerializerMethodField()

    class Meta:
        model = Produto
        fields = [
            "id",
            "nome",
            "slug",
            "descricao_curta",
            "descricao",
            "categoria",
            "categoria_nome",
            "nicho",
            "codigo",
            "sku",
            "imagem_principal",
            "preco",
            "preco_promocional",
            "preco_atual",
            "desconto_percentual",
            "controla_estoque",
            "estoque",
            "estoque_minimo",
            "esgotado",
            "tempo_preparo_minutos",
            "alergenicos",
            "peso_gramas",
            "disponivel_entrega",
            "disponivel_retirada",
            "disponivel_local",
            "disponivel",
            "destaque",
            "novo",
            "mais_vendido",
            "oculto",
            "permite_observacao",
            "sazonal",
            "ordem",
            "galeria",
            "grupos_adicionais",
            "criado_em",
        ]

    def get_desconto_percentual(self, produto):
        if not produto.preco_promocional or not produto.preco:
            return None
        desconto = (produto.preco - produto.preco_promocional) / produto.preco * Decimal("100")
        return round(desconto, 2)


class ProdutoAdminWriteSerializer(serializers.ModelSerializer):
    """Serializer de escrita (create/update) do produto — recebe JSON puro (upload de
    imagem_principal e galeria acontecem em endpoints multipart dedicados, ver
    admin_views.py). desconto_percentual é a única forma de definir promoção: o
    administrador nunca informa preco_promocional diretamente, ele é sempre calculado
    aqui a partir da porcentagem — evita o preço final ficar dessincronizado do desconto
    exibido. grupos_adicionais entra como upsert (nunca delete cego): ItemAdicional e
    GrupoAdicional são referenciados por ItemPedidoAdicional com on_delete=PROTECT, então
    remover um adicional já vendido de um pedido quebraria com 500 — em vez disso vira
    soft-hide (disponivel/ativo=False) quando há histórico, e hard-delete só quando não há."""

    desconto_percentual = serializers.DecimalField(
        max_digits=5,
        decimal_places=2,
        required=False,
        allow_null=True,
        write_only=True,
        min_value=Decimal("0"),
        max_value=Decimal("100"),
    )
    grupos_adicionais = GrupoAdicionalAdminSerializer(many=True, required=False)

    class Meta:
        model = Produto
        fields = [
            "nome",
            "descricao_curta",
            "descricao",
            "categoria",
            "nicho",
            "codigo",
            "sku",
            "preco",
            "desconto_percentual",
            "controla_estoque",
            "estoque",
            "estoque_minimo",
            "tempo_preparo_minutos",
            "alergenicos",
            "peso_gramas",
            "disponivel_entrega",
            "disponivel_retirada",
            "disponivel_local",
            "disponivel",
            "destaque",
            "novo",
            "mais_vendido",
            "oculto",
            "permite_observacao",
            "sazonal",
            "ordem",
            "grupos_adicionais",
        ]

    def _calcular_preco_promocional(self, preco, desconto_percentual):
        if not desconto_percentual:
            return None
        preco_promocional = preco * (Decimal("1") - Decimal(desconto_percentual) / Decimal("100"))
        return preco_promocional.quantize(Decimal("0.01"))

    def create(self, validated_data):
        grupos_data = validated_data.pop("grupos_adicionais", [])
        desconto = validated_data.pop("desconto_percentual", None)
        validated_data["preco_promocional"] = self._calcular_preco_promocional(validated_data["preco"], desconto)
        validated_data["slug"] = slug_unico(Produto.objects, slugify(validated_data["nome"]))

        produto = Produto.objects.create(**validated_data)
        self._sincronizar_grupos_adicionais(produto, grupos_data)
        return produto

    def update(self, instance, validated_data):
        grupos_data = validated_data.pop("grupos_adicionais", None)
        if "desconto_percentual" in validated_data or "preco" in validated_data:
            desconto = validated_data.pop("desconto_percentual", None)
            preco = validated_data.get("preco", instance.preco)
            validated_data["preco_promocional"] = self._calcular_preco_promocional(preco, desconto)

        for campo, valor in validated_data.items():
            setattr(instance, campo, valor)
        instance.save()

        if grupos_data is not None:
            self._sincronizar_grupos_adicionais(instance, grupos_data)
        return instance

    def _sincronizar_grupos_adicionais(self, produto, grupos_data):
        from apps.orders.models import ItemPedidoAdicional

        grupos_recebidos_ids = set()
        for grupo_data in grupos_data:
            grupo_data = dict(grupo_data)
            itens_data = grupo_data.pop("itens", [])
            grupo_id = grupo_data.pop("id", None)

            grupo = produto.grupos_adicionais.filter(pk=grupo_id).first() if grupo_id else None
            if grupo:
                for campo, valor in grupo_data.items():
                    setattr(grupo, campo, valor)
                grupo.save()
            else:
                grupo = GrupoAdicional.objects.create(produto=produto, **grupo_data)
            grupos_recebidos_ids.add(grupo.id)

            itens_recebidos_ids = set()
            for item_data in itens_data:
                item_data = dict(item_data)
                item_id = item_data.pop("id", None)
                item = grupo.itens.filter(pk=item_id).first() if item_id else None
                if item:
                    for campo, valor in item_data.items():
                        setattr(item, campo, valor)
                    item.save()
                else:
                    item = ItemAdicional.objects.create(grupo=grupo, **item_data)
                itens_recebidos_ids.add(item.id)

            for item_orfao in grupo.itens.exclude(pk__in=itens_recebidos_ids):
                if ItemPedidoAdicional.objects.filter(item_adicional=item_orfao).exists():
                    item_orfao.disponivel = False
                    item_orfao.save(update_fields=["disponivel"])
                else:
                    item_orfao.delete()

        for grupo_orfao in produto.grupos_adicionais.exclude(pk__in=grupos_recebidos_ids):
            if ItemPedidoAdicional.objects.filter(item_adicional__grupo=grupo_orfao).exists():
                grupo_orfao.ativo = False
                grupo_orfao.save(update_fields=["ativo"])
            else:
                grupo_orfao.delete()
