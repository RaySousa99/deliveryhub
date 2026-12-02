from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from apps.core.health import saude

urlpatterns = [
    path('api/v1/saude/', saude, name='saude'),
    path("admin/", admin.site.urls),
    path("api/v1/", include("apps.catalog.urls")),
    path("api/v1/", include("apps.promotions.urls")),
    path("api/v1/", include("apps.store.urls")),
    path("api/v1/", include("apps.payments.urls")),
    path("api/v1/", include("apps.delivery.urls")),
    path("api/v1/", include("apps.customers.urls")),
    path("api/v1/", include("apps.orders.urls")),
    path("api/v1/accounts/", include("apps.accounts.urls")),
    path("api/v1/admin/dashboard/", include("apps.dashboard.urls")),
    path("api/v1/admin/catalog/", include("apps.catalog.admin_urls")),
    path("api/v1/admin/store/", include("apps.store.admin_urls")),
    path("api/v1/admin/delivery/", include("apps.delivery.admin_urls")),
    path("api/v1/admin/payments/", include("apps.payments.admin_urls")),
    path("api/v1/admin/promotions/", include("apps.promotions.admin_urls")),
    path("api/v1/admin/customers/", include("apps.customers.admin_urls")),
    path("api/v1/admin/financeiro/", include("apps.financeiro.admin_urls")),
    path("api/v1/admin/relatorios/", include("apps.relatorios.urls")),
    path("api/v1/admin/backups/", include("apps.backups.admin_urls")),
    path("api/v1/admin/importacao-exportacao/", include("apps.importacao_exportacao.admin_urls")),
    path("api/v1/admin/", include("apps.notifications.urls")),
    path("api/v1/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/v1/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="docs"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
