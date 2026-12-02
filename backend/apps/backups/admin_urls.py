from django.urls import path
from rest_framework.routers import SimpleRouter as DefaultRouter

from .admin_views import BackupAdminViewSet, ConfiguracaoBackupAdminView, RestaurarBackupView

app_name = "backups_admin"

router = DefaultRouter()
router.register("backups", BackupAdminViewSet, basename="backup-admin")

urlpatterns = [
    path("restaurar/", RestaurarBackupView.as_view(), name="restaurar"),
    path("configuracao/", ConfiguracaoBackupAdminView.as_view(), name="configuracao"),
] + router.urls
