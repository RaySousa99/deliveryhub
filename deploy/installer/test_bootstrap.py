import contextlib
import importlib.util
import io
import json
import tempfile
import types
import unittest
from pathlib import Path
from unittest.mock import patch


class BootstrapTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup)
        root=Path(self.temp.name)
        self.base=root/'app';self.base.mkdir()
        self.control=root/'control'
        self.runtime=root/'runtime';(self.runtime/'templates').mkdir(parents=True)
        (self.runtime/'templates/deliveryhub-api.service').write_text('[Service]\nUser=deliveryhub\n')
        self.etc=root/'etc';(self.etc/'systemd/system').mkdir(parents=True);(self.etc/'caddy').mkdir()
        fake_pwd=types.SimpleNamespace(getpwnam=lambda _:types.SimpleNamespace(pw_uid=1,pw_gid=1))
        patcher=patch.dict('sys.modules',{'pwd':fake_pwd});patcher.start();self.addCleanup(patcher.stop)
        spec=importlib.util.spec_from_file_location('deliveryhub_bootstrap',Path(__file__).with_name('bootstrap.py'))
        self.bootstrap=importlib.util.module_from_spec(spec);spec.loader.exec_module(self.bootstrap)
        def safe_path(value):
            return self.etc/str(value)[5:] if str(value).startswith('/etc/') else Path(value)
        for patcher in (patch.object(self.bootstrap,'BASE',self.base),patch.object(self.bootstrap,'CONTROL',self.control),
                        patch.object(self.bootstrap,'RUNTIME',self.runtime),patch.object(self.bootstrap,'Path',side_effect=safe_path),
                        patch.object(self.bootstrap.os,'geteuid',return_value=0,create=True),patch.object(self.bootstrap.os,'chown',create=True),
                        patch.object(self.bootstrap.shutil,'which',return_value=None),
                        patch.object(self.bootstrap.sys,'argv',['bootstrap.py','loja.example.test'])):
            patcher.start();self.addCleanup(patcher.stop)

    def test_banco_existente_nao_e_alterado(self):
        with patch.object(self.bootstrap,'run',return_value=types.SimpleNamespace(stdout=b'1')) as run:
            with self.assertRaises(SystemExit):self.bootstrap.main()
        self.assertEqual(run.call_count,1)
        self.assertIn('SELECT',str(run.call_args))
        self.assertFalse((self.base/'.env.production').exists())

    def test_instalacao_existente_nao_executa_comandos(self):
        (self.base/'.env.production').write_text('PRESERVAR')
        with patch.object(self.bootstrap,'run') as run:
            with self.assertRaises(SystemExit):self.bootstrap.main()
        run.assert_not_called()
        self.assertEqual((self.base/'.env.production').read_text(),'PRESERVAR')

    def test_preparo_gera_segredos_privados_e_web_sem_root(self):
        out=io.StringIO()
        with patch.object(self.bootstrap,'run',return_value=types.SimpleNamespace(stdout=b'')) as run,contextlib.redirect_stdout(out):
            self.bootstrap.main()
        env=(self.base/'.env.production').read_text()
        password=next(l.split('=',1)[1].strip("'") for l in env.splitlines() if l.startswith('POSTGRES_PASSWORD='))
        self.assertNotIn(password,out.getvalue())
        for call in run.call_args_list:self.assertNotIn(password,str(call.args))
        state=json.loads((self.control/'bootstrap.json').read_text())
        self.assertIn('code_hash',state);self.assertNotIn('codigo',state)
        unit=(self.etc/'systemd/system/deliveryhub-installer.service').read_text()
        self.assertIn('User=deliveryhub',unit);self.assertIn('NoNewPrivileges=true',unit)
        self.assertIn('https://loja.example.test/api/v1',env)
