from rest_framework.permissions import BasePermission


class IsAdminStaff(BasePermission):
    """Restringe acesso ao painel administrativo a usuários staff com Funcionario
    ativo (quando o vínculo existir)."""

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated and user.is_staff):
            return False
        funcionario = getattr(user, "funcionario", None)
        if funcionario is not None and not funcionario.ativo:
            return False
        if user.is_superuser:
            return True
        from .access import permissao_rota, permissoes_usuario
        exigida = getattr(view, 'permission_required', None) or permissao_rota(request, view)
        return exigida is None or exigida in permissoes_usuario(user)
