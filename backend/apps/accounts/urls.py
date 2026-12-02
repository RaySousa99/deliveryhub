from django.urls import path
from .email_views import ConfiguracaoEmailView, TestarConfiguracaoEmailView

from .admin_views import (
    AdminStatusView,
    AlterarSenhaAdminView,
    ConfiguracaoSegurancaAdminView,
    EsqueciSenhaAdminView,
    HistoricoLoginAdminView,
    LoginAdminView,
    LogoutAdminView,
    MeAdminView,
    MeuDoisFatoresView,
    PrimeiroAcessoView,
    RefreshAdminView,
)
from .views import (
    CsrfTokenView,
    EsqueciSenhaView,
    LoginView,
    LogoutView,
    MeView,
    RedefinirSenhaView,
    RefreshView,
    RegistroView,
)

app_name = "accounts"

urlpatterns = [
    path('admin/configuracoes/email/', ConfiguracaoEmailView.as_view(), name='admin-configuracao-email'),
    path('admin/configuracoes/email/testar/', TestarConfiguracaoEmailView.as_view(), name='admin-configuracao-email-testar'),
    path("csrf/", CsrfTokenView.as_view(), name="csrf"),
    path("auth/login/", LoginView.as_view(), name="login"),
    path("auth/registro/", RegistroView.as_view(), name="registro"),
    path("auth/logout/", LogoutView.as_view(), name="logout"),
    path("auth/refresh/", RefreshView.as_view(), name="refresh"),
    path("auth/me/", MeView.as_view(), name="me"),
    path("auth/esqueci-senha/", EsqueciSenhaView.as_view(), name="esqueci-senha"),
    path("auth/redefinir-senha/", RedefinirSenhaView.as_view(), name="redefinir-senha"),
    path("admin/status/", AdminStatusView.as_view(), name="admin-status"),
    path("admin/primeiro-acesso/", PrimeiroAcessoView.as_view(), name="admin-primeiro-acesso"),
    path("admin/auth/login/", LoginAdminView.as_view(), name="admin-login"),
    path("admin/auth/logout/", LogoutAdminView.as_view(), name="admin-logout"),
    path("admin/auth/refresh/", RefreshAdminView.as_view(), name="admin-refresh"),
    path("admin/auth/me/", MeAdminView.as_view(), name="admin-me"),
    path("admin/auth/esqueci-senha/", EsqueciSenhaAdminView.as_view(), name="admin-esqueci-senha"),
    path("admin/auth/alterar-senha/", AlterarSenhaAdminView.as_view(), name="admin-alterar-senha"),
    path("admin/configuracoes/seguranca/", ConfiguracaoSegurancaAdminView.as_view(), name="admin-configuracao-seguranca"),
    path("admin/configuracoes/historico-login/", HistoricoLoginAdminView.as_view(), name="admin-historico-login"),
    path("admin/configuracoes/dois-fatores/", MeuDoisFatoresView.as_view(), name="admin-dois-fatores"),
]
