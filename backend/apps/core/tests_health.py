from datetime import timedelta
from unittest.mock import patch
from django.test import TestCase
from django.utils import timezone
from apps.backups.models import ConfiguracaoBackup


class OperacaoTests(TestCase):
    def setUp(self):
        agora = timezone.now()
        ConfiguracaoBackup.objects.create(automatico_ativo=True, ultima_verificacao=agora, ultimo_sucesso=agora)

    def test_saude_sem_expor_detalhes(self):
        resposta = self.client.get('/api/v1/saude/')
        self.assertEqual(resposta.status_code, 200)
        self.assertEqual(resposta.json(), {'status': 'ok'})
        self.assertEqual(resposta['Cache-Control'], 'no-store')

    def test_worker_parado_sinaliza_indisponibilidade(self):
        ConfiguracaoBackup.objects.update(ultima_verificacao=timezone.now() - timedelta(minutes=5))
        self.assertEqual(self.client.get('/api/v1/saude/').status_code, 503)

    def test_backup_antigo_desativado_e_disco_cheio(self):
        from .health import verificar_operacao
        ConfiguracaoBackup.objects.update(ultimo_sucesso=timezone.now() - timedelta(days=3))
        self.assertIn('Backup automático ausente ou antigo.', verificar_operacao())
        ConfiguracaoBackup.objects.update(automatico_ativo=False)
        self.assertIn('Backup automático desativado.', verificar_operacao())
        with patch('apps.core.health.shutil.disk_usage') as disco:
            disco.return_value.total = 1024**3
            disco.return_value.free = 1024
            self.assertTrue(any('espaço' in item for item in verificar_operacao()))
