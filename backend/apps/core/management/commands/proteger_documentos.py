import hashlib
import shutil
from pathlib import Path
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = 'Preserva anexos financeiros em armazenamento privado, verificando cada cópia.'

    def handle(self, *args, **options):
        origem_raiz = (Path(settings.MEDIA_ROOT) / 'despesas').resolve()
        destino_raiz = Path(settings.PRIVATE_ROOT).resolve()
        media = Path(settings.MEDIA_ROOT).resolve()
        if destino_raiz == media or media in destino_raiz.parents:
            raise CommandError('PRIVATE_ROOT deve ficar fora da mídia pública.')
        total = 0
        for item in origem_raiz.rglob('*'):
            if not item.is_file():
                continue
            origem = item.resolve()
            destino = (destino_raiz / 'despesas' / item.relative_to(origem_raiz)).resolve()
            if origem_raiz not in origem.parents or destino_raiz not in destino.parents:
                raise CommandError('Caminho de documento fora das pastas permitidas.')
            with origem.open('rb') as arquivo:
                checksum = hashlib.file_digest(arquivo, 'sha256').digest()
            destino.parent.mkdir(parents=True, exist_ok=True)
            if not destino.exists():
                shutil.copyfile(origem, destino)
            with destino.open('rb') as arquivo:
                if hashlib.file_digest(arquivo, 'sha256').digest() != checksum:
                    raise CommandError('Cópia diferente do original; arquivo original preservado.')
            origem.unlink()
            total += 1
        self.stdout.write(f'Documentos preservados em pasta privada: {total}.')
