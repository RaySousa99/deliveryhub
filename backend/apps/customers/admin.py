from django.contrib import admin

from .models import Cliente, Endereco, Favorito


class EnderecoInline(admin.TabularInline):
    model = Endereco
    extra = 0


@admin.register(Cliente)
class ClienteAdmin(admin.ModelAdmin):
    list_display = ("nome", "telefone", "usuario", "ultimo_acesso")
    search_fields = ("nome", "telefone", "usuario__email")
    inlines = [EnderecoInline]


@admin.register(Favorito)
class FavoritoAdmin(admin.ModelAdmin):
    list_display = ("cliente", "produto", "criado_em")
    autocomplete_fields = ("cliente", "produto")
