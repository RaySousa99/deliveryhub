from django.conf import settings
from django.db import models

from apps.core.models import SoftDeleteModel, TimeStampedModel


class EtiquetaCliente(TimeStampedModel):
    """Etiqueta livre criada pelo admin pra segmentar clientes (VIP, Ouro, Bloqueado...).
    Sem precedente de model de tag no projeto — criada do zero pro CRM de clientes."""

    nome = models.CharField(max_length=50, unique=True)
    cor = models.CharField(max_length=7, blank=True, help_text="Cor em hexadecimal, ex: #F97316")

    class Meta:
        verbose_name = "etiqueta de cliente"
        verbose_name_plural = "etiquetas de cliente"
        ordering = ["nome"]

    def __str__(self):
        return self.nome


class Cliente(TimeStampedModel, SoftDeleteModel):
    """Cliente cadastrado (com login). Cliente visitante não gera registro aqui — seus
    dados ficam apenas no snapshot do próprio pedido (ver apps.orders.Pedido)."""

    class Tema(models.TextChoices):
        LIGHT = "light", "Claro"
        DARK = "dark", "Escuro"

    usuario = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="cliente")
    nome = models.CharField(max_length=150)
    telefone = models.CharField(max_length=20)
    data_nascimento = models.DateField(null=True, blank=True)
    foto_perfil = models.ImageField(upload_to="clientes/", blank=True, null=True)
    tema_preferido = models.CharField(max_length=5, choices=Tema.choices, blank=True)
    boas_vindas_exibido = models.BooleanField(default=False)
    ultimo_acesso = models.DateTimeField(null=True, blank=True)

    bloqueado = models.BooleanField(default=False)
    observacoes_internas = models.TextField(blank=True, help_text="Visível apenas para administradores.")
    etiquetas = models.ManyToManyField(EtiquetaCliente, blank=True, related_name="clientes")

    class Meta:
        verbose_name = "cliente"
        verbose_name_plural = "clientes"

    def __str__(self):
        return self.nome


class Endereco(TimeStampedModel):
    cliente = models.ForeignKey(Cliente, on_delete=models.CASCADE, related_name="enderecos")
    apelido = models.CharField(max_length=50, blank=True, help_text="Ex: Casa, Trabalho")
    cep = models.CharField(max_length=10, blank=True)
    logradouro = models.CharField(max_length=200)
    numero = models.CharField(max_length=20)
    complemento = models.CharField(max_length=100, blank=True)
    bairro = models.CharField(max_length=100)
    cidade = models.CharField(max_length=100)
    estado = models.CharField(max_length=2)
    referencia = models.CharField(max_length=200, blank=True)
    padrao = models.BooleanField(default=False)

    class Meta:
        verbose_name = "endereço"
        verbose_name_plural = "endereços"
        ordering = ["-padrao", "-criado_em"]

    def __str__(self):
        return f"{self.logradouro}, {self.numero} — {self.bairro}"


class Favorito(TimeStampedModel):
    cliente = models.ForeignKey(Cliente, on_delete=models.CASCADE, related_name="favoritos")
    produto = models.ForeignKey("catalog.Produto", on_delete=models.CASCADE, related_name="favoritado_por")

    class Meta:
        verbose_name = "favorito"
        verbose_name_plural = "favoritos"
        unique_together = ("cliente", "produto")

    def __str__(self):
        return f"{self.cliente} ♥ {self.produto}"
