from django.core.management.base import BaseCommand
from django.utils import timezone
from apps.backups.agendamento import exclusao_backup, aplicar_retencao, proximo_horario
from apps.backups.models import Backup, ConfiguracaoBackup
from apps.backups.services import _criar_backup


class Command(BaseCommand):
    help = 'Cria uma cópia automática inicial preservando o horário escolhido no instalador.'

    def handle(self, *args, **options):
        with exclusao_backup():
            config = ConfiguracaoBackup.carregar()
            if not config.ultimo_sucesso:
                _criar_backup(None, Backup.Tipo.AUTOMATICO)
                aplicar_retencao(config.retencao_quantidade)
                config.ultimo_sucesso = timezone.now()
            config.ultimo_erro = ''
            config.ultima_verificacao = timezone.now()
            config.proxima_execucao = proximo_horario(config)
            config.save()
        self.stdout.write('Cópia inicial verificada; horário escolhido preservado.')
