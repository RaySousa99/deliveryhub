from django.contrib import admin

from .models import Cupom, Promocao


@admin.register(Cupom)
class CupomAdmin(admin.ModelAdmin):
    list_display = ("codigo", "tipo_desconto", "valor", "ativo", "valido_de", "valido_ate", "usos_realizados")
    list_filter = ("ativo", "tipo_desconto")
    search_fields = ("codigo",)


@admin.register(Promocao)
class PromocaoAdmin(admin.ModelAdmin):
    list_display = ("nome", "tipo", "ativo", "valido_de", "valido_ate")
    list_filter = ("ativo", "tipo")
    search_fields = ("nome",)
    autocomplete_fields = ("produtos", "categorias")
