from django.utils.decorators import method_decorator
from django.views.decorators.debug import sensitive_post_parameters, sensitive_variables
from rest_framework.permissions import BasePermission
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework import serializers

from .authentication import AdminCookieJWTAuthentication
from .permissions import IsAdminStaff
from .models import ConfiguracaoEmail
from .email_configuration import ConfiguracaoEmailEntrada, estado_email, salvar_configuracao, testar_configuracao


class AdministradorPrincipal(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_active and request.user.is_superuser)


@method_decorator(sensitive_post_parameters('senha_aplicativo'), name='dispatch')
class ConfiguracaoEmailView(APIView):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff, AdministradorPrincipal]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'email_configuracao'

    def get_throttles(self):
        return [] if self.request.method in ('GET', 'OPTIONS') else super().get_throttles()

    def get(self, request):
        return Response({**estado_email(), 'destinatario_teste': request.user.email})

    @sensitive_variables()
    def patch(self, request):
        entrada = ConfiguracaoEmailEntrada(data=request.data)
        entrada.is_valid(raise_exception=True)
        salvar_configuracao(entrada.validated_data)
        return self.get(request)

    def delete(self, request):
        # Não voltar silenciosamente a uma credencial antiga do ambiente após remover.
        ConfiguracaoEmail.objects.update_or_create(pk=1, defaults={'remetente': '', 'senha_cifrada': '', 'habilitado': False, 'validado_em': None})
        return self.get(request)


class TestarConfiguracaoEmailView(ConfiguracaoEmailView):
    http_method_names = ['post', 'options']

    @sensitive_variables()
    def post(self, request):
        entrada = ConfiguracaoEmailEntrada(data=request.data)
        entrada.is_valid(raise_exception=True)
        if not request.user.email:
            raise serializers.ValidationError('Cadastre um e-mail na sua conta de administrador para receber o teste.')
        testar_configuracao(entrada.validated_data, request.user.email)
        return Response({'detail': 'Mensagem aceita pelo servidor de envio. Confira sua caixa de entrada e o spam.'})
