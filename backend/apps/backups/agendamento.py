"""Agendador sem Redis: um processo chama verificar_agenda a cada 30 segundos."""
import logging
from contextlib import contextmanager
from datetime import datetime, timedelta
from django.db import connection
from django.utils import timezone
from .models import Backup, ConfiguracaoBackup

logger = logging.getLogger(__name__)
CHAVE_LOCK = 1145586242


class BackupEmAndamento(Exception):
    pass


@contextmanager
def exclusao_backup():
    # O PostgreSQL libera o bloqueio inclusive se o processo morrer. Protege
    # execuções manuais, automáticas e múltiplos workers no mesmo banco.
    with connection.cursor() as cursor:
        cursor.execute('SELECT pg_try_advisory_lock(%s)', [CHAVE_LOCK])
        adquirido = cursor.fetchone()[0]
    if not adquirido:
        raise BackupEmAndamento('Já existe um backup ou restauração em andamento. Aguarde.')
    try:
        yield
    finally:
        with connection.cursor() as cursor:
            cursor.execute('SELECT pg_advisory_unlock(%s)', [CHAVE_LOCK])


def proximo_horario(config, depois=None):
    agora = timezone.localtime(depois or timezone.now())
    data = agora.date()
    if config.automatico_frequencia == ConfiguracaoBackup.Frequencia.SEMANAL:
        data += timedelta(days=(config.automatico_dia_semana - data.weekday()) % 7)
    proximo = timezone.make_aware(datetime.combine(data, config.automatico_horario))
    if proximo <= agora:
        proximo += timedelta(days=7 if config.automatico_frequencia == ConfiguracaoBackup.Frequencia.SEMANAL else 1)
    return proximo


def aplicar_retencao(quantidade):
    # Remove somente arquivos automáticos excedentes. Manuais e o histórico ficam.
    antigos = Backup.objects.filter(tipo=Backup.Tipo.AUTOMATICO, expirado_em__isnull=True).order_by('-criado_em', '-pk')[quantidade:]
    for backup in antigos:
        backup.arquivo.delete(save=False)
        Backup.objects.filter(pk=backup.pk).update(expirado_em=timezone.now())


def verificar_agenda(agora=None):
    from .services import _criar_backup
    agora = agora or timezone.now()
    try:
        with exclusao_backup():
            config = ConfiguracaoBackup.carregar()
            ConfiguracaoBackup.objects.filter(pk=1).update(ultima_verificacao=agora)
            if not config.automatico_ativo:
                return None
            if config.proxima_execucao is None:
                ConfiguracaoBackup.objects.filter(pk=1).update(proxima_execucao=proximo_horario(config, agora))
                return None
            if config.proxima_execucao > agora:
                return None
            # Falhas recebem nova tentativa após 15 minutos, sem loop a cada tick.
            if config.ultimo_erro and config.ultima_tentativa and agora - config.ultima_tentativa < timedelta(minutes=15):
                return None
            ConfiguracaoBackup.objects.filter(pk=1).update(ultima_tentativa=agora)
            try:
                backup = _criar_backup(None, Backup.Tipo.AUTOMATICO)
            except Exception:
                logger.exception('Falha ao gerar backup automático')
                ConfiguracaoBackup.objects.filter(pk=1).update(ultimo_erro='Não foi possível criar o arquivo. Verifique espaço em disco e permissões. Nova tentativa em 15 minutos.')
                return None
            erro = ''
            try:
                aplicar_retencao(config.retencao_quantidade)
            except OSError:
                logger.exception('Backup criado, mas a retenção não pôde ser aplicada')
                erro = 'Backup criado. Não foi possível remover arquivos automáticos antigos; verifique as permissões.'
            # A configuração pode ter sido alterada pelo painel durante a cópia.
            config.refresh_from_db()
            ConfiguracaoBackup.objects.filter(pk=1).update(
                ultimo_sucesso=timezone.now(), ultimo_erro=erro,
                proxima_execucao=proximo_horario(config, timezone.now()) if config.automatico_ativo else None,
            )
            return backup
    except BackupEmAndamento:
        return None
