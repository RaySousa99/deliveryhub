from rest_framework import serializers

from apps.catalog.models import Categoria, Produto

from .models import Cupom


class CupomAdminSerializer(serializers.ModelSerializer):
    categorias = serializers.PrimaryKeyRelatedField(many=True, queryset=Categoria.objects.all(), required=False)
    produtos = serializers.PrimaryKeyRelatedField(many=True, queryset=Produto.objects.all(), required=False)

    class Meta:
        model = Cupom
        fields = [
            "id",
            "nome",
            "codigo",
            "descricao",
            "tipo_desconto",
            "valor",
            "valor_minimo_pedido",
            "limite_uso_total",
            "limite_uso_por_cliente",
            "usos_realizados",
            "valido_de",
            "valido_ate",
            "ativo",
            "aplicacao",
            "categorias",
            "produtos",
            "publico_alvo",
            "restringir_tipo_atendimento",
            "criado_em",
        ]
        read_only_fields = ["usos_realizados", "criado_em"]

    def validate_codigo(self, value):
        return value.strip().upper()

    def validate(self, attrs):
        def valor(campo, default=None):
            return attrs.get(campo, getattr(self.instance, campo, default))
        if valor('valor', 0) < 0 or (valor('tipo_desconto') == 'percentual' and valor('valor', 0) > 100):
            raise serializers.ValidationError({'valor': 'Informe um desconto válido, entre 0 e 100 para percentual.'})
        if valor('valido_de') and valor('valido_ate') and valor('valido_ate') <= valor('valido_de'):
            raise serializers.ValidationError({'valido_ate': 'O término precisa ser posterior ao início.'})
        return attrs
