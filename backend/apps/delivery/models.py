from django.db import models

from apps.core.models import TimeStampedModel


class ConfiguracaoEntrega(TimeStampedModel):
    ativa = models.BooleanField(default=True)
    taxa_entrega = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    pedido_minimo = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    frete_gratis_acima_de = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    tempo_estimado_minutos = models.PositiveIntegerField(default=30)

    @classmethod
    def carregar(cls):
        return cls.objects.get_or_create(pk=1)[0]


class CidadeEntrega(TimeStampedModel):
    codigo_ibge = models.CharField(max_length=7, unique=True)
    nome = models.CharField(max_length=120)
    estado = models.CharField(max_length=2)
    ativa = models.BooleanField(default=True)

    class Meta:
        ordering = ['estado', 'nome']


class BloqueioEntrega(TimeStampedModel):
    nome = models.CharField(max_length=120)
    bairro = models.CharField(max_length=120, blank=True)
    cidade = models.ForeignKey(CidadeEntrega, on_delete=models.CASCADE, null=True, blank=True, related_name='bloqueios')
    cep_inicial = models.CharField(max_length=8)
    cep_final = models.CharField(max_length=8)
    ativo = models.BooleanField(default=True)

    class Meta:
        ordering = ['nome']


class AreaEntrega(TimeStampedModel):
    """Regra de entrega por bairro, faixa de CEP ou raio de distância — cada área define
    seu próprio pedido mínimo, frete grátis e tempo estimado."""

    class Tipo(models.TextChoices):
        BAIRRO = "bairro", "Bairro"
        CEP = "cep", "Faixa de CEP"
        DISTANCIA = "distancia", "Raio de distância"

    tipo = models.CharField(max_length=10, choices=Tipo.choices)
    nome = models.CharField(max_length=100)

    bairro = models.CharField(max_length=100, blank=True)
    cep_inicial = models.CharField(max_length=10, blank=True)
    cep_final = models.CharField(max_length=10, blank=True)
    raio_km = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)

    taxa_entrega = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    pedido_minimo = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    frete_gratis_acima_de = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    tempo_estimado_minutos = models.PositiveIntegerField(default=30)
    valor_por_km = models.DecimalField(
        max_digits=8, decimal_places=2, null=True, blank=True,
        help_text="Estrutura preparada para precificação por distância — ainda não aplicado no cálculo do frete."
    )

    principal = models.BooleanField(
        default=False, help_text="Área de referência da loja quando não há geocodificação real disponível."
    )
    ativo = models.BooleanField(default=True)

    class Meta:
        verbose_name = "área de entrega"
        verbose_name_plural = "áreas de entrega"
        ordering = ["nome"]

    def __str__(self):
        return self.nome
