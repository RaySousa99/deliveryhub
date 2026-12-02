from django.contrib import admin

from .models import Despesa, FechamentoCaixa, MovimentoCaixa


@admin.register(Despesa)
class DespesaAdmin(admin.ModelAdmin):
    exclude = ('anexo',)
    list_display = ("nome", "categoria", "valor", "data", "forma_pagamento")
    list_filter = ("categoria", "forma_pagamento")
    search_fields = ("nome", "descricao")


@admin.register(MovimentoCaixa)
class MovimentoCaixaAdmin(admin.ModelAdmin):
    list_display = ("tipo", "valor", "motivo", "funcionario", "criado_em")
    list_filter = ("tipo",)


@admin.register(FechamentoCaixa)
class FechamentoCaixaAdmin(admin.ModelAdmin):
    list_display = ("data", "saldo_inicial", "entradas", "saidas", "saldo_final_informado", "funcionario_responsavel")
