import logging
from django.core.management.base import BaseCommand, CommandError
from apps.core.health import verificar_operacao


class Command(BaseCommand):
    help = 'Verifica banco, cache, disco e backups; retorna falha para monitoramento.'

    def handle(self, *args, **options):
        problemas = verificar_operacao()
        if problemas:
            for problema in problemas:
                logging.getLogger(__name__).error(problema)
            raise CommandError('Verificação operacional falhou. Consulte os avisos acima.')
        self.stdout.write(self.style.SUCCESS('Banco, cache, disco e backups operacionais.'))
