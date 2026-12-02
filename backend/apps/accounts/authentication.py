from django.conf import settings
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken


class CookieJWTAuthentication(JWTAuthentication):
    """Lê o access token do cookie httpOnly em vez do header Authorization,
    para que o mesmo mecanismo sirva tanto o storefront quanto o admin
    sem expor o token a JavaScript (mitiga roubo via XSS).

    ``cookie_setting_name`` indica qual chave de ``settings.SIMPLE_JWT`` guarda o
    nome do cookie a ler — permite reaproveitar a mesma lógica de validação de
    JWT para escopos de sessão separados (cliente vs. admin) sem duplicar código,
    ver ``AdminCookieJWTAuthentication``."""

    cookie_setting_name = "AUTH_COOKIE"
    escopo = 'cliente'

    def authenticate(self, request):
        raw_token = request.COOKIES.get(settings.SIMPLE_JWT[self.cookie_setting_name])
        if raw_token is None:
            return None

        validated_token = self.get_validated_token(raw_token)
        from .sessions import validar_sessao
        return validar_sessao(validated_token, self.escopo).usuario, validated_token


class AdminCookieJWTAuthentication(CookieJWTAuthentication):
    """Mesmo mecanismo de ``CookieJWTAuthentication``, mas lendo o cookie de
    sessão do painel administrativo (``dh_admin_access``) em vez do cookie do
    storefront — sessões de cliente e de admin nunca se misturam, mesmo no
    mesmo navegador."""

    cookie_setting_name = "AUTH_COOKIE_ADMIN"
    escopo = 'admin'
