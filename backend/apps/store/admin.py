from django.contrib import admin

from .models import Banner, ConfiguracaoLoja, HorarioFuncionamento, JanelaHorario


@admin.register(ConfiguracaoLoja)
class ConfiguracaoLojaAdmin(admin.ModelAdmin):
    list_display = ("nome_empresa", "telefone_contato", "email_contato")

    def has_add_permission(self, request):
        return not ConfiguracaoLoja.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False


class JanelaHorarioInline(admin.TabularInline):
    model = JanelaHorario
    extra = 1


@admin.register(HorarioFuncionamento)
class HorarioFuncionamentoAdmin(admin.ModelAdmin):
    list_display = ("dia_semana", "fechado")
    list_filter = ("fechado",)
    inlines = [JanelaHorarioInline]


@admin.register(Banner)
class BannerAdmin(admin.ModelAdmin):
    list_display = ("titulo", "ordem", "ativo")
    list_filter = ("ativo",)
