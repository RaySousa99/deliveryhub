"""Gera o pacote de entrega sem dados da loja, segredos ou dependências locais."""
import argparse
import os
import tempfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ROOT_FILES = {'instalar.sh', 'Leia-me-Primeiro.html', 'Manual-Tecnico.html', 'CONFIGURAR-HOSPEDAGEM.env',
              'Preparar-Pacote.ps1',
              '.env.example', 'LEIA-ME-LOCAL.md', 'iniciar-local.ps1', 'parar-local.ps1',
              'configurar-inicio-automatico.ps1', 'manter-local.ps1', 'configurar-email-gmail.ps1'}
DOCS = {'PUBLICACAO.md', 'BACKUP-E-SISTEMA.md', 'RECUPERACAO-DE-SENHA.md', 'HORARIOS-E-ENTREGA.md', 'PIX-E-NUMERACAO.md', 'architecture.md', 'INSTALADOR.md'}
EXCLUDED = {'.venv', 'venv', 'node_modules', '.next', '__pycache__', 'media', 'private', 'private-documents',
            'staticfiles', 'test-results', 'playwright-report', '.pytest_cache', '.local', '.git'}


def template_safe(path):
    for line in path.read_text(encoding='utf-8').splitlines():
        if line.startswith('#') or '=' not in line:
            continue
        key, value = line.split('=', 1)
        value = value.strip().strip("\"'")
        if ((key in ('DJANGO_SECRET_KEY', 'POSTGRES_PASSWORD') and value and 'PREENCHER' not in value)
                or (key in ('EMAIL_HOST_PASSWORD', 'MFA_ENCRYPTION_KEY', 'EMAIL_ENCRYPTION_KEY') and value)):
            raise ValueError('Um modelo contém credenciais preenchidas. Não entregue os segredos de uma loja.')


def files(root):
    for name in sorted(ROOT_FILES):
        path = root / name
        if path.is_file():
            yield path
    for folder in ('backend', 'frontend', 'deploy', 'docs'):
        for current, dirs, names in os.walk(root / folder, followlinks=False):
            dirs[:] = [name for name in dirs if name not in EXCLUDED and not name.startswith('.')]
            for name in sorted(names):
                path = Path(current) / name
                if name.startswith('.env') or name.endswith(('.pyc', '.log', '.pid', '.zip', '.tsbuildinfo')):
                    continue
                if folder == 'docs' and name not in DOCS:
                    continue
                yield path


def build(destination, root=ROOT):
    root, destination = Path(root).resolve(), Path(destination).resolve()
    template_safe(root / 'CONFIGURAR-HOSPEDAGEM.env')
    template_safe(root / 'deploy/production.env.example')
    destination.parent.mkdir(parents=True, exist_ok=True)
    temporary = None
    count = 0
    try:
        with tempfile.NamedTemporaryFile(dir=destination.parent, suffix='.tmp', delete=False) as temp:
            temporary = Path(temp.name)
        with zipfile.ZipFile(temporary, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as package:
            for path in files(root):
                if path.is_symlink() or root not in path.resolve().parents:
                    raise ValueError('Link simbólico ou arquivo fora do projeto no pacote.')
                data = path.read_bytes()
                if path.suffix in ('.sh', '.py', '.service', '.timer'):
                    data = data.replace(b'\r\n', b'\n')
                package.writestr('DeliveryHub/' + path.relative_to(root).as_posix(), data)
                count += 1
        with zipfile.ZipFile(temporary) as package:
            if package.testzip() is not None:
                raise ValueError('Não foi possível verificar o pacote.')
        temporary.replace(destination)
    finally:
        if temporary:
            temporary.unlink(missing_ok=True)
    return count


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--saida', type=Path, default=ROOT/'entrega/DeliveryHub-Instalacao.zip')
    args = parser.parse_args()
    count = build(args.saida)
    print(f'Pacote criado: {args.saida} ({count} arquivos). Sem banco, uploads e arquivos de ambiente reais.')


if __name__ == '__main__': main()
