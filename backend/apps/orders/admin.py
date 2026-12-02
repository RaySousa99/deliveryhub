import urllib.parse

from django.contrib import admin, messages
from django.http import HttpResponseRedirect

from .models import HistoricoStatusPedido, ItemPedido, ItemPedidoAdicional, Pedido
from .services import PedidoError, cancelar_pedido_pela_loja


def _link_whatsapp_cancelamento(pedido: Pedido) -> str:
    telefone = "".join(filter(str.isdigit, pedido.telefone_contato))
    mensagem = (
        f"Olá, {pedido.nome_contato}! Infelizmente precisamos cancelar o seu pedido #{pedido.numero}. "
        "Qualquer valor já pago será estornado ou combinado com você. Pedimos desculpas pelo transtorno."
    )
    return f"https://wa.me/{telefone}?text={urllib.parse.quote(mensagem)}"


@admin.action(description="Cancelar pedido selecionado e notificar cliente via WhatsApp")
def cancelar_e_notificar_whatsapp(modeladmin, request, queryset):
    if queryset.count() != 1:
        modeladmin.message_user(
            request, "Selecione exatamente um pedido para cancelar e notificar.", level=messages.ERROR
        )
        return None

    pedido = queryset.first()
    try:
        cancelar_pedido_pela_loja(pedido, motivo="Cancelado pelo lojista", usuario=request.user)
    except PedidoError as exc:
        modeladmin.message_user(request, str(exc), level=messages.ERROR)
        return None

    modeladmin.message_user(request, f"Pedido #{pedido.numero} cancelado. Abrindo o WhatsApp para notificar o cliente...")
    return HttpResponseRedirect(_link_whatsapp_cancelamento(pedido))


class ItemPedidoAdicionalInline(admin.TabularInline):
    model = ItemPedidoAdicional
    extra = 0


class ItemPedidoInline(admin.StackedInline):
    model = ItemPedido
    extra = 0
    show_change_link = True


class HistoricoStatusPedidoInline(admin.TabularInline):
    model = HistoricoStatusPedido
    extra = 0


@admin.register(Pedido)
class PedidoAdmin(admin.ModelAdmin):
    list_display = ("numero", "nome_contato", "tipo_atendimento", "status", "total", "criado_em")
    list_filter = ("status", "tipo_atendimento", "forma_pagamento")
    search_fields = ("numero", "nome_contato", "telefone_contato")
    autocomplete_fields = ("cliente", "forma_pagamento", "cupom")
    inlines = [ItemPedidoInline, HistoricoStatusPedidoInline]
    actions = [cancelar_e_notificar_whatsapp]


@admin.register(ItemPedido)
class ItemPedidoAdmin(admin.ModelAdmin):
    list_display = ("pedido", "nome_produto", "quantidade", "preco_unitario")
    autocomplete_fields = ("pedido", "produto", "ingredientes_removidos")
    inlines = [ItemPedidoAdicionalInline]
