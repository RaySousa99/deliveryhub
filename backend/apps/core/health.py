"""Sinal de saúde sem dados de clientes, credenciais ou caminhos privados."""
import shutil
from datetime import timedelta
from pathlib import Path
from django.conf import settings
from django.core.cache import cache
from django.db import connection
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.http import require_safe


def verificar_operacao():
    from apps.backups.models import ConfiguracaoBackup
    problemas = []
    try:
        with connection.cursor() as cursor:
            cursor.execute('SELECT 1')
            cursor.fetchone()
        config = ConfiguracaoBackup.objects.filter(pk=1).first()
        agora = timezone.now()
        if not config or not config.automatico_ativo:
            problemas.append('Backup automático desativado.')
        elif not config.ultima_verificacao or agora - config.ultima_verificacao > timedelta(minutes=3):
            problemas.append('Agendador de backup sem sinal recente.')
        if config and config.automatico_ativo:
            if config.ultimo_erro:
                problemas.append('Falha registrada no backup automático.')
            limite = timedelta(days=8 if config.automatico_frequencia == 'semanal' else 2)
            if not config.ultimo_sucesso or agora - config.ultimo_sucesso > limite:
                problemas.append('Backup automático ausente ou antigo.')
        cache.set('deliveryhub-health', 'ok', 30)
        if cache.get('deliveryhub-health') != 'ok':
            problemas.append('Cache indisponível.')
    except Exception:
        problemas.append('Banco ou cache indisponível.')
    try:
        pasta = Path(settings.BACKUP_ROOT).resolve()
        while not pasta.exists():
            pasta = pasta.parent
        disco = shutil.disk_usage(pasta)
        if disco.free < max(512 * 1024**2, disco.total // 20):
            problemas.append('Pouco espaço livre em disco (mínimo 512 MB e 5%).')
    except OSError:
        problemas.append('Não foi possível verificar o disco.')
    return problemas


@require_safe
def saude(request):
    problemas = verificar_operacao()
    response = JsonResponse({'status': 'atencao' if problemas else 'ok'}, status=503 if problemas else 200)
    response['Cache-Control'] = 'no-store'
    return response
