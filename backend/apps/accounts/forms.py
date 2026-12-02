from django import forms
from django.contrib.admin.forms import AdminAuthenticationForm


class MfaAdminAuthenticationForm(AdminAuthenticationForm):
    codigo = forms.CharField(label='Código do autenticador ou recuperação (se ativado)', required=False, max_length=32,
                             widget=forms.TextInput(attrs={'autocomplete':'one-time-code'}))

    def confirm_login_allowed(self, user):
        super().confirm_login_allowed(user)
        funcionario = getattr(user, 'funcionario', None)
        if funcionario is not None and not funcionario.ativo:
            raise forms.ValidationError('Acesso administrativo desativado.')
        from .mfa import verificar
        if not verificar(user, self.cleaned_data.get('codigo', '')):
            raise forms.ValidationError('Informe um código válido do autenticador ou de recuperação.')

    def clean(self):
        from django.core.cache import cache
        from django.utils.crypto import salted_hmac
        ident = self.request.META.get('REMOTE_ADDR', '') if self.request else ''
        chave = 'django-admin-login:' + salted_hmac('admin-rate', ident).hexdigest()
        tentativas = cache.get(chave, 0)
        if tentativas >= 10:
            raise forms.ValidationError('Muitas tentativas. Aguarde um minuto e tente novamente.')
        if not cache.add(chave, 1, timeout=60):
            try:
                cache.incr(chave)
            except ValueError:
                cache.add(chave, 1, timeout=60)
        return super().clean()
