from rest_framework import serializers

from .models import FormaPagamento
from .pix_qrcode import gerar_payload_pix, gerar_qr_code_base64, normalizar_chave_pix


class FormaPagamentoAdminSerializer(serializers.ModelSerializer):
    pix_payload = serializers.SerializerMethodField()
    pix_qr_code_base64 = serializers.SerializerMethodField()

    class Meta:
        model = FormaPagamento
        fields = [
            "id",
            "tipo",
            "nome_exibicao",
            "ativo",
            "instrucoes",
            "pix_nome_beneficiario",
            "pix_cpf_cnpj",
            "pix_banco",
            "pix_chave",
            "pix_payload",
            "pix_qr_code_base64",
        ]
        read_only_fields = ["tipo"]

    def _payload(self, obj):
        if obj.tipo != FormaPagamento.Tipo.PIX or not obj.pix_chave:
            return None
        from apps.store.models import ConfiguracaoLoja

        config = ConfiguracaoLoja.carregar()
        try:
            return gerar_payload_pix(chave=obj.pix_chave, nome=obj.pix_nome_beneficiario or config.nome_empresa, cidade=config.cidade)
        except ValueError:
            return None

    def validate_pix_chave(self, value):
        if not value.strip():
            return ''
        try:
            return normalizar_chave_pix(value)
        except ValueError as exc:
            raise serializers.ValidationError(str(exc))

    def get_pix_payload(self, obj):
        return self._payload(obj)

    def get_pix_qr_code_base64(self, obj):
        payload = self._payload(obj)
        return gerar_qr_code_base64(payload) if payload else None
