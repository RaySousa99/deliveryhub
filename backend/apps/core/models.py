from django.db import models
from django.utils import timezone


class TimeStampedModel(models.Model):
    """Base abstrata com campos de auditoria de criação/atualização."""

    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class SoftDeleteQuerySet(models.QuerySet):
    def ativos(self):
        return self.filter(excluido_em__isnull=True)


class SoftDeleteModel(models.Model):
    """Base abstrata para exclusão lógica, quando o registro não pode ser removido de fato."""

    excluido_em = models.DateTimeField(null=True, blank=True)

    objects = SoftDeleteQuerySet.as_manager()

    class Meta:
        abstract = True

    def excluir(self):
        self.excluido_em = timezone.now()
        self.save(update_fields=["excluido_em"])
