from django.conf import settings
from django.utils import timezone
from django.utils.crypto import constant_time_compare, salted_hmac
from rest_framework_simplejwt.exceptions import InvalidToken
from rest_framework_simplejwt.tokens import RefreshToken, AccessToken
from .models import SessaoUsuario
from django.core.exceptions import ValidationError


def assinatura_senha(usuario):
    return salted_hmac('credenciais-sessao', usuario.password).hexdigest()


def validar_sessao(token, escopo):
    try:
        sessao = SessaoUsuario.objects.select_related('usuario__funcionario__cargo').get(
            pk=token.get('sid'), usuario_id=token.get('user_id'), escopo=escopo,
            revogada_em__isnull=True, expira_em__gt=timezone.now(),
        )
    except (SessaoUsuario.DoesNotExist, ValueError, TypeError, ValidationError):
        raise InvalidToken('Sessão inválida. Entre novamente.')
    usuario = sessao.usuario
    if not usuario.is_active or not constant_time_compare(token.get('pwd', ''), assinatura_senha(usuario)):
        raise InvalidToken('Sessão encerrada. Entre novamente.')
    funcionario = getattr(usuario, 'funcionario', None)
    if escopo == 'admin' and (not usuario.is_staff or (funcionario is not None and not funcionario.ativo)):
        raise InvalidToken('Sessão encerrada.')
    return sessao


def revogar_sessao(request, escopo):
    cfg = settings.SIMPLE_JWT
    for nome, classe in ((cfg['AUTH_COOKIE_ADMIN_REFRESH' if escopo == 'admin' else 'AUTH_COOKIE_REFRESH'], RefreshToken),
                         (cfg['AUTH_COOKIE_ADMIN' if escopo == 'admin' else 'AUTH_COOKIE'], AccessToken)):
        try:
            token = classe(request.COOKIES.get(nome, ''))
            sessao = validar_sessao(token, escopo)
            SessaoUsuario.objects.filter(pk=sessao.pk).update(revogada_em=timezone.now())
            return
        except Exception as exc:
            from rest_framework_simplejwt.exceptions import TokenError
            if not isinstance(exc, (TokenError, InvalidToken)):
                raise
