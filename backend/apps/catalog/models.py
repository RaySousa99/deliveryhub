from django.db import models
from simple_history.models import HistoricalRecords

from apps.core.models import SoftDeleteModel, SoftDeleteQuerySet, TimeStampedModel


class Nicho(TimeStampedModel):
    """Nicho de negócio (Pizza, Hambúrguer, Açaí, ...). Organiza produtos e pode carregar
    configurações próprias sem necessidade de alteração de código."""

    nome = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(unique=True)
    icone = models.CharField(max_length=50, blank=True, help_text="Nome do ícone (ex: pizza, burger)")
    cor = models.CharField(max_length=7, blank=True, help_text="Cor em hexadecimal, ex: #F97316")
    configuracoes = models.JSONField(default=dict, blank=True)
    ativo = models.BooleanField(default=True)
    ordem = models.PositiveIntegerField(default=0)

    class Meta:
        verbose_name = "nicho"
        verbose_name_plural = "nichos"
        ordering = ["ordem", "nome"]

    def __str__(self):
        return self.nome


class Categoria(TimeStampedModel):
    nome = models.CharField(max_length=100)
    slug = models.SlugField(unique=True)
    nicho = models.ForeignKey(Nicho, on_delete=models.SET_NULL, null=True, blank=True, related_name="categorias")
    descricao = models.TextField(blank=True)
    icone = models.CharField(max_length=50, blank=True, help_text="Emoji exibido junto ao nome, ex: 🍔")
    cor = models.CharField(max_length=7, blank=True, help_text="Cor em hexadecimal, ex: #F97316")
    imagem = models.ImageField(upload_to="categorias/", blank=True, null=True)
    ativo = models.BooleanField(default=True)
    ordem = models.PositiveIntegerField(default=0)

    class Meta:
        verbose_name = "categoria"
        verbose_name_plural = "categorias"
        ordering = ["ordem", "nome"]

    def __str__(self):
        return self.nome


class Ingrediente(TimeStampedModel):
    """Cadastro de ingredientes, usado tanto como adicional pago quanto como item removível
    (ex: 'sem cebola') na composição de um item de pedido."""

    nome = models.CharField(max_length=100, unique=True)
    icone = models.CharField(max_length=50, blank=True)
    preco_adicional = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    disponivel = models.BooleanField(default=True)

    class Meta:
        verbose_name = "ingrediente"
        verbose_name_plural = "ingredientes"
        ordering = ["nome"]

    def __str__(self):
        return self.nome


class ProdutoQuerySet(SoftDeleteQuerySet):
    def visiveis(self):
        """Produtos que podem aparecer no storefront público — não basta 'disponivel', tem
        que estar não-excluído, não-oculto e não-esgotado (estoque controlado e zerado)."""
        return self.ativos().filter(disponivel=True, oculto=False).filter(
            models.Q(controla_estoque=False) | models.Q(estoque__gt=0)
        )


class Produto(TimeStampedModel, SoftDeleteModel):
    objects = ProdutoQuerySet.as_manager()

    nome = models.CharField(max_length=150)
    slug = models.SlugField(unique=True)
    descricao_curta = models.CharField(max_length=255, blank=True)
    descricao = models.TextField(blank=True)
    categoria = models.ForeignKey(Categoria, on_delete=models.PROTECT, related_name="produtos")
    nicho = models.ForeignKey(Nicho, on_delete=models.SET_NULL, null=True, blank=True, related_name="produtos")

    imagem_principal = models.ImageField(upload_to="produtos/", blank=True, null=True)

    preco = models.DecimalField(max_digits=10, decimal_places=2)
    preco_promocional = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)

    codigo = models.CharField(max_length=50, blank=True)
    sku = models.CharField(max_length=50, blank=True, null=True, unique=True)

    controla_estoque = models.BooleanField(default=False)
    estoque = models.PositiveIntegerField(default=0)
    estoque_minimo = models.PositiveIntegerField(default=0)

    tempo_preparo_minutos = models.PositiveIntegerField(default=0)
    ingredientes = models.ManyToManyField(Ingrediente, blank=True, related_name="produtos")
    alergenicos = models.CharField(max_length=255, blank=True)
    peso_gramas = models.PositiveIntegerField(null=True, blank=True)

    disponivel_entrega = models.BooleanField(default=True)
    disponivel_retirada = models.BooleanField(default=True)
    disponivel_local = models.BooleanField(default=True)

    disponivel = models.BooleanField(default=True)
    destaque = models.BooleanField(default=False)
    novo = models.BooleanField(default=False)
    mais_vendido = models.BooleanField(default=False)
    oculto = models.BooleanField(default=False)
    permite_observacao = models.BooleanField(default=True)
    sazonal = models.BooleanField(default=False)
    ordem = models.PositiveIntegerField(default=0)

    history = HistoricalRecords()

    class Meta:
        verbose_name = "produto"
        verbose_name_plural = "produtos"
        ordering = ["ordem", "nome"]

    def __str__(self):
        return self.nome

    @property
    def preco_atual(self):
        return self.preco_promocional or self.preco

    @property
    def esgotado(self):
        return self.controla_estoque and self.estoque <= 0


class ImagemProduto(TimeStampedModel):
    produto = models.ForeignKey(Produto, on_delete=models.CASCADE, related_name="galeria")
    imagem = models.ImageField(upload_to="produtos/galeria/")
    ordem = models.PositiveIntegerField(default=0)

    class Meta:
        verbose_name = "imagem do produto"
        verbose_name_plural = "galeria de imagens"
        ordering = ["ordem"]


class GrupoAdicional(TimeStampedModel):
    """Grupo de opções de um produto (ex: 'Escolha o pão', 'Extras'). Cada nicho sugere
    grupos típicos, mas o grupo é sempre configurado por produto."""

    class TipoSelecao(models.TextChoices):
        UNICA = "unica", "Seleção única"
        MULTIPLA = "multipla", "Seleção múltipla"

    produto = models.ForeignKey(Produto, on_delete=models.CASCADE, related_name="grupos_adicionais")
    nome = models.CharField(max_length=100)
    obrigatorio = models.BooleanField(default=False)
    tipo_selecao = models.CharField(max_length=10, choices=TipoSelecao.choices, default=TipoSelecao.UNICA)
    quantidade_minima = models.PositiveIntegerField(default=0)
    quantidade_maxima = models.PositiveIntegerField(default=1)
    ativo = models.BooleanField(default=True)
    ordem = models.PositiveIntegerField(default=0)

    class Meta:
        verbose_name = "grupo de adicionais"
        verbose_name_plural = "grupos de adicionais"
        ordering = ["ordem"]

    def __str__(self):
        return f"{self.produto} — {self.nome}"


class ItemAdicional(TimeStampedModel):
    grupo = models.ForeignKey(GrupoAdicional, on_delete=models.CASCADE, related_name="itens")
    nome = models.CharField(max_length=100)
    preco_adicional = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    disponivel = models.BooleanField(default=True)
    ordem = models.PositiveIntegerField(default=0)

    class Meta:
        verbose_name = "item adicional"
        verbose_name_plural = "itens adicionais"
        ordering = ["ordem"]

    def __str__(self):
        return f"{self.grupo} — {self.nome}"
