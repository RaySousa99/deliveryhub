from django.contrib import admin

from .models import FormaPagamento, TransacaoPix


@admin.register(FormaPagamento)
class FormaPagamentoAdmin(admin.ModelAdmin):
    list_display = ("nome_exibicao", "tipo", "ativo")
    list_filter = ("ativo", "tipo")
    search_fields = ("nome_exibicao",)


@admin.register(TransacaoPix)
class TransacaoPixAdmin(admin.ModelAdmin):
    list_display = ("identificador", "pedido", "valor", "status", "expira_em", "pago_em")
    list_filter = ("status",)
    search_fields = ("identificador",)
    autocomplete_fields = ("pedido",)
