from django.conf import settings
from django.db import models
from datetime import time
from django.core.validators import MinValueValidator, MaxValueValidator

from apps.core.models import TimeStampedModel
from .storage import backup_storage


class Backup(TimeStampedModel):
    """Livro de auditoria dos backups gerados — sem edição/exclusão pelo painel, mesmo
    espírito de apps.financeiro.MovimentoCaixa."""

    class Tipo(models.TextChoices):
        MANUAL = "manual", "Manual"
        AUTOMATICO = "automatico", "Automático"

    arquivo = models.FileField(upload_to="backups/", storage=backup_storage)
    tamanho_bytes = models.PositiveBigIntegerField(default=0)
    sha256 = models.CharField(max_length=64, blank=True)
    expirado_em = models.DateTimeField(null=True, blank=True)
    tipo = models.CharField(max_length=10, choices=Tipo.choices, default=Tipo.MANUAL)
    criado_por = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="+")

    class Meta:
        verbose_name = "backup"
        verbose_name_plural = "backups"
        ordering = ["-criado_em"]
        permissions = [('restore_backup', 'Restaurar backup de dados')]

    def __str__(self):
        return f"Backup {self.criado_em:%d/%m/%Y %H:%M}"


class ConfiguracaoBackup(TimeStampedModel):
    """Agenda e resultados do processo independente de backup."""

    class Frequencia(models.TextChoices):
        DIARIO = "diario", "Diário"
        SEMANAL = "semanal", "Semanal"

    automatico_ativo = models.BooleanField(default=False)
    automatico_frequencia = models.CharField(max_length=10, choices=Frequencia.choices, default=Frequencia.DIARIO)
    automatico_horario = models.TimeField(default=time(3, 0))
    automatico_dia_semana = models.PositiveSmallIntegerField(default=6, validators=[MaxValueValidator(6)])
    retencao_quantidade = models.PositiveSmallIntegerField(default=14, validators=[MinValueValidator(2), MaxValueValidator(90)])
    proxima_execucao = models.DateTimeField(null=True, blank=True)
    ultima_tentativa = models.DateTimeField(null=True, blank=True)
    ultimo_sucesso = models.DateTimeField(null=True, blank=True)
    ultimo_erro = models.TextField(blank=True)
    ultima_verificacao = models.DateTimeField(null=True, blank=True)

    class Meta:
        verbose_name = "configuração de backup"
        verbose_name_plural = "configuração de backup"

    def __str__(self):
        return "Configuração de Backup"

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        pass

    @classmethod
    def carregar(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj
