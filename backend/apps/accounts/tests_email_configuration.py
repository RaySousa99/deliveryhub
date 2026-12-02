import tempfile
from contextlib import contextmanager
from email import message_from_bytes
from email.utils import parseaddr
from pathlib import Path
from smtplib import SMTPAuthenticationError
from unittest.mock import patch

from cryptography.fernet import Fernet
from django.core.cache import cache
from django.core.mail.backends.smtp import EmailBackend
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from .models import User, Funcionario, ConfiguracaoEmail
from .email_configuration import cifra_email, decifrar_senha
from .tests_password_reset import smtp_local


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend', EMAIL_HOST_USER='',
                   EMAIL_HOST_PASSWORD='', DEFAULT_FROM_EMAIL='ambiente@example.test', FRONTEND_URL='http://localhost:3000')
class ConfiguracaoEmailTests(TestCase):
    endpoint = '/api/v1/accounts/admin/configuracoes/email/'
    segredo = 'abcdefghijklmnop'
    dados = {'remetente': 'loja@example.test', 'senha_aplicativo': segredo}

    @classmethod
    def setUpTestData(cls):
        cls.owner = User.objects.create_user(username='email-owner', email='owner@example.test', password='Teste!Email2026', is_staff=True, is_superuser=True)
        Funcionario.objects.create(usuario=cls.owner)
        cls.staff = User.objects.create_user(username='email-staff', email='staff@example.test', is_staff=True)
        Funcionario.objects.create(usuario=cls.staff)
        cls.cliente = User.objects.create_user(username='email-cliente', email='cliente@outlook.example', password='Teste!Email2026')

    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.client.force_authenticate(self.owner)

    @contextmanager
    def smtp(self):
        with smtp_local() as (porta, mensagens):
            with patch('apps.accounts.email_configuration.conexao_gmail', side_effect=lambda *_: EmailBackend(host='127.0.0.1', port=porta, username='', password='', use_tls=False, use_ssl=False, timeout=3)) as factory:
                yield mensagens, factory

    def salvar_fake(self):
        ConfiguracaoEmail.objects.create(remetente=self.dados['remetente'], senha_cifrada=cifra_email().encrypt(self.segredo.encode()).decode(), habilitado=True)

    def test_estado_inicial_nao_cria_registro_e_nao_expoe_segredo(self):
        resposta = self.client.get(self.endpoint)
        self.assertEqual(resposta.status_code, 200)
        self.assertFalse(resposta.data['configurado'])
        self.assertEqual(resposta.data['destinatario_teste'], self.owner.email)
        self.assertFalse(ConfiguracaoEmail.objects.exists())
        self.assertNotIn('senha_aplicativo', resposta.data)
        self.assertNotIn('senha_cifrada', resposta.data)

    def test_somente_principal_pode_consultar_testar_salvar_remover(self):
        for usuario in (None, self.cliente, self.staff):
            self.client.force_authenticate(usuario)
            for metodo, url in (('get', self.endpoint), ('patch', self.endpoint), ('delete', self.endpoint), ('post', self.endpoint + 'testar/')):
                with self.subTest(usuario=usuario, metodo=metodo):
                    resposta = getattr(self.client, metodo)(url, self.dados, format='json')
                    self.assertIn(resposta.status_code, (401, 403))

    def test_salvar_cifra_senha_sem_envio_ou_exposicao(self):
        with self.smtp() as (mensagens, factory):
            resposta = self.client.patch(self.endpoint, self.dados, format='json')
        self.assertEqual(resposta.status_code, 200, str(resposta.data))
        self.assertTrue(resposta.data['configurado'])
        config = ConfiguracaoEmail.objects.get()
        self.assertNotEqual(config.senha_cifrada, self.segredo)
        self.assertEqual(decifrar_senha(config), self.segredo)
        self.assertNotIn(self.segredo, str(resposta.data))
        self.assertNotIn(config.senha_cifrada, str(resposta.data))
        self.assertEqual(mensagens, [])
        factory.assert_called_once_with('loja@example.test', self.segredo)

    def test_senha_do_google_com_espacos_e_normalizada(self):
        with self.smtp() as (_, factory):
            resposta = self.client.patch(self.endpoint, {**self.dados, 'senha_aplicativo': 'abcd efgh ijkl mnop'}, format='json')
        self.assertEqual(resposta.status_code, 200)
        factory.assert_called_once_with('loja@example.test', self.segredo)

    def test_senha_invalida_e_troca_remetente_exigem_nova_autorizacao(self):
        self.salvar_fake()
        with patch('apps.accounts.email_configuration.conexao_gmail') as conectar:
            for dados in ({**self.dados, 'senha_aplicativo': 'curta'}, {'remetente': 'outra@example.test'}):
                resposta = self.client.patch(self.endpoint, dados, format='json')
                self.assertEqual(resposta.status_code, 400)
            conectar.assert_not_called()
        self.assertEqual(ConfiguracaoEmail.objects.get().remetente, self.dados['remetente'])

    def test_teste_envia_so_ao_admin_autenticado_e_nao_salva(self):
        with self.smtp() as (mensagens, _):
            resposta = self.client.post(self.endpoint + 'testar/', {**self.dados, 'destinatario': 'terceiro@example.test', 'host': 'servidor-arbitrario.example'}, format='json')
        self.assertEqual(resposta.status_code, 200, str(resposta.data))
        self.assertEqual(len(mensagens), 1)
        mensagem = message_from_bytes(mensagens[0])
        self.assertEqual(mensagem['To'], self.owner.email)
        self.assertEqual(parseaddr(mensagem['From'])[1], self.dados['remetente'])
        self.assertNotIn(self.segredo, mensagens[0].decode())
        self.assertFalse(ConfiguracaoEmail.objects.exists())

    def test_falha_google_preserva_configuracao_e_nao_vaza_resposta(self):
        self.salvar_fake()
        anterior = ConfiguracaoEmail.objects.get().senha_cifrada
        with patch('apps.accounts.email_configuration.conexao_gmail', side_effect=SMTPAuthenticationError(535, b'resposta-secreta')):
            resposta = self.client.patch(self.endpoint, {**self.dados, 'senha_aplicativo': 'ponmlkjihgfedcba'}, format='json')
        self.assertEqual(resposta.status_code, 400)
        self.assertNotIn('resposta-secreta', str(resposta.data))
        self.assertNotIn('ponmlkjihgfedcba', str(resposta.data))
        self.assertEqual(ConfiguracaoEmail.objects.get().senha_cifrada, anterior)

    def test_falha_de_rede_e_falha_de_envio_nao_parecem_sucesso(self):
        with patch('apps.accounts.email_configuration.conexao_gmail', side_effect=OSError('detalhe-interno')):
            resposta = self.client.post(self.endpoint + 'testar/', self.dados, format='json')
        self.assertEqual(resposta.status_code, 503)
        self.assertNotIn('detalhe-interno', str(resposta.data))
        with self.smtp():
            with patch('django.core.mail.message.EmailMessage.send', return_value=0):
                self.assertEqual(self.client.post(self.endpoint + 'testar/', self.dados, format='json').status_code, 503)

    def test_testar_e_substituir_senha_salva_sem_reexibi_la(self):
        self.salvar_fake()
        with self.smtp() as (mensagens, _):
            resposta = self.client.post(self.endpoint + 'testar/', {'remetente': self.dados['remetente']}, format='json')
            self.assertEqual(resposta.status_code, 200)
            resposta = self.client.patch(self.endpoint, {**self.dados, 'senha_aplicativo': 'ponmlkjihgfedcba'}, format='json')
            self.assertEqual(resposta.status_code, 200)
        self.assertEqual(len(mensagens), 1)
        self.assertEqual(decifrar_senha(ConfiguracaoEmail.objects.get()), 'ponmlkjihgfedcba')
        self.assertNotIn('senha', str(self.client.get(self.endpoint).data))

    def test_recuperacao_usa_painel_com_destinos_de_cliente_e_admin(self):
        self.salvar_fake()
        anonimo = APIClient()
        with self.smtp() as (mensagens, _):
            cliente = anonimo.post('/api/v1/accounts/auth/esqueci-senha/', {'identificador': self.cliente.email}, format='json')
            admin = anonimo.post('/api/v1/accounts/admin/auth/esqueci-senha/', {'email': self.owner.email}, format='json')
        self.assertEqual(cliente.status_code, 200)
        self.assertEqual(admin.status_code, 200)
        self.assertEqual([message_from_bytes(email)['To'] for email in mensagens], [self.cliente.email, self.owner.email])
        self.assertTrue(all(parseaddr(message_from_bytes(email)['From'])[1] == self.dados['remetente'] for email in mensagens))

    @override_settings(EMAIL_BACKEND='django.core.mail.backends.smtp.EmailBackend', EMAIL_HOST='smtp.gmail.com', EMAIL_HOST_USER='antigo@example.test', EMAIL_HOST_PASSWORD='credencial-antiga')
    def test_remocao_apaga_segredo_e_impede_fallback_para_ambiente(self):
        self.salvar_fake()
        resposta = self.client.delete(self.endpoint)
        self.assertEqual(resposta.status_code, 200)
        self.assertFalse(resposta.data['configurado'])
        self.assertEqual(ConfiguracaoEmail.objects.get().senha_cifrada, '')
        with patch('apps.accounts.emailing.get_connection') as conectar:
            resposta = APIClient().post('/api/v1/accounts/auth/esqueci-senha/', {'identificador': self.cliente.email}, format='json')
        self.assertEqual(resposta.status_code, 503)
        conectar.assert_not_called()

    def test_chave_trocada_permite_reautorizar_sem_expor_erro_interno(self):
        self.salvar_fake()
        with override_settings(EMAIL_ENCRYPTION_KEY=Fernet.generate_key().decode()):
            resposta = self.client.post(self.endpoint + 'testar/', {'remetente': self.dados['remetente']}, format='json')
        self.assertEqual(resposta.status_code, 400)
        self.assertNotIn(self.segredo, str(resposta.data))

    def test_backup_comum_nao_contem_configuracao_ou_segredos(self):
        from apps.backups.services import criar_backup
        self.salvar_fake()
        cifrada = ConfiguracaoEmail.objects.get().senha_cifrada
        with tempfile.TemporaryDirectory() as pasta:
            with override_settings(BACKUP_ROOT=Path(pasta)/"backups", MEDIA_ROOT=Path(pasta)/"media", PRIVATE_ROOT=Path(pasta)/"documentos"):
                backup = criar_backup(self.owner)
                with backup.arquivo.open('rb') as arquivo:
                    import zipfile
                    conteudo = zipfile.ZipFile(arquivo).read('dados.json').decode()
        self.assertNotIn('accounts.configuracaoemail', conteudo)
        self.assertNotIn(self.segredo, conteudo)
        self.assertNotIn(cifrada, conteudo)

    def test_limiter_para_testes_de_envio(self):
        with self.smtp():
            for _ in range(5):
                self.assertEqual(self.client.post(self.endpoint + 'testar/', self.dados, format='json').status_code, 200)
            self.assertEqual(self.client.post(self.endpoint + 'testar/', self.dados, format='json').status_code, 429)

    def test_csrf_necessario_com_sessao_administrativa(self):
        client = APIClient(enforce_csrf_checks=True)
        token = client.get('/api/v1/accounts/csrf/').data['csrfToken']
        login = client.post('/api/v1/accounts/admin/auth/login/', {'email': self.owner.email, 'senha': 'Teste!Email2026'}, format='json', HTTP_X_CSRFTOKEN=token)
        self.assertEqual(login.status_code, 200)
        self.assertEqual(client.post(self.endpoint + 'testar/', self.dados, format='json').status_code, 403)
