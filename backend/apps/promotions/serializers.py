from rest_framework import serializers

from .models import Cupom, Promocao
from apps.orders.serializers import ItemPedidoEntradaSerializer


class CupomValidacaoEntradaSerializer(serializers.Serializer):
    codigo = serializers.CharField()
    subtotal = serializers.DecimalField(max_digits=10, decimal_places=2)
    tipo_atendimento = serializers.CharField(required=False, allow_blank=True)
    produtos_ids = serializers.ListField(child=serializers.IntegerField(), required=False, default=list)
    itens = ItemPedidoEntradaSerializer(many=True, required=False, default=list)


class CupomValidacaoSaidaSerializer(serializers.ModelSerializer):
    desconto = serializers.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        model = Cupom
        fields = ["codigo", "tipo_desconto", "valor", "desconto"]


class PromocaoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Promocao
        fields = [
            "id",
            "nome",
            "tipo",
            "descricao",
            "imagem",
            "percentual_desconto",
            "valor_desconto",
            "produtos",
            "categorias",
        ]
