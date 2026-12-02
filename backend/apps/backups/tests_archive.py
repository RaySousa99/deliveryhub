import hashlib
import io
import json
import zipfile
import tempfile
from pathlib import Path
from unittest.mock import patch
from django.core.management import call_command
from django.core.management.base import CommandError

from django.conf import settings
from django.test import TransactionTestCase, override_settings
from apps.accounts.models import User
from .services import criar_backup, restaurar_backup, RestauracaoError


class PacoteBackupTests(TransactionTestCase):
    def setUp(self):
        self.pasta = tempfile.TemporaryDirectory()
        self.addCleanup(self.pasta.cleanup)
        raiz = Path(self.pasta.name)
        override = override_settings(BACKUP_ROOT=raiz/'backups', MEDIA_ROOT=raiz/'media', PRIVATE_ROOT=raiz/'documentos')
        override.enable()
        self.addCleanup(override.disable)
        self.admin = User.objects.create_user(username='backup-owner', is_staff=True, is_superuser=True)

    def test_uploads_publicos_e_privados_restaurados(self):
        imagem = Path(settings.MEDIA_ROOT) / 'produtos/foto.png'
        documento = Path(settings.PRIVATE_ROOT) / 'despesas/comprovante.pdf'
        for arquivo in (imagem, documento):
            arquivo.parent.mkdir(parents=True, exist_ok=True)
            arquivo.write_bytes(b'original-' + arquivo.suffix.encode())
        backup = criar_backup(self.admin)
        imagem.write_bytes(b'alterada')
        documento.unlink()
        with backup.arquivo.open('rb') as arquivo:
            restaurar_backup(arquivo)
        self.assertEqual(imagem.read_bytes(), b'original-.png')
        self.assertEqual(documento.read_bytes(), b'original-.pdf')

    def pacote(self, arquivos, adulterar=False):
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, 'w') as pacote:
            manifest = {'version': 1, 'files': {}}
            for nome, dados in arquivos.items():
                pacote.writestr(nome, dados)
                manifest['files'][nome] = hashlib.sha256(dados).hexdigest()
            if adulterar:
                manifest['files']['dados.json'] = '0' * 64
            pacote.writestr('manifest.json', json.dumps(manifest))
        buffer.seek(0)
        return buffer

    def test_rejeita_traversal_e_integridade_invalida(self):
        for nome in ('../fora', '/absoluto', 'media/../../fora', 'media/a\\b', 'documentos/C:fora', 'media/backups/outro.zip'):
            with self.subTest(nome=nome), self.assertRaises(RestauracaoError):
                restaurar_backup(self.pacote({'dados.json': b'[]', nome: b'conteudo'}))
        with self.assertRaises(RestauracaoError):
            restaurar_backup(self.pacote({'dados.json': b'[]'}, adulterar=True))

    def test_json_legado_continua_funcionando(self):
        restaurar_backup(io.BytesIO(b'[]'))

    def test_falha_nos_arquivos_desfaz_dados_e_uploads(self):
        from apps.store.models import ConfiguracaoLoja
        from .archive import instalar_arquivos
        loja = ConfiguracaoLoja.objects.create(nome_empresa='Original')
        imagem = Path(settings.MEDIA_ROOT) / 'foto.png'
        imagem.parent.mkdir(parents=True, exist_ok=True)
        imagem.write_bytes(b'original')
        backup = criar_backup(self.admin)
        loja.nome_empresa = 'Atual'; loja.save()
        imagem.write_bytes(b'atual')
        def falhar(*args):
            instalar_arquivos(*args)
            raise OSError('Falha simulada')
        with patch('apps.backups.archive.instalar_arquivos', side_effect=falhar):
            with backup.arquivo.open('rb') as arquivo, self.assertRaises(RestauracaoError):
                restaurar_backup(arquivo)
        loja.refresh_from_db()
        self.assertEqual(loja.nome_empresa, 'Atual')
        self.assertEqual(imagem.read_bytes(), b'atual')

    def test_rejeita_configuracao_smtp_em_json(self):
        with self.assertRaises(RestauracaoError):
            restaurar_backup(io.BytesIO(b'[{"model":"accounts.configuracaoemail","pk":1,"fields":{}}]'))

    def test_copia_externa_com_checksum_e_repeticao_segura(self):
        backup = criar_backup(self.admin)
        destino = Path(self.pasta.name) / 'externo'
        destino.mkdir()
        with patch.dict('os.environ', {'BACKUP_EXTERNAL_ROOT': str(destino)}):
            for _ in range(2):
                call_command('copiar_backups_externos', stdout=io.StringIO())
        copia = destino / Path(backup.arquivo.name).name
        self.assertEqual(hashlib.sha256(copia.read_bytes()).hexdigest(), backup.sha256)
        self.assertEqual(len(list(destino.iterdir())), 1)

    def test_copia_externa_recusa_destino_publico(self):
        with patch.dict('os.environ', {'BACKUP_EXTERNAL_ROOT': str(settings.MEDIA_ROOT)}):
            with self.assertRaises(CommandError):
                call_command('copiar_backups_externos', stdout=io.StringIO())
