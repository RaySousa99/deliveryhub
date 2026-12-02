import hashlib
import io
import json
import zipfile
import tempfile
from datetime import datetime, time, timedelta
from pathlib import Path
from unittest.mock import patch
from zoneinfo import ZoneInfo
from django.core.files.base import ContentFile
from django.core.management import call_command
from django.db import connection
from django.test import TransactionTestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient
from apps.accounts.models import User
from apps.store.models import ConfiguracaoLoja
from .models import Backup, ConfiguracaoBackup
from .services import criar_backup, restaurar_backup, RestauracaoError
from .agendamento import verificar_agenda, proximo_horario, exclusao_backup, BackupEmAndamento


class BackupTests(TransactionTestCase):
    def setUp(self):
        self.pasta = tempfile.TemporaryDirectory()
        self.addCleanup(self.pasta.cleanup)
        self.override = override_settings(BACKUP_ROOT=Path(self.pasta.name)/'privado', PRIVATE_ROOT=Path(self.pasta.name)/'documentos', MEDIA_ROOT=Path(self.pasta.name)/'media')
        self.override.enable(); self.addCleanup(self.override.disable)
        self.admin = User.objects.create_user(username='backup-admin', password='Audit!Password2026', is_staff=True,is_superuser=True)
        self.client = APIClient(); self.client.force_authenticate(self.admin)
        self.config = ConfiguracaoBackup.carregar()
        self.agora = timezone.now()

    def ativar_vencido(self):
        self.config.automatico_ativo = True
        self.config.proxima_execucao = self.agora - timedelta(days=3)
        self.config.save()

    def test_diario_antes_e_depois_do_horario(self):
        tz = ZoneInfo('America/Sao_Paulo')
        antes = datetime(2026,10,17,2,59,tzinfo=tz)
        self.assertEqual(proximo_horario(self.config, antes).hour,3)
        self.assertEqual(proximo_horario(self.config, antes).day,17)
        self.assertEqual(proximo_horario(self.config, antes+timedelta(minutes=1)).day,18)

    def test_semanal(self):
        self.config.automatico_frequencia='semanal';self.config.automatico_dia_semana=6
        proximo=proximo_horario(self.config,datetime(2026,10,17,8,tzinfo=ZoneInfo('America/Sao_Paulo')))
        self.assertEqual(proximo.weekday(),6);self.assertEqual(proximo.day,18)

    def test_desativado_so_registra_heartbeat(self):
        self.assertIsNone(verificar_agenda(self.agora))
        self.config.refresh_from_db();self.assertEqual(self.config.ultima_verificacao,self.agora)
        self.assertFalse(Backup.objects.exists())

    def test_vencido_executa_uma_vez_e_reagenda(self):
        self.ativar_vencido()
        backup=verificar_agenda(self.agora)
        self.assertEqual(backup.tipo,'automatico');self.assertIsNone(backup.criado_por)
        self.config.refresh_from_db();self.assertGreater(self.config.proxima_execucao,self.agora)
        self.assertIsNotNone(self.config.ultimo_sucesso)
        self.assertIsNone(verificar_agenda(self.agora));self.assertEqual(Backup.objects.count(),1)

    def test_falha_nao_registra_sucesso_e_tenta_novamente(self):
        self.ativar_vencido()
        with patch('apps.backups.services._criar_backup',side_effect=OSError('sem espaço')) as gerar, self.assertLogs('apps.backups.agendamento',level='ERROR'):
            verificar_agenda(self.agora);verificar_agenda(self.agora+timedelta(minutes=1))
            self.assertEqual(gerar.call_count,1)
        self.config.refresh_from_db();self.assertTrue(self.config.ultimo_erro);self.assertIsNone(self.config.ultimo_sucesso)
        self.assertIsNotNone(verificar_agenda(self.agora+timedelta(minutes=16)))
        self.config.refresh_from_db();self.assertFalse(self.config.ultimo_erro)

    def test_retencao_preserva_manual_e_mais_recentes(self):
        manual=criar_backup(self.admin)
        antigos=[criar_backup(None,'automatico') for _ in range(3)]
        self.config.retencao_quantidade=2;self.ativar_vencido()
        novo=verificar_agenda(self.agora)
        self.assertTrue(Path(manual.arquivo.path).exists())
        self.assertFalse(Path(antigos[0].arquivo.path).exists());self.assertFalse(Path(antigos[1].arquivo.path).exists())
        self.assertTrue(Path(antigos[2].arquivo.path).exists());self.assertTrue(Path(novo.arquivo.path).exists())
        self.assertEqual(Backup.objects.filter(expirado_em__isnull=False).count(),2)
        self.assertEqual(self.client.get(f'/api/v1/admin/backups/backups/{antigos[0].pk}/download/').status_code,410)

    def test_arquivo_privado_valido_com_checksum(self):
        ConfiguracaoLoja.objects.create(nome_empresa='Loja de backup')
        backup=criar_backup(self.admin)
        dados=Path(backup.arquivo.path).read_bytes()
        self.assertEqual(hashlib.sha256(dados).hexdigest(),backup.sha256)
        self.assertEqual(len(dados),backup.tamanho_bytes)
        modelos={item['model'] for item in json.loads(zipfile.ZipFile(io.BytesIO(dados)).read('dados.json'))}
        self.assertIn('store.configuracaoloja',modelos)
        self.assertNotIn('backups.backup',modelos);self.assertNotIn('backups.configuracaobackup',modelos)
        with self.assertRaises(ValueError):_ = backup.arquivo.url
        self.assertNotIn('/media/',self.client.get('/api/v1/admin/backups/backups/').data['results'][0]['arquivo'])

    def test_restauracao_dos_dados_em_base_de_teste(self):
        loja=ConfiguracaoLoja.objects.create(nome_empresa='Antes')
        backup=criar_backup(self.admin)
        ConfiguracaoLoja.objects.filter(pk=loja.pk).update(nome_empresa='Depois')
        with backup.arquivo.open('rb') as arquivo:restaurar_backup(arquivo)
        loja.refresh_from_db();self.assertEqual(loja.nome_empresa,'Antes')

    def test_json_invalido_nao_restaura(self):
        with self.assertRaises(RestauracaoError):restaurar_backup(io.BytesIO(b'{"nao":"fixture"}'))

    def test_download_exige_admin(self):
        backup=criar_backup(self.admin)
        response=self.client.get(f'/api/v1/admin/backups/backups/{backup.pk}/download/')
        self.assertEqual(response.status_code,200);self.assertEqual(response['Cache-Control'],'no-store');response.close()
        self.client.force_authenticate(None)
        self.assertIn(self.client.get(f'/api/v1/admin/backups/backups/{backup.pk}/download/').status_code,(401,403))

    def test_arquivo_ausente_retorna_404(self):
        backup=criar_backup(self.admin);Path(backup.arquivo.path).unlink()
        self.assertEqual(self.client.get(f'/api/v1/admin/backups/backups/{backup.pk}/download/').status_code,404)

    def test_configuracao_e_validacoes(self):
        url='/api/v1/admin/backups/configuracao/'
        r=self.client.patch(url,{'automatico_ativo':True,'automatico_horario':'04:15','retencao_quantidade':14},format='json')
        self.assertEqual(r.status_code,200,str(r.data));self.assertIsNotNone(r.data['proxima_execucao'])
        self.assertFalse(r.data['agendador_online'])
        for dados in ({'retencao_quantidade':1},{'retencao_quantidade':91},{'automatico_dia_semana':7},{'automatico_horario':'25:00'},{'automatico_horario':'03:00:10'}):
            self.assertEqual(self.client.patch(url,dados,format='json').status_code,400)
        r=self.client.patch(url,{'automatico_ativo':False},format='json')
        self.assertIsNone(r.data['proxima_execucao'])

    def test_worker_online_e_offline(self):
        url='/api/v1/admin/backups/configuracao/'
        verificar_agenda()
        self.assertTrue(self.client.get(url).data['agendador_online'])
        ConfiguracaoBackup.objects.update(ultima_verificacao=timezone.now()-timedelta(minutes=5))
        self.assertFalse(self.client.get(url).data['agendador_online'])

    def test_bloqueio_entre_processos(self):
        outra=connection.copy()
        try:
            with exclusao_backup(), outra.cursor() as cursor:
                cursor.execute('SELECT pg_try_advisory_lock(%s)',[1145586242])
                self.assertFalse(cursor.fetchone()[0])
            with outra.cursor() as cursor:
                cursor.execute('SELECT pg_try_advisory_lock(%s)',[1145586242]);self.assertTrue(cursor.fetchone()[0])
                with self.assertRaises(BackupEmAndamento):criar_backup(self.admin)
                cursor.execute('SELECT pg_advisory_unlock(%s)',[1145586242])
        finally:outra.close()

    def test_transfere_backups_publicos_sem_perder_conteudo(self):
        from django.conf import settings
        origem=Path(settings.MEDIA_ROOT)/'backups'/'antigo.json';origem.parent.mkdir(parents=True);origem.write_bytes(b'[]')
        orfao=origem.with_name('backup_sem_registro.json');orfao.write_bytes(b'[{"preservado":true}]')
        backup=Backup.objects.create(arquivo='backups/antigo.json',tamanho_bytes=2)
        call_command('proteger_backups',stdout=io.StringIO())
        self.assertFalse(origem.exists());self.assertEqual(Path(backup.arquivo.path).read_bytes(),b'[]')
        backup.refresh_from_db();self.assertEqual(backup.sha256,hashlib.sha256(b'[]').hexdigest())
        self.assertFalse(orfao.exists())
        self.assertEqual((Path(settings.BACKUP_ROOT)/'backups'/'recuperados'/orfao.name).read_bytes(),b'[{"preservado":true}]')

    def test_disco_versao_e_datas_reais(self):
        from apps.dashboard.services import info_sistema
        from config.release import RELEASE
        info=info_sistema()
        self.assertEqual(info['versao'],RELEASE['version']);self.assertEqual(info['ultima_atualizacao'],RELEASE['updated_at'])
        self.assertGreater(info['disco']['total_bytes'],0)
        self.assertEqual(info['disco']['usado_bytes']+info['disco']['livre_bytes'],info['disco']['total_bytes'])
        self.assertIsNone(info['ultimo_backup'])
        backup=criar_backup(self.admin)
        self.assertEqual(info_sistema()['ultimo_backup'],backup.criado_em)

    def test_disco_indisponivel_nao_inventa_valor(self):
        from apps.dashboard.services import info_sistema
        with patch('apps.dashboard.services.shutil.disk_usage',side_effect=OSError()):
            info=info_sistema();self.assertIsNone(info['disco']);self.assertIsNone(info['espaco_em_disco'])
