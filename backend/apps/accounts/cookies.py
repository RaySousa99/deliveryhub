from django.conf import settings
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from django.utils import timezone
from .models import SessaoUsuario
from .sessions import assinatura_senha


def cookie_kwargs(*, samesite: str) -> dict:
    cfg = settings.SIMPLE_JWT
    return {
        "httponly": cfg["AUTH_COOKIE_HTTP_ONLY"],
        "samesite": samesite,
        "secure": cfg.get("AUTH_COOKIE_SECURE", False),
        "path": "/",
    }


def set_auth_cookies(
    response: Response,
    user,
    *,
    access_name: str,
    refresh_name: str,
    samesite: str,
    lembrar_me: bool = True,
    access_lifetime=None,
    sessao=None,
) -> None:
    cfg = settings.SIMPLE_JWT
    if sessao is None:
        sessao = SessaoUsuario.objects.create(usuario=user, escopo='admin' if access_name == cfg['AUTH_COOKIE_ADMIN'] else 'cliente', lembrar=lembrar_me, expira_em=timezone.now()+cfg['REFRESH_TOKEN_LIFETIME'])
    refresh = RefreshToken.for_user(user)
    refresh['sid'] = str(sessao.pk)
    refresh['pwd'] = assinatura_senha(user)
    refresh['scope'] = sessao.escopo
    refresh['exp'] = int(sessao.expira_em.timestamp())
    lifetime = access_lifetime or cfg["ACCESS_TOKEN_LIFETIME"]
    access = refresh.access_token
    access.set_exp(lifetime=lifetime)
    # lembrar_me=False -> cookie de sessão (sem max_age), expira ao fechar o navegador.
    access_max_age = int(lifetime.total_seconds()) if sessao.lembrar else None
    refresh_max_age = max(1, int((sessao.expira_em-timezone.now()).total_seconds())) if sessao.lembrar else None
    kwargs = cookie_kwargs(samesite=samesite)
    response.set_cookie(access_name, str(access), max_age=access_max_age, **kwargs)
    response.set_cookie(refresh_name, str(refresh), max_age=refresh_max_age, **kwargs)


def clear_auth_cookies(response: Response, *, access_name: str, refresh_name: str) -> None:
    response.delete_cookie(access_name, path="/")
    response.delete_cookie(refresh_name, path="/")
