"""Interface temporária em loopback. O Caddy fornece HTTPS; nunca execute como root."""
import argparse
import hashlib
import hmac
import json
import os
import re
import secrets
import socket
import subprocess
import threading
import time
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE = Path('/opt/deliveryhub')
CONTROL = Path('/var/lib/deliveryhub-installer')
ASSETS = Path(__file__).resolve().parent
STEPS = ['Dependências da API', 'Banco e arquivos', 'Preparação do site', 'Administrador e e-mail', 'Backup inicial', 'Publicação e verificações']


def atomic_json(path, data):
    temp = path.with_name(path.name + '.tmp-' + secrets.token_hex(5))
    try:
        with temp.open('x', encoding='utf-8') as stream:
            os.chmod(temp, 0o600)
            json.dump(data, stream, ensure_ascii=False)
        temp.replace(path)
    finally:
        temp.unlink(missing_ok=True)


def validate(data, domain):
    if not isinstance(data, dict) or data.get('dominio') != domain:
        raise ValueError('O domínio deve ser o mesmo informado no comando inicial.')
    result = {'dominio': domain}
    for field, label in [('nome', 'Nome'), ('sobrenome', 'Sobrenome'), ('empresa', 'Empresa')]:
        value = data.get(field, '')
        if not isinstance(value, str) or not 1 <= len(value.strip()) <= 150 or any(ord(c) < 32 for c in value):
            raise ValueError(f'Confira o campo {label}.')
        result[field] = value.strip()
    email = data.get('email', '')
    if not isinstance(email, str) or len(email) > 254 or not re.fullmatch(r"[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,63}", email):
        raise ValueError('Informe um e-mail válido para o administrador.')
    result['email'] = email.lower()
    password = data.get('senha', '')
    if not isinstance(password, str) or not 12 <= len(password) <= 128 or '\x00' in password:
        raise ValueError('Use uma senha de administrador entre 12 e 128 caracteres.')
    if password != data.get('confirmacao_senha'):
        raise ValueError('As senhas do administrador devem ser iguais.')
    if not any(c.isalpha() for c in password) or not any(c.isdigit() for c in password):
        raise ValueError('A senha precisa ter letras e números.')
    result['senha'] = password
    whatsapp = data.get('whatsapp', '')
    if not isinstance(whatsapp, str) or not re.fullmatch(r'[0-9 +()\-]{0,20}', whatsapp):
        raise ValueError('Confira o WhatsApp informado.')
    result['whatsapp'] = re.sub(r'\D', '', whatsapp)
    horario = data.get('backup_horario', '03:00')
    if not isinstance(horario, str) or not re.fullmatch(r'(?:[01]\d|2[0-3]):[0-5]\d', horario):
        raise ValueError('Confira o horário do backup.')
    retencao = data.get('backup_retencao', 14)
    if type(retencao) is not int or not 2 <= retencao <= 90:
        raise ValueError('A retenção deve ficar entre 2 e 90 cópias.')
    result.update(backup_horario=horario, backup_retencao=retencao)
    app_password = data.get('senha_aplicativo', '')
    if not isinstance(app_password, str):
        raise ValueError('Confira a senha de aplicativo.')
    app_password = re.sub(r'\s', '', app_password)
    if app_password:
        if not re.fullmatch(r'[A-Za-z0-9]{16}', app_password):
            raise ValueError('A senha de aplicativo do Google deve ter 16 caracteres.')
        remetente = data.get('remetente') or email
        if not isinstance(remetente, str) or len(remetente) > 254 or not re.fullmatch(r'[^\s@<>]+@[^\s@<>]+\.[A-Za-z]{2,63}', remetente):
            raise ValueError('Confira o e-mail remetente.')
        result.update(remetente=remetente, senha_aplicativo=app_password)
    return result


def environment(base):
    # Arquivo gerado pelo bootstrap: leitura de valores, sem executar shell.
    values = {}
    for line in (base / '.env.production').read_text(encoding='utf-8').splitlines():
        if line and not line.startswith('#') and '=' in line:
            key, value = line.split('=', 1)
            values[key] = value.strip().strip("\"'")
    return {**os.environ, **values, 'PATH': '/usr/local/bin:/usr/bin:/bin', 'PYTHONUNBUFFERED': '1'}


class Installer:
    def __init__(self, base=BASE, control=CONTROL, runner=None):
        self.base, self.control = Path(base), Path(control)
        self.config = json.loads((self.control / 'bootstrap.json').read_text())
        self.lock = threading.Lock()
        self.sessions, self.attempts = {}, {}
        self.runner = runner
        self.thread = None
        if (self.control / 'work/status.json').exists():
            status = self.status()
            if status.get('estado') == 'instalando' and not self.installed():
                self.set_status('erro', status.get('etapa', 0), 'O processo foi interrompido. Entre e tente novamente com os mesmos dados.')

    def installed(self):
        return (self.control / 'installed.json').is_file()

    def status(self):
        if self.installed():
            return {'estado': 'concluido', 'etapa': len(STEPS), 'mensagem': 'Instalação concluída.', 'etapas': STEPS}
        try:
            result = json.loads((self.control / 'work/status.json').read_text())
        except (OSError, ValueError):
            result = {'estado': 'aguardando', 'etapa': 0, 'mensagem': 'Preencha os dados para instalar.'}
        return {**result, 'etapas': STEPS, 'dominio': self.config['domain']}

    def set_status(self, state, step, message, **extras):
        atomic_json(self.control / 'work/status.json', {'estado': state, 'etapa': step, 'mensagem': message, **extras})

    def login(self, code, address):
        with self.lock:
            now = time.time()
            # Limite global também evita depender de cabeçalhos de IP para proteção.
            attempts = [t for t in self.attempts.get('global', []) if now - t < 300]
            if len(attempts) >= 10:
                return None, 'Muitas tentativas. Aguarde cinco minutos.'
            if self.installed() or now > self.config['expires_at']:
                return None, 'O instalador está concluído ou o código expirou. Consulte o terminal.'
            digest = hashlib.sha256(str(code).encode()).hexdigest()
            if not hmac.compare_digest(digest, self.config['code_hash']):
                self.attempts['global'] = [*attempts, now]
                return None, 'Código de acesso inválido.'
            session = secrets.token_urlsafe(32)
            self.sessions = {k: v for k, v in self.sessions.items() if now < v['expires']}
            if len(self.sessions) >= 10:
                self.sessions.pop(next(iter(self.sessions)))
            csrf = secrets.token_urlsafe(32)
            self.sessions[session] = {'expires': now + 7200, 'csrf': csrf}
            return (session, csrf), None

    def authenticate(self, cookie):
        try:
            cookies = SimpleCookie(cookie or '')
            item = cookies.get('dh_instalador')
            session = self.sessions.get(item.value if item else '')
            return session if session and time.time() < session['expires'] else None
        except Exception:
            return None

    def start(self, data):
        payload = validate(data, self.config['domain'])
        with self.lock:
            if self.installed():
                raise ValueError('A instalação já foi concluída e não pode ser repetida.')
            if self.thread and self.thread.is_alive():
                raise ValueError('Já existe uma instalação em andamento. Acompanhe o progresso.')
            self.set_status('instalando', 0, 'Iniciando a instalação. Não desligue a VPS.')
            self.thread = threading.Thread(target=self.install, args=(payload,), daemon=False)
            self.thread.start()

    def run(self, args, *, cwd=None, data=None, timeout=1800):
        if self.runner:
            return self.runner(args, cwd=cwd, data=data, timeout=timeout)
        # Logs privados podem conter diagnósticos das dependências; nunca são servidos na web.
        log = self.control / 'work/instalacao.log'
        with log.open('ab') as stream:
            os.chmod(log, 0o600)
            completed = subprocess.run(args, cwd=cwd or self.base, env=environment(self.base),
                                       input=data, stdout=stream, stderr=stream, timeout=timeout, check=False)
        if completed.returncode:
            raise RuntimeError('Uma etapa não terminou. Consulte o log privado com o técnico.')

    def manage(self, *args, data=None):
        return self.run([str(self.base / 'backend/.venv/bin/python'), 'backend/manage.py', *args], data=data)

    def install(self, payload):
        step = 0
        try:
            self.set_status('instalando', step, 'Instalando as dependências da API. Aguarde alguns minutos.')
            self.run(['/usr/bin/python3', '-m', 'venv', 'backend/.venv'])
            self.run([str(self.base / 'backend/.venv/bin/python'), '-m', 'pip', 'install', '-r', 'backend/requirements/prod.txt'])
            self.manage('check', '--deploy', '--tag', 'security', '--fail-level', 'WARNING')
            step = 1
            self.set_status('instalando', step, 'Preparando tabelas e arquivos privados.')
            for command in [('migrate', '--noinput'), ('createcachetable',), ('configurar_cargos',), ('collectstatic', '--noinput')]:
                self.manage(*command)
            step = 2
            self.set_status('instalando', step, 'Preparando o site. Esta etapa pode demorar.')
            self.run(['/usr/local/bin/npm', 'ci', '--include=dev'], cwd=self.base / 'frontend')
            self.run(['/usr/local/bin/npm', 'run', 'build'], cwd=self.base / 'frontend')
            step = 3
            self.set_status('instalando', step, 'Criando o administrador e conferindo a configuração de e-mail.')
            # Senhas passam pelo stdin; nunca por argumentos, URLs ou arquivos da fila.
            self.manage('configurar_instalacao', data=json.dumps(payload).encode())
            step = 4
            self.set_status('instalando', step, 'Criando a primeira cópia de segurança.')
            # Mantém a agenda escolhida no formulário. Dispara somente a cópia inicial.
            self.manage('agendar_backups', '--once')
            self.manage('criar_backup_inicial')
            step = 5
            self.set_status('instalando', step, 'Ligando os serviços e verificando a loja. Aguarde o redirecionamento.')
            (self.control / 'work/final-error').unlink(missing_ok=True)
            atomic_json(self.control / 'work/ready.json', {'ready': True})
            deadline = time.monotonic() + 240
            while time.monotonic() < deadline:
                if self.installed():
                    return
                if (self.control / 'work/final-error').exists():
                    raise RuntimeError('Falha ao iniciar os serviços. Consulte os logs da VPS.')
                time.sleep(2)
            raise RuntimeError('A publicação não confirmou a conclusão. Verifique os serviços na VPS.')
        except Exception:
            self.set_status('erro', step, f'Não foi possível concluir: {STEPS[step]}. Você pode tentar novamente com os mesmos dados. O técnico pode consultar o log privado.')
        finally:
            payload.clear()


def handler_class(installer):
    class Handler(BaseHTTPRequestHandler):
        server_version = 'DeliveryHubInstaller'
        def log_message(self, *args):
            pass  # Não registrar corpo, código, cookie ou outros dados da requisição.

        def send(self, status, body, content_type='application/json; charset=utf-8', cookie=None):
            raw = json.dumps(body, ensure_ascii=False).encode() if isinstance(body, dict) else body
            self.send_response(status)
            self.send_header('Content-Type', content_type)
            self.send_header('Content-Length', str(len(raw)))
            self.send_header('Cache-Control', 'no-store')
            self.send_header('X-Content-Type-Options', 'nosniff')
            self.send_header('Referrer-Policy', 'no-referrer')
            self.send_header('X-Frame-Options', 'DENY')
            self.send_header('Content-Security-Policy', "default-src 'none'; style-src 'self'; script-src 'self'; connect-src 'self'; img-src 'self' data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
            if cookie:
                self.send_header('Set-Cookie', cookie)
            self.end_headers()
            self.wfile.write(raw)

        def do_GET(self):
            if installer.installed():
                return self.send(410, {'detail': 'Instalação concluída. Acesse /admin/login.'})
            if self.path in ('/', '/instalar/'):
                self.send_response(303); self.send_header('Location', '/instalar'); self.send_header('Content-Length', '0'); self.end_headers(); return
            assets = {'/instalar': ('index.html', 'text/html; charset=utf-8'),
                      '/instalar/app.js': ('app.js', 'text/javascript; charset=utf-8'),
                      '/instalar/style.css': ('style.css', 'text/css; charset=utf-8')}
            if self.path in assets:
                name, mime = assets[self.path]
                return self.send(200, (ASSETS / name).read_bytes(), mime)
            session = installer.authenticate(self.headers.get('Cookie'))
            if self.path == '/instalar/api/estado' and session:
                return self.send(200, installer.status())
            return self.send(401 if self.path == '/instalar/api/estado' else 404, {'detail': 'Acesso não autorizado.'})

        def do_POST(self):
            if installer.installed():
                return self.send(410, {'detail': 'Instalação já concluída.'})
            if self.headers.get('Origin') != 'https://' + installer.config['domain']:
                return self.send(403, {'detail': 'Origem de acesso inválida. Use o endereço HTTPS indicado no terminal.'})
            if self.headers.get('Content-Type', '').split(';')[0].strip() != 'application/json' or self.headers.get('Transfer-Encoding'):
                return self.send(400, {'detail': 'Formato da requisição inválido.'})
            try:
                size = int(self.headers.get('Content-Length', '0'))
                if not 0 < size <= 16384:
                    raise ValueError()
                self.connection.settimeout(10)
                payload = json.loads(self.rfile.read(size))
                if not isinstance(payload, dict):
                    raise ValueError()
            except (ValueError, OSError, socket.timeout):
                return self.send(400, {'detail': 'Dados inválidos ou muito grandes.'})
            if self.path == '/instalar/api/entrar':
                login, error = installer.login(payload.get('codigo', ''), self.client_address[0])
                if error:
                    return self.send(403, {'detail': error})
                session, csrf = login
                return self.send(200, {'csrf': csrf}, cookie=f'dh_instalador={session}; Path=/instalar; Secure; HttpOnly; SameSite=Strict; Max-Age=7200')
            session = installer.authenticate(self.headers.get('Cookie'))
            if not session or not hmac.compare_digest(self.headers.get('X-CSRFToken', ''), session['csrf']):
                return self.send(403, {'detail': 'Sessão inválida. Entre novamente com o código do terminal.'})
            if self.path != '/instalar/api/iniciar':
                return self.send(404, {'detail': 'Página não encontrada.'})
            try:
                installer.start(payload)
            except ValueError as exc:
                return self.send(400, {'detail': str(exc)})
            return self.send(202, {'detail': 'Instalação iniciada.'})
    return Handler


class InstallerHTTPServer(ThreadingHTTPServer):
    daemon_threads = True
    request_queue_size = 16

    def __init__(self, *args, **kwargs):
        self.slots = threading.BoundedSemaphore(16)
        super().__init__(*args, **kwargs)

    def get_request(self):
        connection, address = super().get_request()
        connection.settimeout(15)
        return connection, address

    def process_request(self, request, address):
        if not self.slots.acquire(blocking=False):
            self.shutdown_request(request)
            return
        try:
            super().process_request(request, address)
        except Exception:
            self.slots.release()
            raise

    def process_request_thread(self, request, address):
        try:
            super().process_request_thread(request, address)
        finally:
            self.slots.release()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8765)
    args = parser.parse_args()
    if os.name != 'nt' and os.geteuid() == 0:
        raise SystemExit('O servidor web do instalador não deve executar como root.')
    server = InstallerHTTPServer(('127.0.0.1', args.port), handler_class(Installer()))
    server.serve_forever()


if __name__ == '__main__':
    main()
