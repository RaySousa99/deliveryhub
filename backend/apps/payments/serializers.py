from rest_framework import serializers
from django.conf import settings

from .models import FormaPagamento


class FormaPagamentoSerializer(serializers.ModelSerializer):
    simulado = serializers.SerializerMethodField()

    def get_simulado(self, obj):
        return obj.tipo == 'pix' and settings.PIX_PROVIDER.endswith('.MockPixProvider')
    class Meta:
        model = FormaPagamento
        fields = ["id", "tipo", "nome_exibicao", "instrucoes", "simulado"]
