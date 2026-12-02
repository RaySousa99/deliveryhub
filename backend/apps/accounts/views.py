from django.conf import settings
from django.middleware.csrf import get_token
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from .cookies import clear_auth_cookies, cookie_kwargs, set_auth_cookies
from .models import User
from .serializers import (
    EsqueciSenhaSerializer,
    LoginSerializer,
    MeSerializer,
    RedefinirSenhaSerializer,
    RegistroSerializer,
)
from .services import (
    EmailJaCadastradoError,
    autenticar_por_identificador,
    redefinir_senha,
    registrar_cliente,
    solicitar_redefinicao_senha,
)


def _marcar_acesso(user) -> None:
    cliente = getattr(user, "cliente", None)
    if cliente is not None:
        cliente.ultimo_acesso = timezone.now()
        cliente.save(update_fields=["ultimo_acesso"])


def _set_auth_cookies(response: Response, user, lembrar_me: bool = True) -> None:
    cfg = settings.SIMPLE_JWT
    set_auth_cookies(
        response,
        user,
        access_name=cfg["AUTH_COOKIE"],
        refresh_name=cfg["AUTH_COOKIE_REFRESH"],
        samesite=cfg["AUTH_COOKIE_SAMESITE"],
        lembrar_me=lembrar_me,
    )


def _clear_auth_cookies(response: Response) -> None:
    cfg = settings.SIMPLE_JWT
    clear_auth_cookies(response, access_name=cfg["AUTH_COOKIE"], refresh_name=cfg["AUTH_COOKIE_REFRESH"])


class LoginView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = autenticar_por_identificador(
            identificador=serializer.validated_data["identificador"], senha=serializer.validated_data["senha"]
        )
        if user is None or not user.is_active:
            return Response({"detail": "E-mail/WhatsApp ou senha inválidos."}, status=status.HTTP_401_UNAUTHORIZED)

        _marcar_acesso(user)
        response = Response(MeSerializer(user).data)
        _set_auth_cookies(response, user, lembrar_me=serializer.validated_data["lembrar_me"])
        return response


class CsrfTokenView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        response = Response({'csrfToken': get_token(request)})
        from django.core import signing
        import secrets
        try:
            signing.loads(request.COOKIES.get('dh_checkout', ''), salt='checkout', max_age=7*86400)
        except signing.BadSignature:
            response.set_cookie('dh_checkout', signing.dumps(secrets.token_urlsafe(32), salt='checkout'), httponly=True,
                                secure=settings.SIMPLE_JWT.get('AUTH_COOKIE_SECURE', False), samesite='Lax', max_age=7*86400)
        response['Cache-Control'] = 'no-store'
        return response


class RegistroView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        serializer = RegistroSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            user = registrar_cliente(**serializer.validated_data)
        except EmailJaCadastradoError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        _marcar_acesso(user)
        response = Response(MeSerializer(user).data, status=status.HTTP_201_CREATED)
        _set_auth_cookies(response, user)
        return response


class LogoutView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        from .sessions import revogar_sessao
        revogar_sessao(request, 'cliente')
        refresh_token = request.COOKIES.get(settings.SIMPLE_JWT["AUTH_COOKIE_REFRESH"])
        if refresh_token:
            try:
                RefreshToken(refresh_token).blacklist()
            except TokenError:
                pass

        response = Response(status=status.HTTP_204_NO_CONTENT)
        _clear_auth_cookies(response)
        return response


class RefreshView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        refresh_token = request.COOKIES.get(settings.SIMPLE_JWT["AUTH_COOKIE_REFRESH"])
        if not refresh_token:
            return Response({"detail": "Sessão não encontrada."}, status=status.HTTP_401_UNAUTHORIZED)

        from .sessions import validar_sessao
        from rest_framework_simplejwt.exceptions import InvalidToken
        try:
            refresh = RefreshToken(refresh_token)
            sessao = validar_sessao(refresh, 'cliente')
        except (TokenError, InvalidToken):
            return Response({'detail': 'Sessão encerrada. Entre novamente.'}, status=401)
        refresh.blacklist()
        response = Response(status=204)
        cfg = settings.SIMPLE_JWT
        set_auth_cookies(response, sessao.usuario,
            access_name=cfg['AUTH_COOKIE_ADMIN' if False else 'AUTH_COOKIE'],
            refresh_name=cfg['AUTH_COOKIE_ADMIN_REFRESH' if False else 'AUTH_COOKIE_REFRESH'],
            samesite=cfg['AUTH_COOKIE_ADMIN_SAMESITE' if False else 'AUTH_COOKIE_SAMESITE'],
            access_lifetime=None, sessao=sessao)

        return response


class EsqueciSenhaView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        serializer = EsqueciSenhaSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        solicitar_redefinicao_senha(serializer.validated_data["identificador"])
        return Response({"detail": "Se o e-mail informado existir em nossa base, você receberá um link de redefinição em instantes."})


class RedefinirSenhaView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        serializer = RedefinirSenhaSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        from django.core.exceptions import ValidationError
        try:
            sucesso = redefinir_senha(**serializer.validated_data)
        except ValidationError as exc:
            return Response({'nova_senha': exc.messages}, status=400)
        if not sucesso:
            return Response({"detail": "Link inválido ou expirado.", 'code':'link_invalido'}, status=status.HTTP_400_BAD_REQUEST)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(MeSerializer(request.user).data)
