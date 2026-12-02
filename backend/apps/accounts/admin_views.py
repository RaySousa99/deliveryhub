from datetime import timedelta

from django.conf import settings
from django.utils import timezone
from rest_framework import status
from rest_framework.generics import ListAPIView
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from .authentication import AdminCookieJWTAuthentication
from .cookies import clear_auth_cookies, cookie_kwargs, set_auth_cookies
from .models import ConfiguracaoSeguranca, HistoricoLoginAdmin, User
from .permissions import IsAdminStaff
from .serializers import (
    AlterarSenhaAdminSerializer,
    AtualizarPerfilAdminSerializer,
    ConfiguracaoSegurancaSerializer,
    EsqueciSenhaAdminSerializer,
    HistoricoLoginAdminSerializer,
    LoginAdminSerializer,
    MeAdminSerializer,
    MeuDoisFatoresSerializer,
    PrimeiroAcessoSerializer,
)
from .services import (
    AdministradorJaExisteError,
    EmailJaCadastradoError,
    autenticar_por_identificador,
    criar_primeiro_administrador,
    existe_administrador,
    solicitar_redefinicao_senha,
)


def _marcar_acesso_admin(user) -> None:
    funcionario = getattr(user, "funcionario", None)
    if funcionario is not None:
        funcionario.ultimo_acesso = timezone.now()
        funcionario.save(update_fields=["ultimo_acesso"])


def _registrar_historico(user, request) -> None:
    HistoricoLoginAdmin.objects.create(
        usuario=user,
        ip=request.META.get("REMOTE_ADDR"),
        user_agent=request.META.get("HTTP_USER_AGENT", "")[:255],
    )


def _tempo_sessao_lifetime() -> timedelta:
    return timedelta(minutes=ConfiguracaoSeguranca.carregar().tempo_sessao_minutos)


def _set_admin_cookies(response: Response, user, lembrar_me: bool = True) -> None:
    cfg = settings.SIMPLE_JWT
    set_auth_cookies(
        response,
        user,
        access_name=cfg["AUTH_COOKIE_ADMIN"],
        refresh_name=cfg["AUTH_COOKIE_ADMIN_REFRESH"],
        samesite=cfg["AUTH_COOKIE_ADMIN_SAMESITE"],
        lembrar_me=lembrar_me,
        access_lifetime=_tempo_sessao_lifetime(),
    )


class AdminStatusView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        config_seguranca = ConfiguracaoSeguranca.carregar()
        return Response(
            {
                "existe_administrador": existe_administrador(),
                "lembrar_login_padrao": config_seguranca.lembrar_login_padrao,
            }
        )


class PrimeiroAcessoView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        serializer = PrimeiroAcessoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            user = criar_primeiro_administrador(**serializer.validated_data)
        except AdministradorJaExisteError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_409_CONFLICT)
        except EmailJaCadastradoError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        _marcar_acesso_admin(user)
        _registrar_historico(user, request)
        response = Response(MeAdminSerializer(user).data, status=status.HTTP_201_CREATED)
        _set_admin_cookies(response, user)
        return response


class LoginAdminView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        serializer = LoginAdminSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = autenticar_por_identificador(
            identificador=serializer.validated_data["email"], senha=serializer.validated_data["senha"]
        )
        funcionario = getattr(user, "funcionario", None) if user else None
        acesso_valido = (
            user is not None
            and user.is_active
            and user.is_staff
            and (funcionario is None or funcionario.ativo)
        )
        if not acesso_valido:
            # Mensagem genérica única — nunca revela se o problema foi usuário inexistente,
            # senha incorreta, conta desativada ou conta sem permissão de staff.
            return Response({"detail": "E-mail ou senha inválidos."}, status=status.HTTP_401_UNAUTHORIZED)

        from .mfa import verificar
        if funcionario and funcionario.dois_fatores_ativo:
            if not verificar(user, serializer.validated_data.get('codigo', '')):
                return Response({'detail': 'Informe um código válido do autenticador ou de recuperação.', 'mfa_required': True}, status=400)

        _marcar_acesso_admin(user)
        _registrar_historico(user, request)
        response = Response(MeAdminSerializer(user).data)
        _set_admin_cookies(response, user, lembrar_me=serializer.validated_data["lembrar_me"])
        return response


class LogoutAdminView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        from .sessions import revogar_sessao
        revogar_sessao(request, 'admin')
        cfg = settings.SIMPLE_JWT
        refresh_token = request.COOKIES.get(cfg["AUTH_COOKIE_ADMIN_REFRESH"])
        if refresh_token:
            try:
                RefreshToken(refresh_token).blacklist()
            except TokenError:
                pass

        response = Response(status=status.HTTP_204_NO_CONTENT)
        clear_auth_cookies(response, access_name=cfg["AUTH_COOKIE_ADMIN"], refresh_name=cfg["AUTH_COOKIE_ADMIN_REFRESH"])
        return response


class RefreshAdminView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        cfg = settings.SIMPLE_JWT
        refresh_token = request.COOKIES.get(cfg["AUTH_COOKIE_ADMIN_REFRESH"])
        if not refresh_token:
            return Response({"detail": "Sessão não encontrada."}, status=status.HTTP_401_UNAUTHORIZED)

        from .sessions import validar_sessao
        from rest_framework_simplejwt.exceptions import InvalidToken
        try:
            refresh = RefreshToken(refresh_token)
            sessao = validar_sessao(refresh, 'admin')
        except (TokenError, InvalidToken):
            return Response({'detail': 'Sessão encerrada. Entre novamente.'}, status=401)
        refresh.blacklist()
        response = Response(status=204)
        cfg = settings.SIMPLE_JWT
        set_auth_cookies(response, sessao.usuario,
            access_name=cfg['AUTH_COOKIE_ADMIN' if True else 'AUTH_COOKIE'],
            refresh_name=cfg['AUTH_COOKIE_ADMIN_REFRESH' if True else 'AUTH_COOKIE_REFRESH'],
            samesite=cfg['AUTH_COOKIE_ADMIN_SAMESITE' if True else 'AUTH_COOKIE_SAMESITE'],
            access_lifetime=_tempo_sessao_lifetime(), sessao=sessao)

        return response


class EsqueciSenhaAdminView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        serializer = EsqueciSenhaAdminSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        solicitar_redefinicao_senha(serializer.validated_data["email"], apenas_staff=True)
        return Response(
            {"detail": "Se o e-mail informado pertencer a um administrador, você receberá um link de redefinição em instantes."}
        )


class MeAdminView(APIView):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        return Response(MeAdminSerializer(request.user).data)

    def patch(self, request):
        serializer = AtualizarPerfilAdminSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(MeAdminSerializer(request.user).data)


class AlterarSenhaAdminView(APIView):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]

    def post(self, request):
        serializer = AlterarSenhaAdminSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data["nova_senha"])
        request.user.save(update_fields=["password"])
        return Response({"detail": "Senha alterada com sucesso."})


class ConfiguracaoSegurancaAdminView(APIView):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]

    def get(self, request):
        return Response(ConfiguracaoSegurancaSerializer(ConfiguracaoSeguranca.carregar()).data)

    def patch(self, request):
        config = ConfiguracaoSeguranca.carregar()
        serializer = ConfiguracaoSegurancaSerializer(config, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class HistoricoLoginAdminPagination(PageNumberPagination):
    page_size = 20


class HistoricoLoginAdminView(ListAPIView):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]
    serializer_class = HistoricoLoginAdminSerializer
    pagination_class = HistoricoLoginAdminPagination
    queryset = HistoricoLoginAdmin.objects.select_related("usuario").order_by("-criado_em")


class MeuDoisFatoresView(APIView):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'mfa'

    def post(self, request):
        from .mfa import preparar
        from .serializers import ConfirmarMfaSerializer
        import qrcode, io, base64
        entrada = ConfirmarMfaSerializer(data=request.data, context={'request': request})
        entrada.is_valid(raise_exception=True)
        uri = preparar(request.user)
        buffer = io.BytesIO()
        qrcode.make(uri).save(buffer, format='PNG')
        return Response({'uri': uri, 'qr_code': 'data:image/png;base64,' + base64.b64encode(buffer.getvalue()).decode()})

    def patch(self, request):
        from .mfa import ativar, desativar
        from .serializers import ConfirmarMfaSerializer
        entrada = ConfirmarMfaSerializer(data=request.data, context={'request': request})
        entrada.is_valid(raise_exception=True)
        ativo = entrada.validated_data['dois_fatores_ativo']
        if ativo:
            codigos = ativar(request.user, entrada.validated_data['codigo'])
        else:
            desativar(request.user, entrada.validated_data['codigo'])
            codigos = []
        response = Response({'dois_fatores_ativo': ativo, 'codigos_recuperacao': codigos})
        _set_admin_cookies(response, request.user)
        return response
