from django.conf import settings
from django.utils.module_loading import import_string

from .base import PixCharge, PixProvider

__all__ = ["PixCharge", "PixProvider", "get_pix_provider"]


def get_pix_provider() -> PixProvider:
    provider_class = import_string(settings.PIX_PROVIDER)
    return provider_class()
