"""Transporte de recuperação: erros operacionais não podem parecer envio concluído."""
import logging
from contextlib import contextmanager
from smtplib import SMTPException

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.core.mail import get_connection
from django.core.mail.backends.smtp import EmailBackend as SmtpBackend
from django.views.decorators.debug import sensitive_variables
from rest_framework.exceptions import APIException

logger = logging.getLogger(__name__)


class RecuperacaoEmailIndisponivel(APIException):
    status_code = 503
    default_detail = 'A recuperação por e-mail está temporariamente indisponível. Tente novamente mais tarde ou entre em contato com a loja.'
    default_code = 'recuperacao_indisponivel'


@contextmanager
@sensitive_variables()
def conexao_recuperacao():
    try:
        from .models import ConfiguracaoEmail
        from .email_configuration import conexao_gmail, decifrar_senha
        config = ConfiguracaoEmail.objects.filter(pk=1).first()
        if config is not None:
            if not config.habilitado or not config.senha_cifrada:
                raise ImproperlyConfigured('Envio de e-mail desabilitado no painel.')
            conexao = conexao_gmail(config.remetente, decifrar_senha(config))
            conexao.deliveryhub_remetente = config.remetente
        else:
            if settings.EMAIL_BACKEND in (
                'django.core.mail.backends.console.EmailBackend',
                'django.core.mail.backends.filebased.EmailBackend',
                'django.core.mail.backends.dummy.EmailBackend',
            ):
                logger.warning('Recuperação indisponível: configure um transporte de envio de e-mail.')
                raise RecuperacaoEmailIndisponivel()
            conexao = get_connection(fail_silently=False)
            conexao.deliveryhub_remetente = settings.DEFAULT_FROM_EMAIL
        if isinstance(conexao, SmtpBackend):
            if not conexao.host:
                raise ImproperlyConfigured('Servidor de e-mail ausente.')
            if bool(conexao.username) != bool(conexao.password):
                raise ImproperlyConfigured('Credencial de envio incompleta.')
        # Abrir também para contas ausentes evita distinguir contas quando o SMTP cai.
        with conexao:
            yield conexao
    except (SMTPException, OSError, ImproperlyConfigured, ImportError, ValueError) as exc:
        # Não registrar senha SMTP, destinatário, corpo ou token de recuperação.
        logger.warning('Recuperação indisponível: falha no transporte de e-mail (%s).', type(exc).__name__)
        raise RecuperacaoEmailIndisponivel() from None
