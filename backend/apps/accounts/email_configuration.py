"""Configuração Gmail pelo painel; segredo cifrado e SMTP restrito ao provedor."""
import base64
import hashlib
import re
from contextlib import contextmanager
from smtplib import SMTPAuthenticationError, SMTPException

from cryptography.fernet import Fernet, InvalidToken
from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.core.mail import EmailMessage
from django.core.mail.backends.smtp import EmailBackend
from django.utils import timezone
from django.views.decorators.debug import sensitive_variables
from rest_framework import serializers
from rest_framework.exceptions import APIException

from .models import ConfiguracaoEmail


class FalhaConfiguracaoEmail(APIException):
    status_code = 503
    default_detail = 'Não foi possível conectar ao serviço de e-mail. Confira sua conexão e tente novamente.'
    default_code = 'envio_indisponivel'


def cifra_email():
    chave = settings.EMAIL_ENCRYPTION_KEY or base64.urlsafe_b64encode(hashlib.sha256(('smtp:' + settings.SECRET_KEY).encode()).digest())
    return Fernet(chave)


@sensitive_variables()
def decifrar_senha(config):
    try:
        return cifra_email().decrypt(config.senha_cifrada.encode()).decode()
    except (InvalidToken, ValueError, UnicodeError):
        raise ImproperlyConfigured('Credencial de envio inacessível. Configure uma nova senha de aplicativo.') from None


@sensitive_variables()
def conexao_gmail(remetente, senha):
    return EmailBackend(host='smtp.gmail.com', port=587, username=remetente, password=senha,
                       use_tls=True, use_ssl=False, timeout=10, fail_silently=False)


def estado_email():
    config = ConfiguracaoEmail.objects.filter(pk=1).first()
    if config is not None:
        return {'remetente': config.remetente, 'configurado': bool(config.habilitado and config.senha_cifrada),
                'origem': 'painel', 'validado_em': config.validado_em}
    configurado = bool(settings.EMAIL_BACKEND == 'django.core.mail.backends.smtp.EmailBackend'
                       and settings.EMAIL_HOST and settings.EMAIL_HOST_USER and settings.EMAIL_HOST_PASSWORD)
    return {'remetente': settings.EMAIL_HOST_USER or '', 'configurado': configurado,
            'origem': 'ambiente' if configurado else 'nenhuma', 'validado_em': None}


class ConfiguracaoEmailEntrada(serializers.Serializer):
    remetente = serializers.EmailField(max_length=254)
    senha_aplicativo = serializers.CharField(write_only=True, required=False, allow_blank=True, max_length=128)

    @sensitive_variables()
    def validate(self, dados):
        senha = re.sub(r'\s', '', dados.get('senha_aplicativo', ''))
        if senha:
            if not re.fullmatch(r'[A-Za-z0-9]{16}', senha):
                raise serializers.ValidationError({'senha_aplicativo': 'Informe a senha de aplicativo de 16 caracteres gerada pelo Google.'})
        else:
            config = ConfiguracaoEmail.objects.filter(pk=1, habilitado=True).first()
            if config and config.remetente.casefold() == dados['remetente'].casefold() and config.senha_cifrada:
                try:
                    senha = decifrar_senha(config)
                except ImproperlyConfigured:
                    raise serializers.ValidationError({'senha_aplicativo': 'Informe uma nova senha de aplicativo para reautorizar o envio.'}) from None
            else:
                raise serializers.ValidationError({'senha_aplicativo': 'Informe a senha de aplicativo da conta remetente.'})
        dados['senha_aplicativo'] = senha
        return dados


@contextmanager
@sensitive_variables()
def validar_conexao(remetente, senha):
    try:
        with conexao_gmail(remetente, senha) as conexao:
            yield conexao
    except SMTPAuthenticationError:
        raise serializers.ValidationError({'senha_aplicativo': 'O Google recusou a autorização. Confira o e-mail remetente e a senha de aplicativo.'}) from None
    except (SMTPException, OSError, ImproperlyConfigured, ValueError):
        raise FalhaConfiguracaoEmail() from None


@sensitive_variables()
def salvar_configuracao(dados):
    # Autenticar antes de substituir uma configuração que já funciona. Não envia e-mail.
    with validar_conexao(dados['remetente'], dados['senha_aplicativo']):
        pass
    try:
        cifrada = cifra_email().encrypt(dados['senha_aplicativo'].encode()).decode()
    except (ValueError, TypeError):
        raise FalhaConfiguracaoEmail('Não foi possível proteger a credencial. Confira a configuração de criptografia do servidor.') from None
    ConfiguracaoEmail.objects.update_or_create(pk=1, defaults={'remetente': dados['remetente'], 'senha_cifrada': cifrada,
                                                           'habilitado': True, 'validado_em': timezone.now()})


@sensitive_variables()
def testar_configuracao(dados, destinatario):
    from .email_design import identidade_email, remetente_identificado
    identidade, _ = identidade_email()
    # Destino da sessão autenticada, nunca de um campo enviado pelo navegador.
    with validar_conexao(dados['remetente'], dados['senha_aplicativo']) as conexao:
        mensagem = EmailMessage(f"{identidade['empresa']} | Teste de envio",
                               f"O serviço de envio de {identidade['empresa']} recebeu sua mensagem de teste. Nenhuma senha foi alterada.",
                               remetente_identificado(dados['remetente'], identidade['empresa'], 'Teste de envio'), [destinatario], connection=conexao)
        if mensagem.send(fail_silently=False) != 1:
            raise FalhaConfiguracaoEmail('O servidor não aceitou a mensagem de teste. Tente novamente.')
