import io
import tempfile
from pathlib import Path

from PIL import Image
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from apps.accounts.models import User
from .models import ConfiguracaoLoja


class IdentidadeVisualTests(TestCase):
    def setUp(self):
        pasta = tempfile.TemporaryDirectory()
        self.addCleanup(pasta.cleanup)
        configuracao = override_settings(MEDIA_ROOT=Path(pasta.name))
        configuracao.enable()
        self.addCleanup(configuracao.disable)
        self.client = APIClient()
        admin = User.objects.create_user(username='marca-teste', is_staff=True, is_superuser=True)
        self.client.force_authenticate(admin)
        ConfiguracaoLoja.objects.create(nome_empresa='Empresa de teste')

    def imagem(self, nome):
        arquivo = io.BytesIO()
        Image.new('RGB', (16, 16), '#123456').save(arquivo, format='PNG')
        return SimpleUploadedFile(nome, arquivo.getvalue(), content_type='image/png')

    def test_upload_substituicao_e_remocao_publicos(self):
        endpoint = '/api/v1/admin/store/config/'
        resposta = self.client.patch(endpoint, {'logo': self.imagem('marca.png'), 'favicon': self.imagem('icone.png')}, format='multipart')
        self.assertEqual(resposta.status_code, 200, str(resposta.data))
        publico = APIClient().get('/api/v1/configuracao/').data
        self.assertEqual(publico['logo'], resposta.data['logo'])
        self.assertEqual(publico['favicon'], resposta.data['favicon'])
        atualizado = self.client.patch(endpoint, {'logo': self.imagem('marca.png'), 'favicon': self.imagem('icone.png')}, format='multipart')
        self.assertEqual(atualizado.status_code, 200, str(atualizado.data))
        self.assertNotEqual(atualizado.data['logo'], publico['logo'])
        self.assertNotEqual(atualizado.data['favicon'], publico['favicon'])
        removido = self.client.patch(endpoint, {'logo': '', 'favicon': ''}, format='multipart')
        self.assertEqual(removido.status_code, 200, str(removido.data))
        publico = APIClient().get('/api/v1/configuracao/').data
        self.assertIsNone(publico['logo'])
        self.assertIsNone(publico['favicon'])
        self.assertEqual(publico['nome_empresa'], 'Empresa de teste')

    def test_logo_textual_publica_preserva_estilo(self):
        marca = {'logo_tipo': 'texto', 'logo_texto_parte1': 'Minha', 'logo_texto_parte2': 'Marca', 'logo_texto_cor1': '#123456', 'logo_texto_cor2': '#654321', 'logo_fonte': 'Georgia', 'logo_tamanho': 28, 'logo_peso': 800}
        resposta = self.client.patch('/api/v1/admin/store/config/', marca, format='multipart')
        self.assertEqual(resposta.status_code, 200, str(resposta.data))
        publico = APIClient().get('/api/v1/configuracao/').data
        for campo, valor in marca.items():
            self.assertEqual(publico[campo], valor)
