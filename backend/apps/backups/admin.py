from django.contrib import admin

from .models import Backup, ConfiguracaoBackup


@admin.register(Backup)
class BackupAdmin(admin.ModelAdmin):
    list_display = ("criado_em", "tipo", "tamanho_bytes", "criado_por")
    list_filter = ("tipo",)
    fields = ("criado_em", "tipo", "tamanho_bytes", "criado_por", "sha256", "expirado_em")

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False

    def has_change_permission(self, request, obj=None):
        return False


@admin.register(ConfiguracaoBackup)
class ConfiguracaoBackupAdmin(admin.ModelAdmin):
    list_display = ("automatico_ativo", "automatico_frequencia")

    def has_add_permission(self, request):
        return not ConfiguracaoBackup.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False
