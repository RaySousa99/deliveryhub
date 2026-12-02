from .base import *  # noqa: F401,F403

DEBUG = False
from django.core.exceptions import ImproperlyConfigured
if len(SECRET_KEY) < 50 or len(set(SECRET_KEY)) < 5 or SECRET_KEY.startswith('django-insecure-') or 'PREENCHER' in SECRET_KEY:
    raise ImproperlyConfigured('Configure uma DJANGO_SECRET_KEY forte e exclusiva para esta instalação.')
if env.bool('TRUSTED_HTTPS_PROXY', default=False):
    SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')

SECURE_SSL_REDIRECT = True
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_HSTS_SECONDS = 60 * 60 * 24 * 30
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True

SIMPLE_JWT["AUTH_COOKIE_SECURE"] = True  # noqa: F405

# Cache compartilhado entre os processos, sem exigir Redis nesta instalação.
# Execute createcachetable durante a instalação, antes de iniciar os serviços.
CACHES = {'default': {
    'BACKEND': 'django.core.cache.backends.db.DatabaseCache',
    'LOCATION': 'deliveryhub_cache',
    'OPTIONS': {'MAX_ENTRIES': 20000},
}}
CHANNEL_LAYERS = {'default': {'BACKEND': 'channels.layers.InMemoryChannelLayer'}}
DATABASES['default']['CONN_MAX_AGE'] = 60
FILE_UPLOAD_DIRECTORY_PERMISSIONS = 0o755
# Apenas um proxy local confiável (Caddy), com API vinculada a 127.0.0.1.
# Preserva os limites de tentativas por cliente em vez de agrupar toda a loja.
REST_FRAMEWORK['NUM_PROXIES'] = 1
