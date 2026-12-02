import logging
import signal
import threading
from django.core.management.base import BaseCommand
from django.db import close_old_connections
from apps.backups.agendamento import verificar_agenda


class Command(BaseCommand):
    help = 'Verifica backups pendentes a cada 30 segundos. --once serve para cron.'

    def add_arguments(self, parser):
        parser.add_argument('--once', action='store_true')

    def handle(self, *args, **options):
        parar = threading.Event()
        if not options['once']:
            for sig in (signal.SIGINT, signal.SIGTERM):
                signal.signal(sig, lambda *_: parar.set())
            self.stdout.write('Agendador de backups iniciado (intervalo: 30 segundos).')
        while True:
            close_old_connections()
            try:
                backup = verificar_agenda()
                if backup:
                    self.stdout.write(self.style.SUCCESS(f'Backup automático criado: {backup.pk}'))
            except Exception:
                if options['once']:
                    raise
                logging.getLogger(__name__).exception('Falha na verificação da agenda')
            finally:
                close_old_connections()
            if options['once'] or parar.wait(30):
                break
