from django.contrib.admin import AdminSite
from .forms import MfaAdminAuthenticationForm


class DeliveryHubAdminSite(AdminSite):
    login_form = MfaAdminAuthenticationForm

    def has_permission(self, request):
        if not super().has_permission(request):
            return False
        funcionario = getattr(request.user, 'funcionario', None)
        return funcionario is None or funcionario.ativo
