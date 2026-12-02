from rest_framework.throttling import SimpleRateThrottle


class PedidoThrottle(SimpleRateThrottle):
    scope = 'pedidos'

    def get_cache_key(self, request, view):
        if getattr(view, 'action', None) != 'create':
            return None
        # Não confiar no X-Forwarded-For enviado diretamente pelo cliente.
        ident = str(request.user.pk) if request.user.is_authenticated else request.META.get('REMOTE_ADDR', '')
        return self.cache_format % {'scope': self.scope, 'ident': ident}
