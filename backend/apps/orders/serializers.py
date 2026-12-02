from rest_framework import serializers

from apps.catalog.models import Ingrediente, ItemAdicional, Produto

from .models import HistoricoStatusPedido, ItemPedido, ItemPedidoAdicional, Pedido
from .services import STATUS_CANCELAVEIS_PELO_CLIENTE


class EnderecoEntradaSerializer(serializers.Serializer):
    cep = serializers.CharField(required=False, allow_blank=True, max_length=10)
    logradouro = serializers.CharField(max_length=200)
    numero = serializers.CharField(max_length=20)
    complemento = serializers.CharField(required=False, allow_blank=True, max_length=100)
    bairro = serializers.CharField(max_length=100)
    cidade = serializers.CharField(required=False, allow_blank=True, max_length=100)
    estado = serializers.CharField(required=False, allow_blank=True, max_length=2)
    referencia = serializers.CharField(required=False, allow_blank=True, max_length=200)
    salvar = serializers.BooleanField(required=False, default=False)
    apelido = serializers.CharField(required=False, allow_blank=True, max_length=50)


class AdicionalEntradaSerializer(serializers.Serializer):
    item_adicional_id = serializers.PrimaryKeyRelatedField(queryset=ItemAdicional.objects.all())
    quantidade = serializers.IntegerField(min_value=1, max_value=10000, default=1)


class ItemPedidoEntradaSerializer(serializers.Serializer):
    produto_id = serializers.PrimaryKeyRelatedField(queryset=Produto.objects.all())
    quantidade = serializers.IntegerField(min_value=1, max_value=10000)
    adicionais = AdicionalEntradaSerializer(many=True, required=False, default=list, max_length=30)
    ingredientes_removidos_ids = serializers.ListField(child=serializers.IntegerField(min_value=1), required=False, default=list, max_length=100)
    observacao = serializers.CharField(required=False, allow_blank=True, default="", max_length=255)

    def validate_ingredientes_removidos_ids(self, value):
        if len(set(value)) != len(value) or Ingrediente.objects.filter(pk__in=value).count() != len(value):
            raise serializers.ValidationError('Ingredientes inválidos.')
        return value


class PedidoCriarSerializer(serializers.Serializer):
    nome_contato = serializers.CharField(max_length=150)
    telefone_contato = serializers.CharField(max_length=20)
    tipo_atendimento = serializers.ChoiceField(choices=Pedido.TipoAtendimento.choices)
    endereco = EnderecoEntradaSerializer(required=False)
    itens = ItemPedidoEntradaSerializer(many=True, max_length=50)
    forma_pagamento_id = serializers.IntegerField()
    troco_para = serializers.DecimalField(max_digits=10, decimal_places=2, required=False, allow_null=True)
    cupom_codigo = serializers.CharField(required=False, allow_blank=True)
    observacao = serializers.CharField(required=False, allow_blank=True, default="", max_length=2000)

    def validate(self, dados):
        if not dados["itens"]:
            raise serializers.ValidationError("O pedido precisa ter ao menos um item.")
        if dados["tipo_atendimento"] == Pedido.TipoAtendimento.DELIVERY and "endereco" not in dados:
            raise serializers.ValidationError({"endereco": "Endereço é obrigatório para entrega."})
        return dados


class ItemAdicionalPedidoSerializer(serializers.ModelSerializer):
    class Meta:
        model = ItemPedidoAdicional
        fields = ["nome", "preco_adicional", "quantidade"]


class ItemPedidoSaidaSerializer(serializers.ModelSerializer):
    adicionais = ItemAdicionalPedidoSerializer(many=True, read_only=True)
    ingredientes_removidos = serializers.StringRelatedField(many=True)
    produto_imagem = serializers.ImageField(source="produto.imagem_principal", read_only=True, allow_null=True)

    class Meta:
        model = ItemPedido
        fields = [
            "id",
            "nome_produto",
            "produto_imagem",
            "preco_unitario",
            "quantidade",
            "observacao",
            "ingredientes_removidos",
            "adicionais",
            "subtotal",
        ]


class HistoricoStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = HistoricoStatusPedido
        fields = ["status", "observacao", "criado_em"]


class TransacaoPixSaidaSerializer(serializers.Serializer):
    identificador = serializers.CharField()
    qr_code_base64 = serializers.CharField()
    copia_e_cola = serializers.CharField()
    status = serializers.CharField()
    expira_em = serializers.DateTimeField()
    chave_pix = serializers.CharField()
    nome_beneficiario = serializers.CharField()
    banco = serializers.CharField()


class PedidoListaAdminSerializer(serializers.ModelSerializer):
    forma_pagamento_nome = serializers.CharField(source="forma_pagamento.nome_exibicao", read_only=True)
    forma_pagamento_tipo = serializers.CharField(source="forma_pagamento.tipo", read_only=True)
    quantidade_itens = serializers.IntegerField(read_only=True)

    class Meta:
        model = Pedido
        fields = [
            "numero",
            "nome_contato",
            "telefone_contato",
            "tipo_atendimento",
            "forma_pagamento_nome",
            "forma_pagamento_tipo",
            "total",
            "status",
            "quantidade_itens",
            "criado_em",
        ]


class PedidoDetailSerializer(serializers.ModelSerializer):
    itens = ItemPedidoSaidaSerializer(many=True, read_only=True)
    historico_status = HistoricoStatusSerializer(many=True, read_only=True)
    forma_pagamento_tipo = serializers.CharField(source="forma_pagamento.tipo", read_only=True)
    forma_pagamento_nome = serializers.CharField(source="forma_pagamento.nome_exibicao", read_only=True)
    transacao_pix = serializers.SerializerMethodField()
    pode_cancelar = serializers.SerializerMethodField()

    class Meta:
        model = Pedido
        fields = [
            "numero",
            "nome_contato",
            "telefone_contato",
            "tipo_atendimento",
            "endereco_entrega",
            "forma_pagamento_tipo",
            "forma_pagamento_nome",
            "troco_para",
            "subtotal",
            "desconto",
            "taxa_entrega",
            "total",
            "status",
            "pode_cancelar",
            "observacao",
            "criado_em",
            "itens",
            "historico_status",
            "transacao_pix",
        ]

    def get_transacao_pix(self, pedido):
        transacao = getattr(pedido, "transacao_pix", None)
        if not transacao:
            return None
        return TransacaoPixSaidaSerializer(transacao).data

    def get_pode_cancelar(self, pedido):
        return pedido.status in STATUS_CANCELAVEIS_PELO_CLIENTE
