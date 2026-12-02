from datetime import time
from django.core.management.base import BaseCommand
from django.utils import timezone
from apps.backups.agendamento import proximo_horario, verificar_agenda
from apps.backups.models import ConfiguracaoBackup


class Command(BaseCommand):
    help = 'Ativa backup diário às 03h, retém 14 cópias e cria uma cópia inicial.'

    def handle(self, *args, **options):
        config = ConfiguracaoBackup.carregar()
        config.automatico_ativo = True
        config.automatico_frequencia = 'diario'
        config.automatico_horario = time(3, 0)
        config.retencao_quantidade = 14
        config.proxima_execucao = timezone.now()
        config.ultimo_erro = ''
        config.save()
        verificar_agenda()
        config.refresh_from_db()
        if config.ultimo_erro:
            from django.core.management.base import CommandError
            raise CommandError(config.ultimo_erro)
        self.stdout.write('Backup diário ativo às 03h (America/Sao_Paulo), retenção de 14 cópias.')
