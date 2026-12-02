"""Preparação local privilegiada; executada antes de expor a interface web."""
import base64
import hashlib
import json
import os
import pwd
import re
import secrets
import shutil
import subprocess
import sys
import time
from pathlib import Path

BASE = Path('/opt/deliveryhub')
CONTROL = Path('/var/lib/deliveryhub-installer')
RUNTIME = Path('/usr/local/lib/deliveryhub-installer')


def run(args, data=None):
    return subprocess.run(args, input=data, check=True, capture_output=True)


def main():
    if os.geteuid() != 0:
        sys.exit('Esta etapa precisa de sudo.')
    domain = sys.argv[1] if len(sys.argv) == 2 else ''
    if len(domain) > 253 or not re.fullmatch(r'(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}', domain):
        sys.exit('Domínio inválido.')
    if (BASE / '.env.production').exists() or (CONTROL / 'bootstrap.json').exists() or (CONTROL / 'installed.json').exists():
        sys.exit('Instalação existente: nenhum dado foi substituído.')
    exists = run(['runuser', '-u', 'postgres', '--', 'psql', '-X', '-At', '-d', 'postgres', '-c',
                  "SELECT 1 FROM pg_roles WHERE rolname='deliveryhub' UNION ALL SELECT 1 FROM pg_database WHERE datname='deliveryhub'"]).stdout.strip()
    if exists:
        sys.exit('Já existe usuário ou banco deliveryhub. Use uma VPS nova; nenhum banco foi modificado.')
    user = pwd.getpwnam('deliveryhub')
    # Copia de aplicacao recebida pelo operador. Links nao podem escapar para o sistema.
    for path in BASE.rglob('*'):
        if path.is_symlink():
            sys.exit('O pacote contém links simbólicos. Envie uma cópia limpa, sem dependências locais.')
    for path in [BASE, *BASE.rglob('*')]:
        os.chown(path, user.pw_uid, user.pw_gid)
    CONTROL.mkdir(mode=0o750, exist_ok=True)
    os.chown(CONTROL, 0, user.pw_gid)
    work = CONTROL / 'work'
    work.mkdir(mode=0o700)
    os.chown(work, user.pw_uid, user.pw_gid)
    for path in ('backend/media', 'backend/staticfiles', 'backend/private', 'backend/private-documents'):
        folder = BASE / path
        folder.mkdir(parents=True, exist_ok=True)
        folder.chmod(0o700 if path.endswith(('private', 'private-documents')) else 0o755)
        os.chown(folder, user.pw_uid, user.pw_gid)
    db_password = secrets.token_urlsafe(36)
    env = {
        'DJANGO_SETTINGS_MODULE': 'config.settings.prod', 'DJANGO_DEBUG': 'False', 'TRUSTED_HTTPS_PROXY': 'True',
        'DJANGO_SECRET_KEY': secrets.token_urlsafe(64), 'MFA_ENCRYPTION_KEY': base64.urlsafe_b64encode(secrets.token_bytes(32)).decode(),
        'EMAIL_ENCRYPTION_KEY': base64.urlsafe_b64encode(secrets.token_bytes(32)).decode(),
        'DJANGO_ALLOWED_HOSTS': domain, 'DELIVERYHUB_DOMAIN': domain,
        'FRONTEND_URL': f'https://{domain}', 'NEXT_PUBLIC_API_URL': f'https://{domain}/api/v1',
        # Usa HTTPS também no SSR; a API exige Host correto e redireciona HTTP.
        'INTERNAL_API_URL': f'https://{domain}/api/v1',
        'CORS_ALLOWED_ORIGINS': f'https://{domain}', 'CSRF_TRUSTED_ORIGINS': f'https://{domain}',
        'POSTGRES_HOST': '127.0.0.1', 'POSTGRES_PORT': '5432', 'POSTGRES_DB': 'deliveryhub',
        'POSTGRES_USER': 'deliveryhub', 'POSTGRES_PASSWORD': db_password,
        'BACKUP_ROOT': str(BASE / 'backend/private'), 'PRIVATE_ROOT': str(BASE / 'backend/private-documents'),
        'BACKUP_EXTERNAL_ROOT': '', 'EMAIL_BACKEND': 'django.core.mail.backends.console.EmailBackend',
    }
    path = BASE / '.env.production'
    with path.open('x') as stream:
        path.chmod(0o600)
        stream.write('\n'.join(f"{key}='{value}'" for key, value in env.items()) + '\n')
    os.chown(path, user.pw_uid, user.pw_gid)
    # Apenas dados gerados internamente entram no SQL; nenhuma senha aparece no argv.
    sql = f"CREATE ROLE deliveryhub LOGIN PASSWORD '{db_password}';\nCREATE DATABASE deliveryhub OWNER deliveryhub;\n"
    run(['runuser', '-u', 'postgres', '--', 'psql', '-X', '-q', '-v', 'ON_ERROR_STOP=1', '-d', 'postgres'], data=sql.encode())
    code = secrets.token_urlsafe(24)
    config = {'domain': domain, 'code_hash': hashlib.sha256(code.encode()).hexdigest(), 'expires_at': time.time() + 86400}
    bootstrap = CONTROL / 'bootstrap.json'
    bootstrap.write_text(json.dumps(config))
    bootstrap.chmod(0o640)
    os.chown(bootstrap, 0, user.pw_gid)
    units = Path('/etc/systemd/system')
    for template in (RUNTIME / 'templates').glob('deliveryhub-*'):
        shutil.copyfile(template, units / template.name)
    (units / 'deliveryhub-installer.service').write_text(f'''[Unit]
Description=DeliveryHub instalador temporario
After=network-online.target
[Service]
User=deliveryhub
Group=deliveryhub
WorkingDirectory={BASE}
ExecStart=/usr/bin/python3 {RUNTIME}/server.py
Restart=on-failure
RestartSec=5
UMask=0077
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ReadWritePaths={BASE} {work}
ProtectHome=true
[Install]
WantedBy=multi-user.target
''')
    (units / 'deliveryhub-installer-finalize.service').write_text(f'''[Unit]
Description=DeliveryHub ativacao final restrita
[Service]
Type=oneshot
ExecStart=/usr/bin/python3 {RUNTIME}/finalize.py
TimeoutStartSec=300
UMask=0077
''')
    (units / 'deliveryhub-installer-finalize.path').write_text(f'''[Unit]
Description=DeliveryHub aguarda pedido de ativacao
[Path]
PathExists={work}/ready.json
Unit=deliveryhub-installer-finalize.service
[Install]
WantedBy=multi-user.target
''')
    run(['setfacl', '-m', 'u:caddy:--x', str(BASE), str(BASE / 'backend')])
    run(['setfacl', '-R', '-m', 'u:caddy:rX', str(BASE / 'backend/media'), str(BASE / 'backend/staticfiles')])
    run(['setfacl', '-m', 'd:u:caddy:rX', str(BASE / 'backend/media'), str(BASE / 'backend/staticfiles')])
    # Inicialmente todo o domínio atende apenas ao instalador, sem expor a loja vazia.
    caddyfile = Path('/etc/caddy/Caddyfile')
    caddyfile.write_text(f'''{domain} {{
    encode gzip
    reverse_proxy 127.0.0.1:8765 {{
        header_up X-Forwarded-For {{remote_host}}
    }}
}}
''')
    run(['caddy', 'validate', '--config', str(caddyfile)])
    run(['systemctl', 'daemon-reload'])
    run(['systemctl', 'enable', '--now', 'deliveryhub-installer.service', 'deliveryhub-installer-finalize.path'])
    run(['systemctl', 'restart', 'caddy'])
    if shutil.which('ufw'):
        run(['ufw', 'allow', '80/tcp'])
        run(['ufw', 'allow', '443/tcp'])
    print('\nPreparação concluída. Abra no navegador:')
    print(f'https://{domain}/instalar')
    print(f'Código exclusivo: {code}')
    print('O código vale por 24 horas. Guarde-o de forma privada; não é a senha do administrador.')
    print('O domínio deve apontar para esta VPS e as portas 80/443 devem estar liberadas no painel da hospedagem.')


if __name__ == '__main__':
    try:
        main()
    except subprocess.CalledProcessError:
        sys.exit('Falha na preparação da VPS. Consulte o técnico; não apague banco ou configuração para tentar novamente.')
