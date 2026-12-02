import json
import re
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone
from config.release import RELEASE_FILE


class Command(BaseCommand):
    help = 'Registra versão e instante desta atualização. Reinicie a API depois de executar.'

    def add_arguments(self, parser):
        parser.add_argument('versao')

    def handle(self, *args, **options):
        versao = options['versao']
        if not re.fullmatch(r'[0-9]+\.[0-9]+\.[0-9]+', versao):
            raise CommandError('Informe a versão no formato 1.1.0.')
        conteudo = {'version': versao, 'updated_at': timezone.now().isoformat()}
        temporario = RELEASE_FILE.with_suffix('.tmp')
        temporario.write_text(json.dumps(conteudo, indent=2) + '\n', encoding='utf-8')
        temporario.replace(RELEASE_FILE)
        self.stdout.write(self.style.SUCCESS(f'Versão {versao} registrada. Reinicie a API para aplicar.'))
