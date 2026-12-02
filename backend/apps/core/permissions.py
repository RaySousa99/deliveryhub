from rest_framework.permissions import SAFE_METHODS, BasePermission


class ReadOnlyOrAdmin(BasePermission):
    """Leitura (GET/HEAD/OPTIONS) liberada a qualquer cliente; escrita exige staff.

    Usada pelos viewsets de dados públicos do storefront (catálogo, promoções,
    configuração da loja, formas de pagamento) — o CRUD administrativo virá
    na etapa do painel admin.
    """

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_staff)
