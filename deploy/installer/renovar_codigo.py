"""Recuperação explícita pelo operador SSH, nunca por uma rota pública."""
import hashlib
import json
import os
import secrets
import subprocess
import time
from pathlib import Path


def main():
    if os.geteuid() != 0:
        raise SystemExit('Execute com sudo.')
    control = Path('/var/lib/deliveryhub-installer')
    if (control / 'installed.json').exists():
        raise SystemExit('Instalação concluída: não é permitido reabrir o instalador.')
    path = control / 'bootstrap.json'
    try:
        config = json.loads(path.read_text())
        status_file = control / 'work/status.json'
        if status_file.exists() and json.loads(status_file.read_text()).get('estado') == 'instalando':
            raise SystemExit('A instalação está em andamento. Aguarde; não reinicie o processo.')
    except (OSError, ValueError):
        raise SystemExit('Preparação não encontrada ou inválida. Consulte o técnico.')
    code = secrets.token_urlsafe(24)
    config.update(code_hash=hashlib.sha256(code.encode()).hexdigest(), expires_at=time.time() + 86400)
    path.write_text(json.dumps(config))
    subprocess.run(['systemctl', 'restart', 'deliveryhub-installer.service'], check=True)
    print(f"Abra https://{config['domain']}/instalar")
    print(f'Novo código exclusivo (24 horas): {code}')


if __name__ == '__main__':
    main()
