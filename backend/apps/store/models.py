from django.core.validators import FileExtensionValidator
from django.db import models
from simple_history.models import HistoricalRecords

from apps.core.models import TimeStampedModel


class ConfiguracaoLoja(TimeStampedModel):
    """Configuração única da loja (singleton) — identidade visual, contato e mensagens
    automáticas, editáveis pelo administrador sem necessidade de alterar código."""

    class TipoPessoa(models.TextChoices):
        FISICA = "fisica", "Pessoa Física"
        JURIDICA = "juridica", "Pessoa Jurídica"

    class LogoTipo(models.TextChoices):
        IMAGEM = "imagem", "Logo em imagem"
        TEXTO = "texto", "Logo em texto"

    class TemaPadrao(models.TextChoices):
        CLARO = "claro", "Claro"
        ESCURO = "escuro", "Escuro"
        AUTOMATICO = "automatico", "Automático"

    nome_empresa = models.CharField(max_length=150)
    tipo_pessoa = models.CharField(max_length=10, choices=TipoPessoa.choices, default=TipoPessoa.JURIDICA)
    cpf = models.CharField(max_length=14, blank=True)
    cnpj = models.CharField(max_length=18, blank=True)
    site = models.URLField(blank=True)
    descricao_curta = models.CharField(
        max_length=255, blank=True, help_text="Frase curta exibida no rodapé, ex: 'Os melhores sabores da cidade'"
    )

    logo = models.ImageField(upload_to="loja/", blank=True, null=True)
    favicon = models.FileField(
        upload_to="loja/",
        blank=True,
        null=True,
        validators=[FileExtensionValidator(["png", "ico", "svg"])],
        help_text="PNG, ICO ou SVG",
    )
    banner = models.ImageField(upload_to="loja/", blank=True, null=True)

    logo_tipo = models.CharField(max_length=10, choices=LogoTipo.choices, default=LogoTipo.IMAGEM)
    logo_texto_parte1 = models.CharField(max_length=50, blank=True)
    logo_texto_parte2 = models.CharField(max_length=50, blank=True)
    logo_texto_cor1 = models.CharField(max_length=7, blank=True, default="#0EA5E9")
    logo_texto_cor2 = models.CharField(max_length=7, blank=True, default="#18181B")
    logo_fonte = models.CharField(
        max_length=50,
        blank=True,
        default="sans-serif",
        help_text="Nome de uma fonte da lista curada do painel (ex: 'sans-serif', 'serif', 'monospace')",
    )
    logo_tamanho = models.PositiveIntegerField(default=24, help_text="Tamanho da fonte em pixels")
    logo_peso = models.PositiveIntegerField(default=700, help_text="Peso da fonte (400 a 800)")

    cor_primaria = models.CharField(max_length=7, default="#0EA5E9")
    cor_secundaria = models.CharField(max_length=7, blank=True)
    fonte = models.CharField(max_length=50, blank=True)
    tema_padrao = models.CharField(max_length=10, choices=TemaPadrao.choices, default=TemaPadrao.CLARO)

    whatsapp = models.CharField(max_length=20, blank=True)
    instagram = models.CharField(max_length=100, blank=True)
    facebook = models.CharField(max_length=100, blank=True)
    tiktok = models.CharField(max_length=100, blank=True)
    telefone_contato = models.CharField(max_length=20, blank=True)
    email_contato = models.EmailField(blank=True)

    cep = models.CharField(max_length=10, blank=True)
    rua = models.CharField(max_length=200, blank=True)
    numero = models.CharField(max_length=20, blank=True)
    complemento = models.CharField(max_length=100, blank=True)
    bairro = models.CharField(max_length=100, blank=True)
    cidade = models.CharField(max_length=100, blank=True)
    estado = models.CharField(max_length=2, blank=True, help_text="UF, ex: SP")
    pais = models.CharField(max_length=100, blank=True, default="Brasil")

    tempo_preparo_padrao_minutos = models.PositiveIntegerField(
        default=30, help_text="Tempo médio de preparo padrão da loja, usado quando o produto não define o próprio"
    )

    seo_titulo = models.CharField(max_length=70, blank=True, help_text="Título usado na aba do navegador e em buscadores")
    seo_descricao = models.CharField(max_length=160, blank=True)
    seo_palavras_chave = models.CharField(max_length=255, blank=True, help_text="Separadas por vírgula")
    seo_autor = models.CharField(max_length=100, blank=True)
    seo_idioma = models.CharField(max_length=10, blank=True, default="pt-BR")
    seo_titulo_compartilhamento = models.CharField(
        max_length=70, blank=True, help_text="Título mostrado ao compartilhar o link (Open Graph) — usa o Título do site se vazio"
    )
    seo_descricao_compartilhamento = models.CharField(max_length=160, blank=True)
    seo_url_canonica = models.URLField(blank=True)
    seo_og_imagem = models.ImageField(upload_to="loja/seo/", blank=True, null=True)
    seo_icone_compartilhamento = models.ImageField(upload_to="loja/seo/", blank=True, null=True)

    mensagem_pedido_recebido = models.TextField(blank=True)
    mensagem_pedido_confirmado = models.TextField(blank=True)
    mensagem_pedido_pronto = models.TextField(blank=True)
    mensagem_pedido_saiu_entrega = models.TextField(blank=True)
    mensagem_pedido_entregue = models.TextField(blank=True)

    status_manual = models.BooleanField(
        null=True,
        blank=True,
        default=None,
        help_text="Override manual do status da loja: True força aberta, False força fechada, "
        "None segue o horário de funcionamento cadastrado.",
    )

    history = HistoricalRecords()

    class Meta:
        verbose_name = "configuração da loja"
        verbose_name_plural = "configuração da loja"

    def __str__(self):
        return self.nome_empresa

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        pass

    @classmethod
    def carregar(cls):
        obj, _ = cls.objects.get_or_create(pk=1, defaults={"nome_empresa": "Minha Empresa"})
        return obj

    @property
    def endereco_completo(self):
        partes = []
        if self.rua:
            linha = self.rua
            if self.numero:
                linha += f", {self.numero}"
            if self.complemento:
                linha += f" - {self.complemento}"
            partes.append(linha)
        if self.bairro:
            partes.append(self.bairro)
        if self.cidade:
            cidade_uf = self.cidade
            if self.estado:
                cidade_uf += f"/{self.estado}"
            partes.append(cidade_uf)
        if self.cep:
            partes.append(f"CEP {self.cep}")
        return " — ".join(partes)


class HorarioFuncionamento(TimeStampedModel):
    class DiaSemana(models.IntegerChoices):
        SEGUNDA = 0, "Segunda-feira"
        TERCA = 1, "Terça-feira"
        QUARTA = 2, "Quarta-feira"
        QUINTA = 3, "Quinta-feira"
        SEXTA = 4, "Sexta-feira"
        SABADO = 5, "Sábado"
        DOMINGO = 6, "Domingo"

    dia_semana = models.PositiveSmallIntegerField(choices=DiaSemana.choices, unique=True)
    fechado = models.BooleanField(default=False)

    class Meta:
        verbose_name = "horário de funcionamento"
        verbose_name_plural = "horários de funcionamento"
        ordering = ["dia_semana"]

    def __str__(self):
        return self.get_dia_semana_display()


class JanelaHorario(TimeStampedModel):
    """Uma janela de horário dentro de um dia — um HorarioFuncionamento pode ter várias
    (ex: 08:00-12:00 e 14:00-22:00), permitindo pausa para almoço/intervalo."""

    horario = models.ForeignKey(HorarioFuncionamento, on_delete=models.CASCADE, related_name="janelas")
    abre_em = models.TimeField()
    fecha_em = models.TimeField()
    ordem = models.PositiveIntegerField(default=0)

    class Meta:
        verbose_name = "janela de horário"
        verbose_name_plural = "janelas de horário"
        ordering = ["ordem", "abre_em"]

    def __str__(self):
        return f"{self.horario} — {self.abre_em:%H:%M} às {self.fecha_em:%H:%M}"


class Banner(TimeStampedModel):
    """Banner do carrossel principal da Home — o administrador cadastra quantos quiser."""

    imagem = models.ImageField(upload_to="banners/")
    imagem_mobile = models.ImageField(
        upload_to="banners/", blank=True, null=True, help_text="Opcional — usa a imagem desktop se não for enviada"
    )
    titulo = models.CharField(max_length=150, blank=True)
    subtitulo = models.CharField(max_length=255, blank=True)
    texto_botao = models.CharField(max_length=50, blank=True)
    link = models.CharField(max_length=255, blank=True)
    cor_texto = models.CharField(max_length=7, blank=True, default="#18181B")
    overlay_opacidade = models.PositiveSmallIntegerField(
        default=0, help_text="Opacidade (0 a 100) de uma camada preta sobre a imagem, para melhorar a leitura do texto"
    )
    preco_original = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    preco_promocional = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    ordem = models.PositiveIntegerField(default=0)
    ativo = models.BooleanField(default=True)
    valido_de = models.DateTimeField(null=True, blank=True, help_text="Deixe em branco para exibir imediatamente")
    valido_ate = models.DateTimeField(null=True, blank=True, help_text="Deixe em branco para não expirar")

    class Meta:
        verbose_name = "banner"
        verbose_name_plural = "banners"
        ordering = ["ordem"]

    def __str__(self):
        return self.titulo or f"Banner #{self.pk}"
