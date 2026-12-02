from django.db import models

from apps.core.models import TimeStampedModel


class FormaPagamento(TimeStampedModel):
    class Tipo(models.TextChoices):
        DINHEIRO = "dinheiro", "Dinheiro"
        PIX = "pix", "PIX"
        CREDITO = "credito", "Cartão de Crédito"
        DEBITO = "debito", "Cartão de Débito"
        VALE_ALIMENTACAO = "vale_alimentacao", "Vale Alimentação"
        VALE_REFEICAO = "vale_refeicao", "Vale Refeição"
        ONLINE = "online", "Pagamento Online"

    tipo = models.CharField(max_length=20, choices=Tipo.choices, unique=True)
    nome_exibicao = models.CharField(max_length=100)
    ativo = models.BooleanField(default=True)
    instrucoes = models.CharField(
        max_length=255, blank=True, help_text="Ex: 'Levar maquininha' para cartão"
    )

    # Dados da própria loja como recebedora — só usados quando tipo=pix, pra gerar o QR
    # Code estático (payload EMV BR Code) exibido no checkout, ver apps/payments/pix_qrcode.py.
    pix_nome_beneficiario = models.CharField(max_length=100, blank=True)
    pix_cpf_cnpj = models.CharField(max_length=18, blank=True)
    pix_banco = models.CharField(max_length=100, blank=True)
    pix_chave = models.CharField(max_length=140, blank=True)

    class Meta:
        verbose_name = "forma de pagamento"
        verbose_name_plural = "formas de pagamento"

    def __str__(self):
        return self.nome_exibicao


class TransacaoPix(TimeStampedModel):
    class Status(models.TextChoices):
        PENDENTE = "pendente", "Pendente"
        PAGO = "pago", "Pago"
        EXPIRADO = "expirado", "Expirado"
        CANCELADO = "cancelado", "Cancelado"

    pedido = models.OneToOneField("orders.Pedido", on_delete=models.CASCADE, related_name="transacao_pix")
    identificador = models.CharField(max_length=100, unique=True)
    valor = models.DecimalField(max_digits=10, decimal_places=2)
    qr_code_base64 = models.TextField(blank=True)
    copia_e_cola = models.TextField(blank=True)
    chave_pix = models.CharField(max_length=77, blank=True)
    nome_beneficiario = models.CharField(max_length=100, blank=True)
    banco = models.CharField(max_length=100, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDENTE)
    expira_em = models.DateTimeField(null=True, blank=True)
    pago_em = models.DateTimeField(null=True, blank=True)

    class Meta:
        verbose_name = "transação PIX"
        verbose_name_plural = "transações PIX"

    def __str__(self):
        return f"PIX {self.identificador} — {self.pedido}"
