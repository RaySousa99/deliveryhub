from rest_framework import serializers

from apps.customers.models import Cliente
from apps.orders.models import Pedido


class PedidoResumoSerializer(serializers.ModelSerializer):
    forma_pagamento_nome = serializers.CharField(source="forma_pagamento.nome_exibicao", read_only=True)
    forma_pagamento_tipo = serializers.CharField(source="forma_pagamento.tipo", read_only=True)

    class Meta:
        model = Pedido
        fields = [
            "numero",
            "nome_contato",
            "tipo_atendimento",
            "forma_pagamento_nome",
            "forma_pagamento_tipo",
            "total",
            "status",
            "criado_em",
        ]


class ProdutoMaisVendidoSerializer(serializers.Serializer):
    produto_id = serializers.IntegerField(source="produto.id")
    nome = serializers.CharField(source="produto.nome")
    imagem = serializers.ImageField(source="produto.imagem_principal", use_url=True, allow_null=True)
    quantidade_vendida = serializers.IntegerField()
    receita = serializers.DecimalField(max_digits=10, decimal_places=2)
    percentual = serializers.FloatField()


class ClienteDestaqueSerializer(serializers.ModelSerializer):
    total_gasto = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = Cliente
        fields = ["id", "nome", "total_gasto"]


class ClientesResumoSerializer(serializers.Serializer):
    novos_hoje = serializers.IntegerField()
    recorrentes = serializers.IntegerField()
    total_cadastrados = serializers.IntegerField()
    cliente_destaque = ClienteDestaqueSerializer(allow_null=True)
