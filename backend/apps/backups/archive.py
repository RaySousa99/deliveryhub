"""Pacote privado de dados e uploads; nunca inclui .env ou credenciais SMTP."""
import hashlib
import json
import os
import shutil
import stat
import tempfile
import zipfile
from pathlib import Path, PurePosixPath

from django.conf import settings

MAX_EXPANDIDO = 2 * 1024**3


def criar_pacote(destino, dados):
    manifest = {'version': 1, 'files': {}}
    tamanho = len(dados)
    with zipfile.ZipFile(destino, 'w', compression=zipfile.ZIP_DEFLATED) as pacote:
        pacote.writestr('dados.json', dados)
        manifest['files']['dados.json'] = hashlib.sha256(dados).hexdigest()
        for prefixo, raiz in raizes().items():
            if not raiz.exists():
                continue
            for caminho in sorted(raiz.rglob('*')):
                if caminho.is_symlink():
                    raise ValueError('Uploads com links simbólicos não são aceitos no backup.')
                if not caminho.is_file():
                    continue
                relativo = caminho.relative_to(raiz)
                # Backups legados nunca devem entrar recursivamente no pacote.
                if prefixo == 'media' and relativo.parts[0] == 'backups':
                    continue
                tamanho += caminho.stat().st_size
                if tamanho > MAX_EXPANDIDO or len(manifest['files']) >= 49998:
                    raise ValueError('Backup excede os limites de restauração do pacote.')
                nome = f'{prefixo}/{relativo.as_posix()}'
                digest = hashlib.sha256()
                with caminho.open('rb') as origem, pacote.open(nome, 'w', force_zip64=True) as saida:
                    while bloco := origem.read(1024 * 1024):
                        digest.update(bloco)
                        saida.write(bloco)
                manifest['files'][nome] = digest.hexdigest()
        pacote.writestr('manifest.json', json.dumps(manifest))


def raizes():
    media = Path(settings.MEDIA_ROOT).resolve()
    privado = Path(settings.PRIVATE_ROOT).resolve()
    if media == privado or media in privado.parents or privado in media.parents:
        raise ValueError('Pastas públicas e privadas devem ser separadas.')
    return {'media': media, 'documentos': privado}


def preparar_pacote(origem, staging):
    """Valida tudo antes de tocar no banco ou nos arquivos do sistema."""
    with zipfile.ZipFile(origem) as pacote:
        entradas = pacote.infolist()
        nomes = [item.filename for item in entradas]
        if len(nomes) != len({nome.casefold() for nome in nomes}) or len(nomes) > 50000:
            raise ValueError('Entradas duplicadas ou em excesso.')
        if sum(item.file_size for item in entradas) > MAX_EXPANDIDO:
            raise ValueError('Pacote excede 2 GB descompactado.')
        for item in entradas:
            nome = item.filename
            partes = PurePosixPath(nome).parts
            if ('\\' in nome or ':' in nome or nome.startswith('/') or '..' in partes
                    or str(PurePosixPath(nome)) != nome or item.is_dir()
                    or stat.S_ISLNK(item.external_attr >> 16)):
                raise ValueError('Caminho inseguro no pacote.')
            if nome not in ('manifest.json', 'dados.json') and (len(partes) < 2 or partes[0] not in raizes()):
                raise ValueError('Arquivo não reconhecido.')
            if nome.startswith('media/backups/'):
                raise ValueError('Backup recursivo não permitido.')
        if 'manifest.json' not in nomes or pacote.getinfo('manifest.json').file_size > 16 * 1024**2:
            raise ValueError('Manifesto ausente ou muito grande.')
        manifest = json.loads(pacote.read('manifest.json'))
        if manifest.get('version') != 1 or set(manifest.get('files', {})) != set(nomes) - {'manifest.json'} or 'dados.json' not in nomes:
            raise ValueError('Manifesto inválido.')
        for nome, esperado in manifest['files'].items():
            destino = staging / nome
            destino.parent.mkdir(parents=True, exist_ok=True)
            digest = hashlib.sha256()
            with pacote.open(nome) as entrada, destino.open('wb') as saida:
                while bloco := entrada.read(1024 * 1024):
                    digest.update(bloco)
                    saida.write(bloco)
            if digest.hexdigest() != esperado:
                raise ValueError('Integridade do pacote inválida.')
    return staging / 'dados.json'


def instalar_arquivos(staging, rollback, alterados):
    for prefixo, raiz in raizes().items():
        pasta = staging / prefixo
        if not pasta.exists():
            continue
        for origem in pasta.rglob('*'):
            if not origem.is_file():
                continue
            relativo = origem.relative_to(pasta)
            destino = raiz / relativo
            if raiz not in destino.resolve().parents or destino.is_symlink():
                raise ValueError('Destino fora da pasta de uploads.')
            anterior = None
            if destino.exists():
                anterior = rollback / prefixo / relativo
                anterior.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(destino, anterior)
            alterados.append((destino, anterior))
            modo = 0o700 if prefixo == 'documentos' else 0o755
            raiz.mkdir(parents=True, exist_ok=True, mode=modo)
            pai = raiz
            for parte in relativo.parts[:-1]:
                pai = pai / parte
                pai.mkdir(exist_ok=True, mode=modo)
            temporario = None
            try:
                with tempfile.NamedTemporaryFile(dir=destino.parent, delete=False) as saida:
                    temporario = Path(saida.name)
                    with origem.open('rb') as entrada:
                        shutil.copyfileobj(entrada, saida)
                    saida.flush()
                    os.fsync(saida.fileno())
                temporario.chmod(0o600 if prefixo == 'documentos' else 0o644)
                temporario.replace(destino)
            finally:
                if temporario:
                    temporario.unlink(missing_ok=True)


def desfazer_arquivos(alterados):
    for destino, anterior in reversed(alterados):
        if anterior is None:
            destino.unlink(missing_ok=True)
        else:
            shutil.copyfile(anterior, destino)
