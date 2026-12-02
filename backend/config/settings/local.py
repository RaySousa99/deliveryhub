"""Desenvolvimento no Windows, sem Docker ou Redis."""
from pathlib import Path

import environ

environ.Env.read_env(Path(__file__).resolve().parents[3] / ".env.local", overwrite=True)

from .dev import *  # noqa: E402,F401,F403

CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
        "LOCATION": "deliveryhub-local",
    }
}
CHANNEL_LAYERS = {
    "default": {"BACKEND": "channels.layers.InMemoryChannelLayer"}
}
