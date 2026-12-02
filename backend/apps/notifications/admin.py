from django.contrib import admin

from .models import DispositivoPush, NotificacaoAdmin, NotificacaoEnviada


@admin.register(DispositivoPush)
class DispositivoPushAdmin(admin.ModelAdmin):
    list_display = ("usuario", "endpoint", "ativo")
    list_filter = ("ativo",)


@admin.register(NotificacaoEnviada)
class NotificacaoEnviadaAdmin(admin.ModelAdmin):
    list_display = ("titulo", "dispositivo", "enviado_com_sucesso", "criado_em")
    list_filter = ("enviado_com_sucesso",)


@admin.register(NotificacaoAdmin)
class NotificacaoAdminAdmin(admin.ModelAdmin):
    list_display = ("titulo", "tipo", "lida", "criado_em")
    list_filter = ("tipo", "lida")
