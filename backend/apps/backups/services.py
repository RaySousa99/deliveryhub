import io
import json
import tempfile
import hashlib
import zipfile
import logging
from uuid import uuid4
from pathlib import Path

from django.core.files import File
from django.core.management import call_command
from django.db import transaction, connection
from django.utils import timezone

from .models import Backup

EXCLUIR_DO_DUMP = [
    "contenttypes",
    "auth.permission",
    "sessions.session",
    "admin.logentry",
    "token_blacklist.outstandingtoken",
    "token_blacklist.blacklistedtoken",
    "backups.backup",
    "backups.configuracaobackup",
    'accounts.sessaousuario',
    'orders.solicitacaopedido',
    'accounts.configuracaoemail',
]


class RestauracaoError(Exception):
    pass


def criar_backup(usuario, tipo=Backup.Tipo.MANUAL) -> Backup:
    from .agendamento import exclusao_backup
    with exclusao_backup():
        return _criar_backup(usuario, tipo)


def _criar_backup(usuario, tipo) -> Backup:
    buffer = io.StringIO()
    aninhado = connection.in_atomic_block
    with transaction.atomic():
        if connection.vendor == 'postgresql' and not aninhado:
            with connection.cursor() as cursor:
                cursor.execute('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ')
        call_command("dumpdata", exclude=EXCLUIR_DO_DUMP, indent=2, use_base_manager=True, use_natural_foreign_keys=True, stdout=buffer)
    conteudo = buffer.getvalue().encode("utf-8")

    from .archive import criar_pacote
    nome_arquivo = f"backup_{timezone.now():%Y%m%d_%H%M%S}_{uuid4().hex[:8]}.zip"
    with tempfile.TemporaryFile() as pacote:
        criar_pacote(pacote, conteudo)
        pacote.seek(0)
        digest = hashlib.file_digest(pacote, 'sha256').hexdigest()
        pacote.seek(0, 2)
        tamanho = pacote.tell()
        pacote.seek(0)
        backup = Backup(tipo=tipo, criado_por=usuario, tamanho_bytes=tamanho, sha256=digest)
        backup.arquivo.save(nome_arquivo, File(pacote), save=False)
        try:
            backup.save()
        except Exception:
            backup.arquivo.delete(save=False)
            raise
    return backup


def ultimo_backup():
    return Backup.objects.filter(expirado_em__isnull=True).order_by("-criado_em").first()


def restaurar_backup(arquivo) -> None:
    """Reaplica dados e uploads. Mantém compatibilidade com os JSON antigos."""
    from .archive import preparar_pacote, instalar_arquivos, desfazer_arquivos
    from .agendamento import exclusao_backup, BackupEmAndamento
    alterados = []
    with tempfile.TemporaryDirectory(prefix='deliveryhub-restore-') as pasta:
        staging = Path(pasta) / 'staging'
        staging.mkdir()
        entrada = Path(pasta) / 'entrada'
        with entrada.open('wb') as destino:
            import shutil
            shutil.copyfileobj(arquivo, destino)
        try:
            if zipfile.is_zipfile(entrada):
                fixture = preparar_pacote(entrada, staging)
            else:
                fixture = entrada
            dados = json.loads(fixture.read_bytes())
            if not isinstance(dados, list) or any(
                not isinstance(item, dict) or not all(c in item for c in ('model', 'fields'))
                or item['model'] in EXCLUIR_DO_DUMP for item in dados
            ):
                raise ValueError('Dados inválidos ou modelos reservados.')
            # loaddata identifica o serializador pela extensão.
            caminho = Path(pasta) / 'restaurar.json'
            caminho.write_text(json.dumps(dados), encoding='utf-8')
            with exclusao_backup(), transaction.atomic():
                call_command('loaddata', str(caminho), verbosity=0)
                from apps.accounts.models import SessaoUsuario
                from django.contrib.sessions.models import Session
                from apps.orders.models import Pedido, SequenciaPedido
                SessaoUsuario.objects.filter(revogada_em__isnull=True).update(revogada_em=timezone.now())
                Session.objects.all().delete()
                maior = max((int(n) for n in Pedido.objects.values_list('numero', flat=True) if n.isascii() and n.isdigit()), default=0)
                sequencia, _ = SequenciaPedido.objects.select_for_update().get_or_create(pk=1)
                if sequencia.ultimo_numero < maior:
                    sequencia.ultimo_numero = maior
                    sequencia.save(update_fields=['ultimo_numero'])
                instalar_arquivos(staging, Path(pasta) / 'rollback', alterados)
        except BackupEmAndamento:
            raise
        except Exception as exc:
            desfazer_arquivos(alterados)
            logging.getLogger(__name__).exception('Falha ao restaurar backup')
            raise RestauracaoError('Arquivo inválido ou falha na restauração. Confira a integridade, o espaço em disco e a versão do sistema.') from exc
