from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin

from .models import Cargo, ConfiguracaoSeguranca, Funcionario, HistoricoLoginAdmin, User


@admin.register(User)
class UserAdmin(DjangoUserAdmin):
    fieldsets = DjangoUserAdmin.fieldsets + ((None, {"fields": ("telefone",)}),)


@admin.register(Cargo)
class CargoAdmin(admin.ModelAdmin):
    list_display = ("nome",)
    filter_horizontal = ("permissoes",)


@admin.register(Funcionario)
class FuncionarioAdmin(admin.ModelAdmin):
    exclude = ('totp_segredo', 'totp_pendente', 'totp_pendente_em', 'totp_ultimo_passo', 'codigos_recuperacao')
    readonly_fields = ('dois_fatores_ativo',)
    list_display = ("usuario", "cargo", "ativo", "data_admissao", "ultimo_acesso")
    list_filter = ("ativo", "cargo")
    autocomplete_fields = ("usuario",)


@admin.register(HistoricoLoginAdmin)
class HistoricoLoginAdminAdmin(admin.ModelAdmin):
    list_display = ("usuario", "ip", "criado_em")
    list_filter = ("usuario",)
    readonly_fields = ("usuario", "ip", "user_agent", "criado_em")


@admin.register(ConfiguracaoSeguranca)
class ConfiguracaoSegurancaAdmin(admin.ModelAdmin):
    list_display = ("tempo_sessao_minutos", "lembrar_login_padrao")

    def has_add_permission(self, request):
        return not ConfiguracaoSeguranca.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False
