import io
from datetime import time

from django.conf import settings
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.utils import timezone
from PIL import Image

from apps.catalog.models import Categoria, GrupoAdicional, ItemAdicional, Nicho, Produto
from apps.delivery.models import AreaEntrega
from apps.payments.models import FormaPagamento
from apps.promotions.models import Promocao
from apps.store.models import Banner, ConfiguracaoLoja, HorarioFuncionamento, JanelaHorario

SEED_ASSETS_DIR = settings.BASE_DIR / "seed_assets"


def _placeholder_image(cor: tuple[int, int, int], texto: str = "") -> ContentFile:
    buffer = io.BytesIO()
    Image.new("RGB", (640, 360), color=cor).save(buffer, format="JPEG")
    return ContentFile(buffer.getvalue(), name=f"{texto or 'placeholder'}.jpg")


def _asset(nome: str) -> ContentFile | None:
    """Lê uma imagem real colocada em backend/seed_assets/ (ex: logo e banner do
    cliente), se existir — usada no lugar do placeholder gerado."""
    caminho = SEED_ASSETS_DIR / nome
    if not caminho.exists():
        return None
    return ContentFile(caminho.read_bytes(), name=nome)


class Command(BaseCommand):
    help = "Popula dados mínimos de demonstração (idempotente) para testar a Home no navegador."

    def handle(self, *args, **options):
        config = ConfiguracaoLoja.carregar()
        config.nome_empresa = "Sabor Express"
        config.descricao_curta = "Os melhores sabores da cidade, direto na sua casa."
        config.cidade = "Rio Claro"
        config.estado = "SP"
        config.rua = "Rua das Palmeiras"
        config.numero = "123"
        config.telefone_contato = "(19) 99999-0000"
        config.whatsapp = "5519999990000"
        config.instagram = "saborexpress"
        config.cor_primaria = "#F97316"
        config.cor_secundaria = "#DC2626"
        logo = _asset("logomarca.png")
        if logo:
            config.logo.save("logomarca.png", logo, save=False)
        config.save()
        self.stdout.write(self.style.SUCCESS("Configuração da loja OK"))

        for dia in range(7):
            horario, _ = HorarioFuncionamento.objects.update_or_create(
                dia_semana=dia,
                defaults={"fechado": dia == 1},
            )
            JanelaHorario.objects.update_or_create(horario=horario, ordem=0, defaults={'abre_em': time(18, 0), 'fecha_em': time(23, 30)})
        self.stdout.write(self.style.SUCCESS("Horários OK"))

        formas = [
            ("dinheiro", "Dinheiro"),
            ("pix", "PIX"),
            ("credito", "Cartão de Crédito"),
            ("debito", "Cartão de Débito"),
        ]
        for tipo, nome in formas:
            FormaPagamento.objects.update_or_create(tipo=tipo, defaults={"nome_exibicao": nome, "ativo": True})
        self.stdout.write(self.style.SUCCESS("Formas de pagamento OK"))

        nicho, _ = Nicho.objects.update_or_create(
            slug="hamburgueria", defaults={"nome": "Hamburgueria", "icone": "🍔", "cor": "#F97316"}
        )

        categorias_data = [
            ("Lanches", "lanches", "🍔"),
            ("Bebidas", "bebidas", "🥤"),
            ("Sobremesas", "sobremesas", "🍨"),
        ]
        categorias = {}
        for i, (nome, slug, icone) in enumerate(categorias_data):
            categoria, _ = Categoria.objects.update_or_create(
                slug=slug, defaults={"nome": nome, "icone": icone, "nicho": nicho, "ordem": i, "ativo": True}
            )
            categorias[slug] = categoria
        self.stdout.write(self.style.SUCCESS("Categorias OK"))

        produtos_data = [
            ("Cheeseburger Artesanal", "cheeseburger-artesanal", "lanches", "24.90", "19.90",
             "Pão brioche, blend 160g, queijo cheddar e molho da casa.", 20),
            ("X-Bacon Duplo", "x-bacon-duplo", "lanches", "28.90", None,
             "Dois hambúrgueres, bacon crocante e queijo prato.", 25),
            ("Veggie Burger", "veggie-burger", "lanches", "22.90", None,
             "Hambúrguer de grão-de-bico com salada fresca.", 18),
            ("Chicken Crispy", "chicken-crispy", "lanches", "23.90", None,
             "Frango empanado crocante com maionese especial.", 20),
            ("Duplo Cheddar", "duplo-cheddar", "lanches", "26.90", None,
             "Dois blends, cheddar cremoso e cebola caramelizada.", 22),
            ("Refrigerante Lata", "refrigerante-lata", "bebidas", "6.00", None, "350ml, gelado.", 2),
            ("Suco Natural", "suco-natural", "bebidas", "9.90", None, "Feito na hora.", 5),
            ("Milk Shake Chocolate", "milk-shake-chocolate", "sobremesas", "16.90", "13.90",
             "400ml, cobertura de chocolate belga.", 8),
        ]
        cores_categoria = {"lanches": (217, 119, 6), "bebidas": (14, 165, 233), "sobremesas": (219, 39, 119)}
        produto_com_adicionais = None
        for nome, slug, cat_slug, preco, promo, descricao, tempo in produtos_data:
            produto, criado = Produto.objects.update_or_create(
                slug=slug,
                defaults={
                    "nome": nome,
                    "categoria": categorias[cat_slug],
                    "nicho": nicho,
                    "preco": preco,
                    "preco_promocional": promo,
                    "descricao": descricao,
                    "tempo_preparo_minutos": tempo,
                    "disponivel": True,
                    "destaque": bool(promo),
                },
            )
            if not produto.imagem_principal:
                produto.imagem_principal.save(
                    f"{slug}.jpg", _placeholder_image(cores_categoria[cat_slug], slug), save=True
                )
            if slug == "cheeseburger-artesanal":
                produto_com_adicionais = produto
        self.stdout.write(self.style.SUCCESS("Produtos OK"))

        if produto_com_adicionais:
            grupo_pao, _ = GrupoAdicional.objects.update_or_create(
                produto=produto_com_adicionais,
                nome="Escolha o pão",
                defaults={"obrigatorio": True, "tipo_selecao": "unica", "quantidade_minima": 1, "quantidade_maxima": 1},
            )
            for i, item_nome in enumerate(["Brioche", "Australiano", "Integral"]):
                ItemAdicional.objects.update_or_create(
                    grupo=grupo_pao, nome=item_nome, defaults={"preco_adicional": 0, "ordem": i}
                )

            grupo_extras, _ = GrupoAdicional.objects.update_or_create(
                produto=produto_com_adicionais,
                nome="Extras",
                defaults={"obrigatorio": False, "tipo_selecao": "multipla", "quantidade_minima": 0, "quantidade_maxima": 3},
            )
            for i, (item_nome, preco) in enumerate([("Bacon", "4.00"), ("Ovo", "3.00"), ("Catupiry", "5.00")]):
                ItemAdicional.objects.update_or_create(
                    grupo=grupo_extras, nome=item_nome, defaults={"preco_adicional": preco, "ordem": i}
                )
            self.stdout.write(self.style.SUCCESS("Grupos de adicionais OK"))

        # Banner só com imagem, sem texto sobreposto — o cliente pediu pra tirar.
        banner, _ = Banner.objects.update_or_create(
            ordem=0,
            defaults={
                "titulo": "",
                "subtitulo": "",
                "texto_botao": "",
                "link": "",
                "preco_original": None,
                "preco_promocional": None,
                "ativo": True,
            },
        )
        banner_asset = _asset("banner1.png")
        if banner_asset:
            banner.imagem.save("banner1.png", banner_asset, save=True)
        elif not banner.imagem:
            banner.imagem.save("banner-principal.jpg", _placeholder_image((15, 23, 42), "banner"), save=True)
        self.stdout.write(self.style.SUCCESS("Banner OK"))

        promocao, _ = Promocao.objects.update_or_create(
            nome="Combo Cheeseburger + Refrigerante",
            defaults={
                "tipo": Promocao.Tipo.COMBO,
                "descricao": "Cheeseburger artesanal + refrigerante lata com desconto especial.",
                "percentual_desconto": "20",
                "ativo": True,
                "valido_de": timezone.now() - timezone.timedelta(days=1),
                "valido_ate": timezone.now() + timezone.timedelta(days=30),
            },
        )
        if not promocao.imagem:
            promocao.imagem.save("promo-combo.jpg", _placeholder_image((202, 138, 4), "promo"), save=True)
        self.stdout.write(self.style.SUCCESS("Promoção OK"))

        AreaEntrega.objects.update_or_create(
            nome="Região central",
            defaults={
                "tipo": AreaEntrega.Tipo.DISTANCIA,
                "raio_km": "5.00",
                "taxa_entrega": "6.90",
                "pedido_minimo": "20.00",
                "frete_gratis_acima_de": "60.00",
                "tempo_estimado_minutos": 35,
                "ativo": True,
            },
        )
        self.stdout.write(self.style.SUCCESS("Área de entrega OK"))

        self.stdout.write(self.style.SUCCESS("Seed de demonstração concluído."))
