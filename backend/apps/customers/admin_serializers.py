from decimal import Decimal

from rest_framework import serializers

from .models import Cliente, Endereco, EtiquetaCliente


class EtiquetaClienteSerializer(serializers.ModelSerializer):
    class Meta:
        model = EtiquetaCliente
        fields = ["id", "nome", "cor"]


class EnderecoAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = Endereco
        fields = [
            "id",
            "apelido",
            "cep",
            "logradouro",
            "numero",
            "complemento",
            "bairro",
            "cidade",
            "estado",
            "referencia",
            "padrao",
        ]


class ClienteAdminListSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source="usuario.email", read_only=True)
    etiquetas = EtiquetaClienteSerializer(many=True, read_only=True)
    total_pedidos = serializers.IntegerField(read_only=True, default=0)
    total_gasto = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True, default=Decimal("0"))
    ultima_compra = serializers.DateTimeField(read_only=True, allow_null=True)

    class Meta:
        model = Cliente
        fields = [
            "id",
            "nome",
            "telefone",
            "email",
            "foto_perfil",
            "bloqueado",
            "etiquetas",
            "total_pedidos",
            "total_gasto",
            "ultima_compra",
            "criado_em",
        ]


class ClienteAdminDetailSerializer(ClienteAdminListSerializer):
    maior_compra = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True, allow_null=True)
    enderecos = EnderecoAdminSerializer(many=True, read_only=True)
    ticket_medio = serializers.SerializerMethodField()
    produtos_favoritos = serializers.SerializerMethodField()
    historico_pedidos = serializers.SerializerMethodField()

    class Meta(ClienteAdminListSerializer.Meta):
        fields = ClienteAdminListSerializer.Meta.fields + [
            "data_nascimento",
            "observacoes_internas",
            "maior_compra",
            "ticket_medio",
            "enderecos",
            "produtos_favoritos",
            "historico_pedidos",
        ]

    def get_ticket_medio(self, cliente):
        total_pedidos = getattr(cliente, "total_pedidos", 0) or 0
        total_gasto = getattr(cliente, "total_gasto", None) or Decimal("0")
        if not total_pedidos:
            return None
        return round(total_gasto / total_pedidos, 2)

    def get_produtos_favoritos(self, cliente):
        from django.db.models import Sum

        from apps.catalog.models import Produto
        from apps.orders.models import ItemPedido, Pedido

        agregados = list(
            ItemPedido.objects.filter(pedido__cliente=cliente)
            .exclude(pedido__status=Pedido.Status.CANCELADO)
            .values("produto_id")
            .annotate(quantidade_total=Sum("quantidade"))
            .order_by("-quantidade_total")[:5]
        )
        produtos_por_id = Produto.objects.in_bulk([a["produto_id"] for a in agregados])

        resultado = []
        for item in agregados:
            produto = produtos_por_id.get(item["produto_id"])
            if produto is None:
                continue
            resultado.append(
                {
                    "produto_id": produto.id,
                    "nome": produto.nome,
                    "slug": produto.slug,
                    "imagem": produto.imagem_principal.url if produto.imagem_principal else None,
                    "quantidade_total": item["quantidade_total"],
                }
            )
        return resultado

    def get_historico_pedidos(self, cliente):
        pedidos = cliente.pedidos.select_related("forma_pagamento").order_by("-criado_em")[:50]
        return [
            {
                "numero": pedido.numero,
                "criado_em": pedido.criado_em,
                "total": pedido.total,
                "forma_pagamento_nome": pedido.forma_pagamento.nome_exibicao,
                "status": pedido.status,
            }
            for pedido in pedidos
        ]


class ClienteAdminWriteSerializer(serializers.ModelSerializer):
    etiquetas = serializers.PrimaryKeyRelatedField(
        many=True, queryset=EtiquetaCliente.objects.all(), required=False
    )

    class Meta:
        model = Cliente
        fields = ["nome", "telefone", "data_nascimento", "observacoes_internas", "etiquetas"]
