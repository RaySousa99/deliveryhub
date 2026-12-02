import hashlib
import shutil
from pathlib import Path
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from apps.backups.models import Backup


class Command(BaseCommand):
    help = 'Transfere backups antigos da mídia pública para a pasta privada, verificando o conteúdo.'

    def handle(self, *args, **options):
        raiz = (Path(settings.MEDIA_ROOT) / 'backups').resolve()
        privados = Path(settings.BACKUP_ROOT).resolve()
        if privados == Path(settings.MEDIA_ROOT).resolve() or Path(settings.MEDIA_ROOT).resolve() in privados.parents:
            raise CommandError('BACKUP_ROOT deve ficar fora da pasta pública de mídia.')
        movidos = 0
        for backup in Backup.objects.filter(expirado_em__isnull=True):
            origem = (Path(settings.MEDIA_ROOT) / backup.arquivo.name).resolve()
            destino = Path(backup.arquivo.path).resolve()
            if raiz not in origem.parents or privados not in destino.parents:
                raise CommandError('Caminho de backup fora das pastas permitidas.')
            if not origem.is_file() or origem == destino:
                continue
            destino.parent.mkdir(parents=True, exist_ok=True)
            with origem.open('rb') as arquivo:
                checksum = hashlib.file_digest(arquivo, 'sha256').hexdigest()
            if destino.exists():
                with destino.open('rb') as arquivo:
                    if hashlib.file_digest(arquivo, 'sha256').hexdigest() != checksum:
                        raise CommandError('Já existe um arquivo privado com conteúdo diferente; nenhum arquivo foi removido.')
            else:
                shutil.copyfile(origem, destino)
            with destino.open('rb') as arquivo:
                if hashlib.file_digest(arquivo, 'sha256').hexdigest() != checksum:
                    raise CommandError('Falha na verificação da cópia; o arquivo original foi preservado.')
            Backup.objects.filter(pk=backup.pk).update(sha256=checksum)
            origem.unlink()
            movidos += 1
        # Algumas instalações antigas têm arquivos sem registro no histórico.
        # Preservá-los privadamente também evita deixar essas cópias expostas.
        recuperados = 0
        for item in raiz.glob('backup_*.json'):
            origem = item.resolve()
            destino = (privados / 'backups' / 'recuperados' / item.name).resolve()
            if raiz not in origem.parents or privados not in destino.parents:
                raise CommandError('Caminho de backup fora das pastas permitidas.')
            destino.parent.mkdir(parents=True, exist_ok=True)
            with origem.open('rb') as arquivo:
                checksum = hashlib.file_digest(arquivo, 'sha256').hexdigest()
            if not destino.exists():
                shutil.copyfile(origem, destino)
            with destino.open('rb') as arquivo:
                if hashlib.file_digest(arquivo, 'sha256').hexdigest() != checksum:
                    raise CommandError('Arquivo recuperado diferente do original; nenhum original foi removido.')
            origem.unlink()
            recuperados += 1
        self.stdout.write(f'Backups transferidos e verificados: {movidos}.')
        self.stdout.write(f'Arquivos sem histórico preservados na pasta privada recuperados: {recuperados}.')
