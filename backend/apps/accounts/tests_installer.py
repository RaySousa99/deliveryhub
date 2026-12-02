import io
import json
import tempfile
from datetime import time
from pathlib import Path
from unittest.mock import patch
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase, TransactionTestCase, override_settings
from apps.accounts.models import User
from apps.backups.models import Backup, ConfiguracaoBackup
from apps.store.models import ConfiguracaoLoja


class ConfigurarInstalacaoTests(TestCase):
    def setUp(self):
        self.dados = {'nome': 'Marina', 'sobrenome': 'Silva', 'empresa': 'Loja teste',
                      'email': 'proprietaria@example.test', 'senha': 'Forte!Instalacao2026',
                      'backup_horario': '04:15', 'backup_retencao': 8}

    def executar(self, **changes):
        out = io.StringIO()
        with patch('sys.stdin', io.StringIO(json.dumps({**self.dados, **changes}))):
            call_command('configurar_instalacao', stdout=out)
        return json.loads(out.getvalue())

    def test_cria_admin_empresa_e_agenda_sem_expor_senha(self):
        resposta = self.executar()
        usuario = User.objects.get(email=self.dados['email'])
        self.assertTrue(usuario.is_superuser)
        self.assertTrue(usuario.check_password(self.dados['senha']))
        self.assertEqual(ConfiguracaoLoja.carregar().nome_empresa, 'Loja teste')
        agenda = ConfiguracaoBackup.carregar()
        self.assertTrue(agenda.automatico_ativo)
        self.assertEqual(agenda.automatico_horario, time(4, 15))
        self.assertEqual(agenda.retencao_quantidade, 8)
        self.assertNotIn(self.dados['senha'], str(resposta))

    def test_retomada_nao_duplica_nem_troca_senha(self):
        self.executar(); self.executar()
        self.assertEqual(User.objects.filter(is_staff=True).count(), 1)
        with self.assertRaises(CommandError):
            self.executar(senha='Outra!SenhaForte2026')
        self.assertTrue(User.objects.get(email=self.dados['email']).check_password(self.dados['senha']))

    def test_nao_assume_loja_existente(self):
        User.objects.create_user(username='outro', email='outro@example.test', password='Outra!Senha2026', is_staff=True, is_superuser=True)
        with self.assertRaises(CommandError): self.executar()
        self.assertEqual(User.objects.count(), 1)

    def test_agenda_invalida_nao_cria_administrador(self):
        with self.assertRaises(CommandError): self.executar(backup_horario='99:00')
        self.assertFalse(User.objects.exists())

    def test_senha_fraca_recusada_sem_publicar(self):
        with self.assertRaises(CommandError): self.executar(senha='123456789012')
        self.assertFalse(User.objects.exists())

    def test_falha_smtp_nao_impede_acesso_ao_painel(self):
        with patch('apps.accounts.email_configuration.salvar_configuracao', side_effect=OSError('simulado')):
            resposta = self.executar(remetente='loja@gmail.com', senha_aplicativo='abcdefghijklmnop')
        self.assertFalse(resposta['email_configurado'])
        self.assertTrue(User.objects.get(email=self.dados['email']).is_superuser)


class BackupInicialInstaladorTests(TransactionTestCase):
    def test_cria_uma_copia_e_preserva_horario_da_tela(self):
        with tempfile.TemporaryDirectory() as pasta:
            raiz = Path(pasta)
            with override_settings(BACKUP_ROOT=raiz/'backups', MEDIA_ROOT=raiz/'media', PRIVATE_ROOT=raiz/'documentos'):
                config = ConfiguracaoBackup.carregar()
                config.automatico_ativo = True
                config.automatico_horario = time(5, 30)
                config.save()
                for _ in range(2): call_command('criar_backup_inicial', stdout=io.StringIO())
                config.refresh_from_db()
                self.assertEqual(config.automatico_horario, time(5, 30))
                self.assertIsNotNone(config.ultimo_sucesso)
                self.assertEqual(Backup.objects.count(), 1)
