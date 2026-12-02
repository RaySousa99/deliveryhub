from rest_framework import serializers

from .models import AreaEntrega


class AreaEntregaSerializer(serializers.ModelSerializer):
    class Meta:
        model = AreaEntrega
        fields = [
            "id",
            "tipo",
            "nome",
            "taxa_entrega",
            "pedido_minimo",
            "frete_gratis_acima_de",
            "tempo_estimado_minutos",
        ]
