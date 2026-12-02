from django.urls import path

from .views import MarcarNotificacoesLidasView, NotificacoesAdminView

app_name = "notifications"

urlpatterns = [
    path("notificacoes/", NotificacoesAdminView.as_view(), name="notificacoes"),
    path("notificacoes/marcar-lidas/", MarcarNotificacoesLidasView.as_view(), name="notificacoes-marcar-lidas"),
]
