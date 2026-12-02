from django.conf import settings
from django.db import models

from apps.core.models import SoftDeleteModel, TimeStampedModel
from apps.core.storage import document_storage


class Despesa(TimeStampedModel, SoftDeleteModel):
    class Categoria(models.TextChoices):
        FORNECEDOR = "fornecedor", "Fornecedor"
        SALARIO = "salario", "Salário"
        ALUGUEL = "aluguel", "Aluguel"
        ENERGIA = "energia", "Energia"
        AGUA = "agua", "Água"
        INTERNET = "internet", "Internet"
        MARKETING = "marketing", "Marketing"
        COMBUSTIVEL = "combustivel", "Combustível"
        IMPOSTOS = "impostos", "Impostos"
        OUTROS = "outros", "Outros"

    nome = models.CharField(max_length=150)
    categoria = models.CharField(max_length=20, choices=Categoria.choices)
    descricao = models.TextField(blank=True)
    valor = models.DecimalField(max_digits=10, decimal_places=2)
    data = models.DateField()
    forma_pagamento = models.ForeignKey(
        "payments.FormaPagamento", on_delete=models.PROTECT, related_name="despesas"
    )
    anexo = models.FileField(upload_to="despesas/", storage=document_storage, blank=True, null=True)
    registrado_por = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )

    class Meta:
        verbose_name = "despesa"
        verbose_name_plural = "despesas"
        ordering = ["-data"]

    def __str__(self):
        return f"{self.nome} — {self.data}"


class MovimentoCaixa(TimeStampedModel):
    """Sangria (retirada) e Suprimento (entrada) são o mesmo conceito de lançamento
    pontual de dinheiro no caixa, com sinal oposto — por isso um model só, diferenciado
    por `tipo`. É um livro-caixa: sem edição/exclusão, só criação e listagem."""

    class Tipo(models.TextChoices):
        SANGRIA = "sangria", "Sangria"
        SUPRIMENTO = "suprimento", "Suprimento"

    tipo = models.CharField(max_length=10, choices=Tipo.choices)
    valor = models.DecimalField(max_digits=10, decimal_places=2)
    motivo = models.CharField(max_length=255)
    funcionario = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )

    class Meta:
        verbose_name = "movimento de caixa"
        verbose_name_plural = "movimentos de caixa"
        ordering = ["-criado_em"]

    def __str__(self):
        return f"{self.get_tipo_display()} — {self.valor}"


class FechamentoCaixa(TimeStampedModel):
    """Um fechamento por dia. entradas/saidas são calculadas e gravadas como snapshot no
    momento do fechamento (não recalculadas depois), pra o registro não mudar
    retroativamente se um pedido daquele dia for cancelado mais tarde. Imutável após
    criado — sem edição/exclusão, mesmo espírito de MovimentoCaixa."""

    data = models.DateField(unique=True)
    saldo_inicial = models.DecimalField(max_digits=10, decimal_places=2)
    entradas = models.DecimalField(max_digits=10, decimal_places=2)
    saidas = models.DecimalField(max_digits=10, decimal_places=2)
    saldo_final_informado = models.DecimalField(max_digits=10, decimal_places=2)
    funcionario_responsavel = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )

    class Meta:
        verbose_name = "fechamento de caixa"
        verbose_name_plural = "fechamentos de caixa"
        ordering = ["-data"]

    def __str__(self):
        return f"Fechamento {self.data}"

    @property
    def saldo_final_calculado(self):
        return self.saldo_inicial + self.entradas - self.saidas

    @property
    def diferenca(self):
        return self.saldo_final_informado - self.saldo_final_calculado
