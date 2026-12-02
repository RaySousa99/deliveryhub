"""Executor root de comandos fixos. Não recebe comandos nem caminhos do navegador."""
import json
import os
import shutil
import subprocess
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

BASE = Path('/opt/deliveryhub')
CONTROL = Path('/var/lib/deliveryhub-installer')
RUNTIME = Path('/usr/local/lib/deliveryhub-installer')


def run(*args, env=None):
    subprocess.run(args, check=True, capture_output=True, timeout=60, env=env)


def healthy(domain):
    request = urllib.request.Request('http://127.0.0.1:8000/api/v1/saude/', headers={'Host': domain, 'X-Forwarded-Proto': 'https'})
    try:
        with urllib.request.urlopen(request, timeout=4) as response:
            return response.status == 200 and json.load(response).get('status') == 'ok'
    except (OSError, ValueError, urllib.error.URLError):
        return False


def write_error(path, text):
    # O diretório pertence ao usuário sem privilégios. Não seguir um link que
    # esse usuário possa criar: escreve num fd exclusivo e substitui a entrada.
    descriptor, name = tempfile.mkstemp(dir=path.parent, prefix='.final-error-')
    temporary = Path(name)
    try:
        with os.fdopen(descriptor, 'w', encoding='utf-8') as stream:
            stream.write(text)
        temporary.replace(path)
    finally:
        temporary.unlink(missing_ok=True)


def finalize():
    if os.geteuid() != 0:
        raise RuntimeError('Ativação exige root.')
    ready = CONTROL / 'work/ready.json'
    if not ready.is_file() or (CONTROL / 'installed.json').exists():
        return
    error = CONTROL / 'work/final-error'
    error.unlink(missing_ok=True)
    domain = json.loads((CONTROL / 'bootstrap.json').read_text())['domain']
    try:
        run('systemctl', 'enable', '--now', 'deliveryhub-api', 'deliveryhub-web', 'deliveryhub-backup', 'deliveryhub-monitor.timer')
        deadline = time.monotonic() + 120
        while not healthy(domain):
            if time.monotonic() > deadline:
                raise RuntimeError('Serviços ainda não estão saudáveis.')
            time.sleep(2)
        # Confere também o processo do frontend, sem enviar senhas ou fazer uma compra.
        with urllib.request.urlopen('http://127.0.0.1:3000/admin/login', timeout=30) as response:
            if response.status != 200:
                raise RuntimeError('Frontend indisponível.')
        override = Path('/etc/systemd/system/caddy.service.d/deliveryhub-domain.conf')
        override.parent.mkdir(parents=True, exist_ok=True)
        override.write_text(f'[Service]\nEnvironment=DELIVERYHUB_DOMAIN={domain}\n')
        target = Path('/etc/caddy/Caddyfile')
        staged = Path('/etc/caddy/DeliveryHub-final.Caddyfile')
        shutil.copyfile(RUNTIME / 'templates/Caddyfile', staged)
        run('caddy', 'validate', '--config', str(staged), '--adapter', 'caddyfile', env={**os.environ, 'DELIVERYHUB_DOMAIN': domain})
        shutil.copyfile(staged, target)
        run('systemctl', 'daemon-reload')
        run('systemctl', 'restart', 'caddy')
        marker = CONTROL / 'installed.json'
        marker.write_text(json.dumps({'installed': True, 'domain': domain, 'at': time.time()}))
        marker.chmod(0o640)
        import pwd
        os.chown(marker, 0, pwd.getpwnam('deliveryhub').pw_gid)
        ready.unlink(missing_ok=True)
    except Exception:
        # Fecha novamente a loja caso uma ativação parcial tenha falhado.
        Path('/etc/caddy/Caddyfile').write_text(f'{domain} {{\n reverse_proxy 127.0.0.1:8765\n}}\n')
        try:
            run('systemctl', 'restart', 'caddy')
            run('systemctl', 'stop', 'deliveryhub-api', 'deliveryhub-web', 'deliveryhub-backup')
        finally:
            write_error(error, 'A ativação não concluiu. Verifique os serviços da VPS.')
            ready.unlink(missing_ok=True)
        raise
    # Depois do marcador, uma falha de limpeza nunca reabre uma instalação concluída.
    for unit in ('deliveryhub-installer-finalize.path', 'deliveryhub-installer.service'):
        try:
            run('systemctl', 'disable', '--now', unit)
        except Exception:
            pass


if __name__ == '__main__':
    try:
        finalize()
    except Exception:
        raise SystemExit('Ativação interrompida. O instalador continua protegido; consulte os logs dos serviços.') from None
