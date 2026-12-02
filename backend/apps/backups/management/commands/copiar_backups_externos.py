import hashlib
import os
import shutil
import tempfile
from pathlib import Path
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from apps.backups.models import Backup


class Command(BaseCommand):
    help = 'Copia até 14 backups recentes para um diretório privado externo, sem apagar cópias.'

    def add_arguments(self, parser):
        parser.add_argument('--opcional', action='store_true')

    def handle(self, *args, **options):
        destino_config = os.environ.get('BACKUP_EXTERNAL_ROOT', '').strip()
        if not destino_config:
            if options['opcional']:
                self.stdout.write('Cópia externa ainda não configurada.')
                return
            raise CommandError('Configure BACKUP_EXTERNAL_ROOT para uma pasta privada externa.')
        destino = Path(destino_config).resolve()
        for proibido in (settings.MEDIA_ROOT, settings.BACKUP_ROOT, settings.PRIVATE_ROOT):
            raiz = Path(proibido).resolve()
            if destino == raiz or raiz in destino.parents or destino in raiz.parents:
                raise CommandError('O destino deve ficar separado das pastas de mídia, documentos e backup local.')
        if not destino.is_dir():
            raise CommandError('Destino externo inexistente: confira se o disco/montagem está conectado.')
        total = 0
        for backup in Backup.objects.filter(expirado_em__isnull=True).order_by('-criado_em')[:14]:
            if not backup.sha256:
                continue
            saida = destino / Path(backup.arquivo.name).name
            if saida.exists():
                with saida.open('rb') as arquivo:
                    if hashlib.file_digest(arquivo, 'sha256').hexdigest() == backup.sha256:
                        continue
            temporario = None
            try:
                with tempfile.NamedTemporaryFile(dir=destino, delete=False) as arquivo:
                    temporario = Path(arquivo.name)
                    with backup.arquivo.open('rb') as origem:
                        shutil.copyfileobj(origem, arquivo)
                with temporario.open('rb') as arquivo:
                    if hashlib.file_digest(arquivo, 'sha256').hexdigest() != backup.sha256:
                        raise CommandError('Integridade inválida; cópia externa anterior preservada.')
                temporario.replace(saida)
                total += 1
            finally:
                if temporario:
                    temporario.unlink(missing_ok=True)
        self.stdout.write(f'Cópias externas verificadas; arquivos transferidos: {total}.')
