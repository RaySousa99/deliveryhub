from django.db import models
from simple_history.models import HistoricalRecords

from apps.core.models import TimeStampedModel


class Cupom(TimeStampedModel):
    class TipoDesconto(models.TextChoices):
        PERCENTUAL = "percentual", "Percentual"
        VALOR_FIXO = "valor_fixo", "Valor fixo"
        FRETE_GRATIS = "frete_gratis", "Frete grátis"

    class Aplicacao(models.TextChoices):
        TODOS = "todos", "Todos os produtos"
        CATEGORIAS = "categorias", "Categorias específicas"
        PRODUTOS = "produtos", "Produtos específicos"

    class PublicoAlvo(models.TextChoices):
        TODOS = "todos", "Todos os clientes"
        NOVOS_CLIENTES = "novos_clientes", "Somente novos clientes"
        CLIENTES_CADASTRADOS = "clientes_cadastrados", "Somente clientes cadastrados"

    class TipoAtendimento(models.TextChoices):
        DELIVERY = "delivery", "Entrega"
        RETIRADA = "retirada", "Retirada"
        LOCAL = "local", "Consumo no local"

    nome = models.CharField(max_length=150, blank=True, help_text="Nome interno de identificação do cupom")
    codigo = models.CharField(max_length=30, unique=True)
    descricao = models.CharField(max_length=255, blank=True)
    tipo_desconto = models.CharField(max_length=15, choices=TipoDesconto.choices)
    valor = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    valor_minimo_pedido = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    limite_uso_total = models.PositiveIntegerField(null=True, blank=True)
    limite_uso_por_cliente = models.PositiveIntegerField(default=1)
    usos_realizados = models.PositiveIntegerField(default=0)
    valido_de = models.DateTimeField()
    valido_ate = models.DateTimeField()
    ativo = models.BooleanField(default=True)

    aplicacao = models.CharField(max_length=15, choices=Aplicacao.choices, default=Aplicacao.TODOS)
    categorias = models.ManyToManyField("catalog.Categoria", blank=True, related_name="cupons")
    produtos = models.ManyToManyField("catalog.Produto", blank=True, related_name="cupons")
    publico_alvo = models.CharField(max_length=25, choices=PublicoAlvo.choices, default=PublicoAlvo.TODOS)
    restringir_tipo_atendimento = models.CharField(
        max_length=10, choices=TipoAtendimento.choices, null=True, blank=True,
        help_text="Deixe em branco para permitir em qualquer tipo de atendimento",
    )

    history = HistoricalRecords()

    class Meta:
        verbose_name = "cupom"
        verbose_name_plural = "cupons"
        ordering = ["-criado_em"]

    def __str__(self):
        return self.codigo


class Promocao(TimeStampedModel):
    class Tipo(models.TextChoices):
        COMBO = "combo", "Combo"
        LEVE_PAGUE = "leve_pague", "Leve X Pague Y"
        HAPPY_HOUR = "happy_hour", "Happy Hour"
        DESCONTO_CATEGORIA = "desconto_categoria", "Desconto por categoria"
        DESCONTO_PRODUTO = "desconto_produto", "Desconto por produto"
        FRETE_GRATIS = "frete_gratis", "Frete grátis"

    nome = models.CharField(max_length=150)
    tipo = models.CharField(max_length=20, choices=Tipo.choices)
    descricao = models.TextField(blank=True)
    imagem = models.ImageField(upload_to="promocoes/", blank=True, null=True)

    produtos = models.ManyToManyField("catalog.Produto", blank=True, related_name="promocoes")
    categorias = models.ManyToManyField("catalog.Categoria", blank=True, related_name="promocoes")

    leve_quantidade = models.PositiveIntegerField(null=True, blank=True)
    pague_quantidade = models.PositiveIntegerField(null=True, blank=True)

    percentual_desconto = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    valor_desconto = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)

    hora_inicio = models.TimeField(null=True, blank=True)
    hora_fim = models.TimeField(null=True, blank=True)
    dias_semana = models.JSONField(default=list, blank=True, help_text="Lista de dias 0=segunda .. 6=domingo")

    valido_de = models.DateTimeField(null=True, blank=True)
    valido_ate = models.DateTimeField(null=True, blank=True)
    ativo = models.BooleanField(default=True)

    class Meta:
        verbose_name = "promoção"
        verbose_name_plural = "promoções"
        ordering = ["-criado_em"]

    def __str__(self):
        return self.nome
