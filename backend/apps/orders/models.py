from django.conf import settings
from django.db import models
from simple_history.models import HistoricalRecords

from apps.core.models import TimeStampedModel


class SequenciaPedido(models.Model):
    ultimo_numero = models.PositiveBigIntegerField(default=0)


class SolicitacaoPedido(models.Model):
    escopo = models.CharField(max_length=64)
    chave = models.CharField(max_length=100)
    resumo = models.CharField(max_length=64)
    pedido = models.OneToOneField('Pedido', null=True, blank=True, on_delete=models.CASCADE)
    criado_em = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['escopo', 'chave'], name='pedido_idempotente_por_sessao')]


class Pedido(TimeStampedModel):
    class Status(models.TextChoices):
        RECEBIDO = "recebido", "Recebido"
        CONFIRMADO = "confirmado", "Confirmado"
        PREPARANDO = "preparando", "Preparando"
        PRONTO = "pronto", "Pronto"
        SAIU_ENTREGA = "saiu_entrega", "Saiu para entrega"
        ENTREGUE = "entregue", "Entregue"
        CANCELADO = "cancelado", "Cancelado"

    class TipoAtendimento(models.TextChoices):
        DELIVERY = "delivery", "Delivery"
        RETIRADA = "retirada", "Retirada"
        LOCAL = "local", "Consumo no local"

    numero = models.CharField(max_length=20, unique=True)
    cliente = models.ForeignKey(
        "customers.Cliente", on_delete=models.SET_NULL, null=True, blank=True, related_name="pedidos"
    )

    # Dados de contato — preenchidos sempre (cliente cadastrado ou visitante).
    nome_contato = models.CharField(max_length=150)
    telefone_contato = models.CharField(max_length=20)

    tipo_atendimento = models.CharField(max_length=10, choices=TipoAtendimento.choices)
    endereco_entrega = models.JSONField(
        null=True, blank=True, help_text="Snapshot do endereço de entrega no momento do pedido"
    )

    forma_pagamento = models.ForeignKey(
        "payments.FormaPagamento", on_delete=models.PROTECT, related_name="pedidos"
    )
    troco_para = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)

    cupom = models.ForeignKey(
        "promotions.Cupom", on_delete=models.SET_NULL, null=True, blank=True, related_name="pedidos"
    )

    subtotal = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    desconto = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    taxa_entrega = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    status = models.CharField(max_length=20, choices=Status.choices, default=Status.RECEBIDO)
    observacao = models.TextField(blank=True)

    history = HistoricalRecords()

    class Meta:
        verbose_name = "pedido"
        verbose_name_plural = "pedidos"
        permissions = [('advance_pedido', 'Avançar status de pedido'), ('cancel_pedido', 'Cancelar pedido da loja')]
        ordering = ["-criado_em"]

    def __str__(self):
        return f"Pedido #{self.numero}"


class ItemPedido(TimeStampedModel):
    pedido = models.ForeignKey(Pedido, on_delete=models.CASCADE, related_name="itens")
    produto = models.ForeignKey("catalog.Produto", on_delete=models.PROTECT, related_name="itens_pedido")

    # Snapshot no momento da compra — o produto pode mudar de preço/nome depois.
    nome_produto = models.CharField(max_length=150)
    preco_unitario = models.DecimalField(max_digits=10, decimal_places=2)
    quantidade = models.PositiveIntegerField(default=1)
    estoque_reservado = models.PositiveIntegerField(default=0)
    observacao = models.CharField(max_length=255, blank=True)

    ingredientes_removidos = models.ManyToManyField(
        "catalog.Ingrediente", blank=True, related_name="+", help_text="Ex: sem cebola, sem tomate"
    )

    class Meta:
        verbose_name = "item do pedido"
        verbose_name_plural = "itens do pedido"

    def __str__(self):
        return f"{self.quantidade}x {self.nome_produto}"

    @property
    def subtotal(self):
        total_adicionais = sum(a.preco_adicional * a.quantidade for a in self.adicionais.all())
        return (self.preco_unitario + total_adicionais) * self.quantidade


class ItemPedidoAdicional(TimeStampedModel):
    item_pedido = models.ForeignKey(ItemPedido, on_delete=models.CASCADE, related_name="adicionais")
    item_adicional = models.ForeignKey("catalog.ItemAdicional", on_delete=models.PROTECT, related_name="+")

    nome = models.CharField(max_length=100)
    preco_adicional = models.DecimalField(max_digits=8, decimal_places=2)
    quantidade = models.PositiveIntegerField(default=1)

    class Meta:
        verbose_name = "adicional do item"
        verbose_name_plural = "adicionais do item"

    def __str__(self):
        return f"{self.quantidade}x {self.nome}"


class HistoricoStatusPedido(TimeStampedModel):
    pedido = models.ForeignKey(Pedido, on_delete=models.CASCADE, related_name="historico_status")
    status = models.CharField(max_length=20, choices=Pedido.Status.choices)
    observacao = models.CharField(max_length=255, blank=True)
    alterado_por = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )

    class Meta:
        verbose_name = "histórico de status"
        verbose_name_plural = "históricos de status"
        ordering = ["criado_em"]

    def __str__(self):
        return f"{self.pedido} — {self.get_status_display()}"
