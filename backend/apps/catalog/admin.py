from django.contrib import admin

from .models import (
    Categoria,
    GrupoAdicional,
    ImagemProduto,
    Ingrediente,
    ItemAdicional,
    Nicho,
    Produto,
)


@admin.register(Nicho)
class NichoAdmin(admin.ModelAdmin):
    list_display = ("nome", "ativo", "ordem")
    list_filter = ("ativo",)
    search_fields = ("nome",)
    prepopulated_fields = {"slug": ("nome",)}


@admin.register(Categoria)
class CategoriaAdmin(admin.ModelAdmin):
    list_display = ("nome", "nicho", "ativo", "ordem")
    list_filter = ("ativo", "nicho")
    search_fields = ("nome",)
    prepopulated_fields = {"slug": ("nome",)}


@admin.register(Ingrediente)
class IngredienteAdmin(admin.ModelAdmin):
    list_display = ("nome", "preco_adicional", "disponivel")
    list_filter = ("disponivel",)
    search_fields = ("nome",)


class ImagemProdutoInline(admin.TabularInline):
    model = ImagemProduto
    extra = 0


class ItemAdicionalInline(admin.TabularInline):
    model = ItemAdicional
    extra = 0


class GrupoAdicionalInline(admin.StackedInline):
    model = GrupoAdicional
    extra = 0
    show_change_link = True


@admin.register(Produto)
class ProdutoAdmin(admin.ModelAdmin):
    list_display = ("nome", "categoria", "nicho", "preco", "preco_promocional", "disponivel", "destaque", "estoque")
    list_filter = ("disponivel", "destaque", "categoria", "nicho")
    search_fields = ("nome", "sku", "codigo")
    prepopulated_fields = {"slug": ("nome",)}
    autocomplete_fields = ("categoria", "nicho", "ingredientes")
    inlines = [ImagemProdutoInline, GrupoAdicionalInline]


@admin.register(GrupoAdicional)
class GrupoAdicionalAdmin(admin.ModelAdmin):
    list_display = ("nome", "produto", "obrigatorio", "tipo_selecao", "quantidade_minima", "quantidade_maxima")
    list_filter = ("obrigatorio", "tipo_selecao")
    autocomplete_fields = ("produto",)
    inlines = [ItemAdicionalInline]
