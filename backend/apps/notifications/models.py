from django.conf import settings
from django.db import models

from apps.core.models import TimeStampedModel


class DispositivoPush(TimeStampedModel):
    """Assinatura de push notification (Web Push/VAPID) de um navegador/dispositivo.
    Estrutura preparada; o disparo efetivo de notificações é implementado na etapa
    de integração."""

    usuario = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, null=True, blank=True, related_name="dispositivos_push"
    )
    endpoint = models.URLField(max_length=500, unique=True)
    chave_p256dh = models.CharField(max_length=255)
    chave_auth = models.CharField(max_length=255)
    ativo = models.BooleanField(default=True)

    class Meta:
        verbose_name = "dispositivo push"
        verbose_name_plural = "dispositivos push"

    def __str__(self):
        return f"{self.usuario or 'anônimo'} — {self.endpoint[:40]}"


class NotificacaoEnviada(TimeStampedModel):
    dispositivo = models.ForeignKey(DispositivoPush, on_delete=models.CASCADE, related_name="notificacoes")
    titulo = models.CharField(max_length=150)
    corpo = models.TextField()
    enviado_com_sucesso = models.BooleanField(default=False)
    pedido = models.ForeignKey(
        "orders.Pedido", on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )

    class Meta:
        verbose_name = "notificação enviada"
        verbose_name_plural = "notificações enviadas"
        ordering = ["-criado_em"]

    def __str__(self):
        return self.titulo


class NotificacaoAdmin(TimeStampedModel):
    """Feed de eventos para o painel administrativo (novo pedido, cancelamento, novo
    cliente...) — diferente de NotificacaoEnviada, que representa um push já disparado
    para um dispositivo específico. Gerada nos próprios services que já processam esses
    eventos, sem duplicar a lógica de negócio."""

    class Tipo(models.TextChoices):
        NOVO_PEDIDO = "novo_pedido", "Novo pedido"
        PEDIDO_CANCELADO = "pedido_cancelado", "Pedido cancelado"
        NOVO_CLIENTE = "novo_cliente", "Novo cliente"

    tipo = models.CharField(max_length=30, choices=Tipo.choices)
    titulo = models.CharField(max_length=150)
    corpo = models.CharField(max_length=255, blank=True)
    pedido = models.ForeignKey(
        "orders.Pedido", on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )
    lida = models.BooleanField(default=False)

    class Meta:
        verbose_name = "notificação administrativa"
        verbose_name_plural = "notificações administrativas"
        ordering = ["-criado_em"]

    def __str__(self):
        return self.titulo
