from django.contrib.admin.apps import AdminConfig


class DeliveryHubAdminConfig(AdminConfig):
    default_site = 'apps.accounts.admin_site.DeliveryHubAdminSite'
