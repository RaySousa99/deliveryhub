import io
import re
import tempfile
from email.header import decode_header, make_header
from email.utils import parseaddr
from pathlib import Path

from django.core import mail
from django.core.cache import cache
from django.core.files.base import ContentFile
from django.test import TestCase, override_settings
from PIL import Image
from rest_framework.test import APIClient

from apps.store.models import ConfiguracaoLoja
from .models import User, Funcionario


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend', DEFAULT_FROM_EMAIL='"Remetente antigo" <envio@example.test>', FRONTEND_URL='https://loja.example.test')
class DesignRecuperacaoTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.loja = ConfiguracaoLoja.objects.create(nome_empresa='Café São João', cor_primaria='#0055aa', email_contato='ajuda@example.test')
        cls.cliente = User.objects.create_user(username='cliente-design', email='cliente@example.test', password='Senha!Original2026', first_name='Ana')
        cls.admin = User.objects.create_user(username='admin-design', email='admin@example.test', password='Senha!Original2026', is_staff=True, is_superuser=True)
        Funcionario.objects.create(usuario=cls.admin)

    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.pasta = tempfile.TemporaryDirectory()
        self.addCleanup(self.pasta.cleanup)
        ajuste = override_settings(MEDIA_ROOT=Path(self.pasta.name))
        ajuste.enable(); self.addCleanup(ajuste.disable)

    def enviar(self, admin=False):
        resposta = self.client.post('/api/v1/accounts/' + ('admin/auth/' if admin else 'auth/') + 'esqueci-senha/', {'email': self.admin.email} if admin else {'identificador': self.cliente.email}, format='json')
        self.assertEqual(resposta.status_code, 200, str(resposta.data))
        return mail.outbox[-1]

    def test_nome_remetente_assunto_e_contato_da_empresa(self):
        email = self.enviar()
        nome, endereco = parseaddr(email.from_email)
        self.assertEqual(str(make_header(decode_header(nome))), 'Café São João | Recuperar senha')
        self.assertEqual(endereco, 'envio@example.test')
        self.assertEqual(email.subject, 'Café São João | Recuperar senha')
        self.assertEqual(email.reply_to, ['ajuda@example.test'])
        self.assertEqual(email.to, [self.cliente.email])

    def test_cliente_e_administrador_tem_textos_e_links_proprios(self):
        for admin, etiqueta in ((False, 'ÁREA DO CLIENTE'), (True, 'PAINEL ADMINISTRATIVO')):
            with self.subTest(admin=admin):
                email = self.enviar(admin)
                html = email.alternatives[0].content
                self.assertIn(etiqueta, html)
                self.assertIn('Café São João', html)
                self.assertIn('60 minutos', html)
                self.assertIn('só pode ser usado uma vez', html)
                self.assertIn('Sua senha continua a mesma', html)
                link = re.search(r'https://loja\.example\.test/\S+', email.body).group()
                self.assertIn('/admin/redefinir-senha/' if admin else '/redefinir-senha/', link)
                self.assertIn(f'href="{link}"', html)
                self.assertIn('Café São João', email.body)

    def test_logo_png_incorporada_leve_e_sem_url_local(self):
        imagem = io.BytesIO()
        Image.new('RGBA', (1200, 400), (20, 30, 40, 128)).save(imagem, format='PNG')
        self.loja.logo.save('marca.png', ContentFile(imagem.getvalue()), save=True)
        email = self.enviar()
        self.assertIn('src="cid:marca.', email.alternatives[0].content)
        mensagem = email.message()
        self.assertEqual(mensagem.get_content_type(), 'multipart/related')
        logos = [parte for parte in mensagem.walk() if parte.get_content_type() == 'image/png']
        self.assertEqual(len(logos), 1)
        self.assertRegex(logos[0]['Content-ID'], r'^<marca\.[a-f0-9]+@deliveryhub\.email>$')
        self.assertIn('cid:' + logos[0]['Content-ID'][1:-1], email.alternatives[0].content)
        self.assertEqual(logos[0].get_content_disposition(), 'inline')
        dados = logos[0].get_payload(decode=True)
        self.assertLess(len(dados), 100_000)
        with Image.open(io.BytesIO(dados)) as logo:
            self.assertLessEqual(logo.width, 384)
            self.assertLessEqual(logo.height, 128)
            self.assertEqual(logo.mode, 'RGBA')
        self.assertNotIn('localhost', email.alternatives[0].content)

    def test_logo_textual_e_cores_configuradas(self):
        ConfiguracaoLoja.objects.filter(pk=1).update(logo_tipo='texto', logo_texto_parte1='Minha', logo_texto_parte2='Marca', logo_texto_cor1='#112233', logo_texto_cor2='#334455')
        email = self.enviar()
        html = email.alternatives[0].content
        self.assertIn('color:#112233', html)
        self.assertIn('Minha</span>', html)
        self.assertIn('Marca</span>', html)
        self.assertEqual(email.attachments, [])

    def test_logo_ausente_nao_impede_envio_e_usa_nome(self):
        ConfiguracaoLoja.objects.filter(pk=1).update(logo='loja/arquivo-inexistente.png')
        email = self.enviar()
        self.assertIn('Café São João', email.alternatives[0].content)
        self.assertNotIn('src="cid:', email.alternatives[0].content)
        self.assertEqual(email.attachments, [])

    def test_logo_corrompida_nao_impede_envio(self):
        self.loja.logo.save('invalida.png', ContentFile(b'nao e imagem'), save=True)
        self.assertEqual(self.enviar().attachments, [])

    def test_dados_escapados_cores_invalidas_e_quebras_no_cabecalho(self):
        ConfiguracaoLoja.objects.filter(pk=1).update(nome_empresa='Loja\r\nTeste <script>alert(1)</script>', cor_primaria='red;/*')
        email = self.enviar()
        self.assertNotIn('\n', email.subject)
        html = email.alternatives[0].content
        self.assertNotIn('<script>', html)
        self.assertIn('&lt;script&gt;', html)
        self.assertNotIn('red;/*', html)
        self.assertIn('#4338ca', html)

    def test_empresa_atualizada_e_contraste_em_cores_claras(self):
        self.enviar()
        ConfiguracaoLoja.objects.filter(pk=1).update(nome_empresa='Nova Empresa', cor_primaria='#ffffff')
        email = self.enviar()
        self.assertEqual(email.subject, 'Nova Empresa | Recuperar senha')
        self.assertIn('color:#000000', email.alternatives[0].content)

    def test_marca_textual_branca_usa_fundo_legivel(self):
        ConfiguracaoLoja.objects.filter(pk=1).update(logo_tipo='texto', logo_texto_parte1='Minha', logo_texto_parte2='Marca', logo_texto_cor1='#ffffff', logo_texto_cor2='#ff00ff')
        html = self.enviar().alternatives[0].content
        self.assertIn('padding:10px 14px;background-color:#101828', html)
        self.assertIn('color:#ffffff;">Minha</span>', html)
