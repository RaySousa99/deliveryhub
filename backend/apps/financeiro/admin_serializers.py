from rest_framework import serializers

from .models import Despesa, FechamentoCaixa, MovimentoCaixa


def _nome_usuario(usuario):
    if usuario is None:
        return None
    return usuario.get_full_name() or usuario.email


class DespesaAdminSerializer(serializers.ModelSerializer):
    from apps.core.uploads import validar_documento
    anexo = serializers.FileField(required=False, allow_null=True, validators=[validar_documento], write_only=True)
    forma_pagamento_nome = serializers.CharField(source="forma_pagamento.nome_exibicao", read_only=True)
    registrado_por_nome = serializers.SerializerMethodField()

    class Meta:
        model = Despesa
        fields = [
            "id",
            "nome",
            "categoria",
            "descricao",
            "valor",
            "data",
            "forma_pagamento",
            "forma_pagamento_nome",
            "anexo",
            "registrado_por_nome",
            "criado_em",
        ]

    def get_registrado_por_nome(self, despesa):
        return _nome_usuario(despesa.registrado_por)

    def get_anexo_url(self, obj):
        if not obj.anexo:
            return None
        from django.urls import reverse
        url = f'/api/v1/admin/financeiro/despesas/{obj.pk}/download_anexo/'
        request = self.context.get('request')
        return request.build_absolute_uri(url) if request else url

    def to_representation(self, instance):
        dados = super().to_representation(instance)
        dados['anexo'] = self.get_anexo_url(instance)
        return dados


class MovimentoCaixaAdminSerializer(serializers.ModelSerializer):
    funcionario_nome = serializers.SerializerMethodField()

    class Meta:
        model = MovimentoCaixa
        fields = ["id", "tipo", "valor", "motivo", "funcionario_nome", "criado_em"]

    def get_funcionario_nome(self, movimento):
        return _nome_usuario(movimento.funcionario)


class FechamentoCaixaAdminSerializer(serializers.ModelSerializer):
    saldo_final_calculado = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    diferenca = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    funcionario_responsavel_nome = serializers.SerializerMethodField()

    class Meta:
        model = FechamentoCaixa
        fields = [
            "id",
            "data",
            "saldo_inicial",
            "entradas",
            "saidas",
            "saldo_final_informado",
            "saldo_final_calculado",
            "diferenca",
            "funcionario_responsavel_nome",
            "criado_em",
        ]

    def get_funcionario_responsavel_nome(self, fechamento):
        return _nome_usuario(fechamento.funcionario_responsavel)
