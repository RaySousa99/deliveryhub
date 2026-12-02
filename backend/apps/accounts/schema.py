from django.conf import settings
from drf_spectacular.extensions import OpenApiAuthenticationExtension


class ClienteCookieSchema(OpenApiAuthenticationExtension):
    target_class = 'apps.accounts.authentication.CookieJWTAuthentication'
    name = 'SessaoCliente'

    def get_security_definition(self, auto_schema):
        return {'type':'apiKey','in':'cookie','name':settings.SIMPLE_JWT['AUTH_COOKIE']}


class AdminCookieSchema(OpenApiAuthenticationExtension):
    target_class = 'apps.accounts.authentication.AdminCookieJWTAuthentication'
    name = 'SessaoAdministrador'

    def get_security_definition(self, auto_schema):
        return {'type':'apiKey','in':'cookie','name':settings.SIMPLE_JWT['AUTH_COOKIE_ADMIN']}
