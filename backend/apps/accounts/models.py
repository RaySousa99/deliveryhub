from django.contrib.auth.models import AbstractUser, Permission
from django.db import models
from simple_history.models import HistoricalRecords
import uuid
from django.core.validators import MinValueValidator, MaxValueValidator

from apps.core.models import TimeStampedModel


class User(AbstractUser):
    """Usuário customizado, base tanto para funcionários (staff) quanto para clientes cadastrados."""

    telefone = models.CharField(max_length=20, blank=True)

    history = HistoricalRecords()

    class Meta:
        db_table = "accounts_user"
        permissions = [('access_dashboard', 'Acessar indicadores do painel'), ('access_reports', 'Acessar relatórios'),
                       ('manage_security', 'Gerenciar segurança e logins'), ('access_system', 'Ver informações do sistema'),
                       ('import_data', 'Importar dados'), ('export_data', 'Exportar dados')]

    def __str__(self):
        return self.get_full_name() or self.username


class ConfiguracaoEmail(models.Model):
    """Credencial de envio cifrada; sem histórico e excluída dos backups comuns."""

    id = models.PositiveSmallIntegerField(primary_key=True, default=1, editable=False)
    remetente = models.EmailField(blank=True)
    senha_cifrada = models.TextField(blank=True)
    habilitado = models.BooleanField(default=False)
    validado_em = models.DateTimeField(null=True, blank=True)
    atualizado_em = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)


class SessaoUsuario(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    usuario = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sessoes')
    escopo = models.CharField(max_length=10)
    lembrar = models.BooleanField(default=True)
    expira_em = models.DateTimeField(db_index=True)
    revogada_em = models.DateTimeField(null=True, blank=True)
    criado_em = models.DateTimeField(auto_now_add=True)


class Cargo(TimeStampedModel):
    """Agrupa permissões do Django em papéis amigáveis (ex: Atendente, Gerente, Cozinha)."""

    nome = models.CharField(max_length=100, unique=True)
    descricao = models.TextField(blank=True)
    permissoes = models.ManyToManyField(Permission, blank=True, related_name="cargos")

    class Meta:
        verbose_name = "cargo"
        verbose_name_plural = "cargos"

    def __str__(self):
        return self.nome


class Funcionario(TimeStampedModel):
    usuario = models.OneToOneField(User, on_delete=models.CASCADE, related_name="funcionario")
    cargo = models.ForeignKey(Cargo, on_delete=models.SET_NULL, null=True, blank=True, related_name="funcionarios")
    ativo = models.BooleanField(default=True)
    foto_perfil = models.ImageField(upload_to="funcionarios/", blank=True, null=True)
    data_admissao = models.DateField(null=True, blank=True)
    ultimo_acesso = models.DateTimeField(null=True, blank=True)
    dois_fatores_ativo = models.BooleanField(
        default=False, help_text="Estrutura preparada para autenticação em dois fatores — ainda não implementada."
    )
    totp_segredo = models.CharField(max_length=256, blank=True)
    totp_pendente = models.CharField(max_length=256, blank=True)
    totp_pendente_em = models.DateTimeField(null=True, blank=True)
    totp_ultimo_passo = models.BigIntegerField(default=-1)
    codigos_recuperacao = models.JSONField(default=list, blank=True)

    class Meta:
        verbose_name = "funcionário"
        verbose_name_plural = "funcionários"

    def __str__(self):
        return str(self.usuario)


class ConfiguracaoSeguranca(TimeStampedModel):
    """Configuração única (singleton) de segurança do painel administrativo — mesmo
    padrão pk=1/carregar() de apps.store.ConfiguracaoLoja."""

    tempo_sessao_minutos = models.PositiveIntegerField(
        default=30, validators=[MinValueValidator(5), MaxValueValidator(1440)], help_text="Tempo de vida do access token do painel administrativo, em minutos."
    )
    lembrar_login_padrao = models.BooleanField(
        default=True, help_text="Valor inicial do checkbox 'Lembrar login' na tela de login do painel."
    )

    class Meta:
        verbose_name = "configuração de segurança"
        verbose_name_plural = "configuração de segurança"

    def __str__(self):
        return "Configuração de Segurança"

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        pass

    @classmethod
    def carregar(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj


class HistoricoLoginAdmin(TimeStampedModel):
    """Auditoria simples de login no painel administrativo — estrutura pronta para uma
    futura tela de histórico de acessos; nenhuma UI é construída nesta etapa."""

    usuario = models.ForeignKey(User, on_delete=models.CASCADE, related_name="historico_login_admin")
    ip = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.CharField(max_length=255, blank=True)

    class Meta:
        verbose_name = "histórico de login administrativo"
        verbose_name_plural = "históricos de login administrativos"
        ordering = ["-criado_em"]

    def __str__(self):
        return f"{self.usuario} — {self.criado_em:%d/%m/%Y %H:%M}"
