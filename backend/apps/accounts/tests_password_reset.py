import copy
import io
import re
import socketserver
import threading
from contextlib import contextmanager
from datetime import datetime, timedelta
from email import message_from_bytes
from email.utils import parseaddr
from smtplib import SMTPAuthenticationError, SMTPRecipientsRefused
from unittest.mock import patch

from django.contrib.auth.tokens import default_token_generator
from django.core import mail
from django.core.cache import cache
from django.core.management import call_command
from django.test import TestCase, override_settings, Client
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework.test import APIClient

from .models import User, Funcionario


@contextmanager
def smtp_local():
    """Servidor SMTP de teste, restrito ao loopback; não entrega mensagens externas."""
    mensagens=[]

    class Handler(socketserver.StreamRequestHandler):
        def handle(self):
            self.connection.settimeout(5)
            self.wfile.write(b'220 localhost teste SMTP\r\n')
            while True:
                linha=self.rfile.readline(100000)
                if not linha:
                    break
                comando=linha.split(b' ',1)[0].strip().upper()
                if comando in (b'EHLO',b'HELO'):
                    self.wfile.write(b'250-localhost\r\n250 SIZE 1048576\r\n')
                elif comando==b'DATA':
                    self.wfile.write(b'354 Envie o corpo\r\n')
                    corpo=[]
                    while True:
                        parte=self.rfile.readline(100000)
                        if parte in (b'.\r\n',b''):
                            break
                        corpo.append(parte[1:] if parte.startswith(b'..') else parte)
                    mensagens.append(b''.join(corpo))
                    self.wfile.write(b'250 Mensagem recebida\r\n')
                elif comando==b'QUIT':
                    self.wfile.write(b'221 Encerrando\r\n')
                    break
                else:
                    self.wfile.write(b'250 OK\r\n')

    with socketserver.ThreadingTCPServer(('127.0.0.1',0),Handler) as servidor:
        servidor.daemon_threads=True
        thread=threading.Thread(target=servidor.serve_forever,daemon=True)
        thread.start()
        try:
            yield servidor.server_address[1],mensagens
        finally:
            servidor.shutdown()
            thread.join(timeout=2)


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend',
                   DEFAULT_FROM_EMAIL='loja@example.test',FRONTEND_URL='http://test.local/',PASSWORD_RESET_TIMEOUT=3600)
class RecuperacaoSenhaTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.user=User.objects.create_user(username='reset-client@example.test',email='reset-client@example.test',password='Original!Email2026',first_name='Cliente')
        cls.admin=User.objects.create_user(username='reset-admin@example.test',email='reset-admin@example.test',password='Original!Email2026',is_staff=True,is_superuser=True)
        Funcionario.objects.create(usuario=cls.admin)

    def setUp(self):
        cache.clear()
        self.client=APIClient()
        mail.outbox=[]

    def solicitar(self,email=None,admin=False):
        return self.client.post('/api/v1/accounts/'+('admin/auth/' if admin else 'auth/')+'esqueci-senha/',
                                {'email':email or self.admin.email} if admin else {'identificador':email or self.user.email},format='json')

    def link(self,user=None):
        user=user or self.user
        return {'uid':urlsafe_base64_encode(force_bytes(user.pk)),'token':default_token_generator.make_token(user)}

    def reset(self,link=None,senha='Changed!Email2026'):
        return self.client.post('/api/v1/accounts/auth/redefinir-senha/',{**(link or self.link()),'nova_senha':senha},format='json')

    def test_cliente_recebe_link_correto_texto_e_html(self):
        self.assertEqual(self.solicitar().status_code,200)
        self.assertEqual(len(mail.outbox),1)
        email=mail.outbox[0]
        self.assertEqual(email.to,[self.user.email]);self.assertEqual(parseaddr(email.from_email)[1],'loja@example.test')
        self.assertIn('http://test.local/redefinir-senha/',email.body)
        self.assertNotIn('test.local//',email.body)
        self.assertIn('60 minutos',email.body);self.assertNotIn('Original!Email2026',email.body)
        self.assertEqual(email.alternatives[0].mimetype,'text/html')

    def test_administrador_recebe_link_do_painel(self):
        self.assertEqual(self.solicitar(admin=True).status_code,200)
        self.assertEqual(mail.outbox[0].to,[self.admin.email])
        self.assertIn('/admin/redefinir-senha/',mail.outbox[0].body)

    def test_destinatarios_de_dominios_diferentes(self):
        for dominio in ('gmail.com','outlook.com','empresa.example'):
            User.objects.filter(pk=self.user.pk).update(email='cliente@'+dominio)
            self.assertEqual(self.solicitar('cliente@'+dominio).status_code,200)
            self.assertEqual(mail.outbox[-1].to,['cliente@'+dominio])
            self.assertEqual(parseaddr(mail.outbox[-1].from_email)[1],'loja@example.test')

    def test_ausente_nao_revela_cadastro(self):
        conhecido=self.solicitar();mail.outbox=[]
        ausente=self.solicitar('ausente@example.test')
        self.assertEqual(ausente.status_code,200);self.assertEqual(ausente.data,conhecido.data)
        self.assertEqual(mail.outbox,[])

    def test_endpoint_admin_nao_envia_para_cliente(self):
        self.assertEqual(self.solicitar(self.user.email,admin=True).status_code,200)
        self.assertEqual(mail.outbox,[])

    def test_contas_inativas_nao_recebem_link(self):
        User.objects.filter(pk=self.user.pk).update(is_active=False)
        Funcionario.objects.filter(usuario=self.admin).update(ativo=False)
        self.assertEqual(self.solicitar().status_code,200)
        self.assertEqual(self.solicitar(admin=True).status_code,200)
        self.assertEqual(mail.outbox,[])

    def test_email_altera_senha_e_link_nao_pode_ser_reutilizado(self):
        self.solicitar()
        match=re.search(r'/redefinir-senha/([^/\s]+)/([^/\s]+)',mail.outbox[0].body)
        link={'uid':match[1],'token':match[2]}
        self.assertEqual(self.reset(link).status_code,204)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password('Changed!Email2026'))
        self.assertFalse(self.user.check_password('Original!Email2026'))
        segundo=self.reset(link,senha='Another!Email2026')
        self.assertEqual(segundo.status_code,400);self.assertEqual(segundo.data['code'],'link_invalido')

    def test_link_expirado_ou_adulterado_recusado(self):
        with patch.object(default_token_generator,'_now',return_value=datetime.now()-timedelta(hours=2)):
            link=self.link()
        self.assertEqual(self.reset(link).status_code,400)
        link=self.link();link['token']+='alterado'
        self.assertEqual(self.reset(link).status_code,400)
        self.assertEqual(self.reset({'uid':'!invalido!','token':'x'}).status_code,400)

    def test_senha_fraca_nao_invalida_link(self):
        link=self.link()
        resposta=self.reset(link,senha='12345678')
        self.assertEqual(resposta.status_code,400)
        self.assertIn('nova_senha',resposta.data);self.assertNotIn('code',resposta.data)
        self.assertEqual(self.reset(link).status_code,204)

    def test_senha_parecida_com_usuario_recusada(self):
        link=self.link()
        resposta=self.reset(link,senha=self.user.email)
        self.assertEqual(resposta.status_code,400);self.assertIn('nova_senha',resposta.data)
        self.assertEqual(self.reset(link).status_code,204)

    def test_conta_desativada_nao_redefine_senha(self):
        link=self.link();User.objects.filter(pk=self.user.pk).update(is_active=False)
        self.assertEqual(self.reset(link).status_code,400)

    @override_settings(EMAIL_BACKEND='django.core.mail.backends.console.EmailBackend')
    def test_console_informa_indisponibilidade_em_vez_de_fingir_envio(self):
        for email in (self.user.email,'ausente@example.test'):
            self.assertEqual(self.solicitar(email).status_code,503)
        self.assertEqual(mail.outbox,[])

    @override_settings(EMAIL_BACKEND='django.core.mail.backends.smtp.EmailBackend',EMAIL_HOST='127.0.0.1',EMAIL_HOST_USER='',EMAIL_HOST_PASSWORD='')
    def test_falha_smtp_nao_expoe_credencial_ou_cadastro(self):
        with patch('django.core.mail.backends.smtp.EmailBackend.open',side_effect=SMTPAuthenticationError(535,b'credencial-secreta')):
            with self.assertLogs('apps.accounts.emailing',level='WARNING') as logs:
                for email in (self.user.email,'ausente@example.test'):
                    resposta=self.solicitar(email)
                    self.assertEqual(resposta.status_code,503)
                    self.assertNotIn('credencial-secreta',str(resposta.data))
            self.assertNotIn('credencial-secreta','\n'.join(logs.output))

    @override_settings(EMAIL_BACKEND='django.core.mail.backends.smtp.EmailBackend',EMAIL_HOST='127.0.0.1',EMAIL_HOST_USER='remetente@example.test',EMAIL_HOST_PASSWORD='')
    def test_credencial_incompleta_recusada_sem_conexao_externa(self):
        with patch('django.core.mail.backends.smtp.EmailBackend.open') as abrir:
            self.assertEqual(self.solicitar().status_code,503)
            abrir.assert_not_called()

    def test_zero_mensagens_enviadas_nao_retorna_sucesso(self):
        with patch('django.core.mail.backends.locmem.EmailBackend.send_messages',return_value=0):
            self.assertEqual(self.solicitar().status_code,503)

    def test_recusa_do_servidor_nao_e_ocultada(self):
        with patch('django.core.mail.backends.locmem.EmailBackend.send_messages',side_effect=SMTPRecipientsRefused({'destino':(550,b'rejeitado')})):
            self.assertEqual(self.solicitar().status_code,503)

    def test_redefinir_encerra_sessoes_anteriores_do_admin(self):
        nativo=Client();nativo.force_login(self.admin)
        r=self.client.post('/api/v1/accounts/admin/auth/login/',{'email':self.admin.email,'senha':'Original!Email2026'},format='json')
        self.assertEqual(r.status_code,200);cookies=copy.deepcopy(self.client.cookies)
        self.assertEqual(self.reset(self.link(self.admin)).status_code,204)
        antigo=APIClient();antigo.cookies=cookies
        self.assertEqual(antigo.get('/api/v1/accounts/admin/auth/me/').status_code,401)
        self.assertEqual(antigo.post('/api/v1/accounts/admin/auth/refresh/').status_code,401)
        self.assertEqual(nativo.get('/admin/').status_code,302)

    def test_transporte_smtp_entrega_email_multipart_real_no_loopback(self):
        with smtp_local() as (porta,mensagens):
            with override_settings(EMAIL_BACKEND='django.core.mail.backends.smtp.EmailBackend',EMAIL_HOST='127.0.0.1',EMAIL_PORT=porta,
                                   EMAIL_HOST_USER='',EMAIL_HOST_PASSWORD='',EMAIL_USE_TLS=False,EMAIL_USE_SSL=False,EMAIL_TIMEOUT=3):
                self.assertEqual(self.solicitar().status_code,200)
                self.assertEqual(self.solicitar(admin=True).status_code,200)
        self.assertEqual(len(mensagens),2)
        for dados, usuario, caminho in zip(mensagens, (self.user, self.admin), ('/redefinir-senha/', '/admin/redefinir-senha/')):
            mensagem=message_from_bytes(dados);self.assertTrue(mensagem.is_multipart())
            self.assertEqual(mensagem['To'],usuario.email)
            partes={p.get_content_type():p.get_payload(decode=True).decode('utf-8') for p in mensagem.walk() if not p.is_multipart()}
            self.assertIn(caminho,partes['text/plain']);self.assertIn('Redefinir minha senha',partes['text/html'])

    def test_comando_de_diagnostico_sem_envio_e_com_envio_explicito(self):
        call_command('validar_email',stdout=io.StringIO());self.assertEqual(mail.outbox,[])
        call_command('validar_email',destinatario='teste@example.test',stdout=io.StringIO());self.assertEqual(len(mail.outbox),1)
