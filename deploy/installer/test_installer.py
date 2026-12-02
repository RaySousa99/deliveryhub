"""Testes sem sudo, sem instalação de pacotes e sem acessar dados de uma loja."""
import hashlib
from http.client import HTTPConnection
import importlib.util
import json
import tempfile
import threading
import time
import unittest
from pathlib import Path
from unittest.mock import patch
from http.server import ThreadingHTTPServer

spec = importlib.util.spec_from_file_location('deliveryhub_setup', Path(__file__).with_name('server.py'))
server = importlib.util.module_from_spec(spec)
spec.loader.exec_module(server)


class InstallerTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(); self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.control = self.root/'control'; (self.control/'work').mkdir(parents=True)
        self.code = 'codigo-secreto-apenas-teste'
        (self.control/'bootstrap.json').write_text(json.dumps({'domain': 'loja.example.test',
            'code_hash': hashlib.sha256(self.code.encode()).hexdigest(), 'expires_at': time.time()+86400}))
        self.commands = []
        self.installer = server.Installer(self.root, self.control, runner=self.runner)
        self.payload = {'dominio': 'loja.example.test', 'nome': 'Marina', 'sobrenome': 'Silva',
            'empresa': 'Loja teste', 'email': 'admin@example.test', 'senha': 'Forte!Instalacao2026',
            'confirmacao_senha': 'Forte!Instalacao2026', 'backup_horario': '03:00', 'backup_retencao': 14}

    def runner(self, args, **kwargs):
        self.commands.append((args, kwargs))

    def test_login_codigo_expiracao_e_limite(self):
        self.assertIsNotNone(self.installer.login(self.code, 'ip')[0])
        for _ in range(10): self.installer.login('errado', 'ip')
        self.assertIn('tentativas', self.installer.login(self.code, 'outro')[1])
        self.installer.attempts.clear(); self.installer.config['expires_at'] = 0
        self.assertIsNone(self.installer.login(self.code, 'ip')[0])

    def test_sessao_e_prazo(self):
        (session, csrf), _ = self.installer.login(self.code, 'ip')
        self.assertEqual(self.installer.authenticate('dh_instalador='+session)['csrf'], csrf)
        self.installer.sessions[session]['expires'] = 0
        self.assertIsNone(self.installer.authenticate('dh_instalador='+session))

    def test_validacao_dominio_senhas_e_campos(self):
        for changes in ({'dominio':'outro.com.br'}, {'backup_horario':'25:00'}, {'backup_retencao':True},
                        {'confirmacao_senha':'diferente'}, {'nome':'\ncomando'}, {'senha_aplicativo':'pessoal'},
                        {'email':'invalido'}, {'whatsapp':'; rm algo'}):
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                server.validate({**self.payload, **changes}, 'loja.example.test')

    def test_instala_com_argumentos_fixos_e_senhas_so_no_stdin(self):
        def tick(_):
            if (self.control/'work/ready.json').exists():
                (self.control/'installed.json').write_text('{}')
        with patch.object(server.time, 'sleep', side_effect=tick):
            self.installer.install(dict(self.payload))
        self.assertTrue(self.installer.installed())
        self.assertTrue(any('build' in cmd for cmd, _ in self.commands))
        for cmd, options in self.commands:
            self.assertNotIn(self.payload['senha'], str(cmd))
            if 'configurar_instalacao' in cmd:
                self.assertIn(self.payload['senha'], options['data'].decode())
        for path in self.control.rglob('*.json'):
            self.assertNotIn(self.payload['senha'], path.read_text())

    def test_falha_fica_retomavel_sem_vazar_diagnostico(self):
        self.installer.runner = lambda *a, **k: (_ for _ in ()).throw(RuntimeError('senha secreta interna'))
        self.installer.install(dict(self.payload))
        status = self.installer.status()
        self.assertEqual(status['estado'], 'erro')
        self.assertNotIn('secreta', str(status))
        self.assertFalse(self.installer.installed())

    def test_instalacao_concluida_nao_reabre(self):
        (self.control/'installed.json').write_text('{}')
        self.assertIsNone(self.installer.login(self.code, 'ip')[0])
        with self.assertRaises(ValueError): self.installer.start(self.payload)

    def test_duas_instalacoes_nao_rodam_juntas(self):
        class Thread:
            def is_alive(self): return True
        self.installer.thread = Thread()
        with self.assertRaises(ValueError): self.installer.start(self.payload)

    def test_http_csrf_origem_cookie_arquivos_privados_e_bloqueio(self):
        http = server.InstallerHTTPServer(('127.0.0.1', 0), server.handler_class(self.installer))
        thread = threading.Thread(target=http.serve_forever, daemon=True); thread.start()
        self.addCleanup(http.server_close); self.addCleanup(http.shutdown)
        def request(method, path, data=None, **headers):
            conn = HTTPConnection('127.0.0.1', http.server_port)
            body = json.dumps(data) if data is not None else None
            conn.request(method, path, body=body, headers={'Content-Type':'application/json', **headers})
            response = conn.getresponse(); result = response.status, dict(response.getheaders()), response.read(); conn.close()
            return result
        self.assertEqual(request('GET','/instalar')[0], 200)
        self.assertEqual(request('GET','/instalar/../../.env.production')[0], 404)
        self.assertEqual(request('GET','/instalar/api/estado')[0], 401)
        self.assertEqual(request('POST','/instalar/api/entrar', {'codigo':self.code}, Origin='https://outro.com')[0], 403)
        status, headers, body = request('POST','/instalar/api/entrar', {'codigo':self.code}, Origin='https://loja.example.test')
        self.assertEqual(status, 200)
        self.assertIn('Secure', headers['Set-Cookie']); self.assertIn('HttpOnly', headers['Set-Cookie'])
        cookie = headers['Set-Cookie'].split(';')[0]
        self.assertEqual(request('POST','/instalar/api/iniciar', self.payload, Origin='https://loja.example.test', Cookie=cookie)[0], 403)
        (self.control/'installed.json').write_text('{}')
        self.assertEqual(request('GET','/instalar')[0], 410)


if __name__ == '__main__': unittest.main()
