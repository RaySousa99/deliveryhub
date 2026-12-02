from django.contrib import admin

from .models import AreaEntrega


@admin.register(AreaEntrega)
class AreaEntregaAdmin(admin.ModelAdmin):
    list_display = ("nome", "tipo", "taxa_entrega", "pedido_minimo", "tempo_estimado_minutos", "ativo")
    list_filter = ("tipo", "ativo")
    search_fields = ("nome", "bairro")
