import importlib.util
import json
import tempfile
import types
import unittest
from pathlib import Path
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('deliveryhub_finalize', Path(__file__).with_name('finalize.py'))
finalize = importlib.util.module_from_spec(spec)
spec.loader.exec_module(finalize)


class FinalizeTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(); self.addCleanup(self.temp.cleanup)
        root = Path(self.temp.name)
        self.control = root/'control'; self.work=self.control/'work'; self.work.mkdir(parents=True)
        self.base=root/'app'; self.base.mkdir()
        self.runtime=root/'runtime'; (self.runtime/'templates').mkdir(parents=True)
        (self.runtime/'templates/Caddyfile').write_text('loja.example.test { respond 200 }')
        (self.control/'bootstrap.json').write_text(json.dumps({'domain':'loja.example.test'}))
        (self.work/'ready.json').write_text('{}')
        self.etc=root/'etc'; (self.etc/'caddy').mkdir(parents=True)
        original_path=Path
        def safe_path(value):
            if str(value).startswith('/etc/'):
                return self.etc/str(value)[5:]
            return original_path(value)
        for patcher in (patch.object(finalize,'BASE',self.base), patch.object(finalize,'CONTROL',self.control),
                        patch.object(finalize,'RUNTIME',self.runtime),patch.object(finalize,'Path',side_effect=safe_path),
                        patch.object(finalize.os,'geteuid',return_value=0,create=True),
                        patch.object(finalize.os,'chown',create=True),
                        patch.dict('sys.modules', {'pwd':types.SimpleNamespace(getpwnam=lambda _:types.SimpleNamespace(pw_gid=1))})):
            patcher.start();self.addCleanup(patcher.stop)

    def test_so_publica_apos_api_e_frontend_saudaveis(self):
        response=types.SimpleNamespace(status=200)
        response_context=unittest.mock.MagicMock();response_context.__enter__.return_value=response
        with patch.object(finalize,'run') as run,patch.object(finalize,'healthy',return_value=True),patch.object(finalize.urllib.request,'urlopen',return_value=response_context):
            finalize.finalize()
        self.assertTrue((self.control/'installed.json').exists())
        self.assertFalse((self.work/'ready.json').exists())
        self.assertTrue(any('validate' in call.args for call in run.call_args_list))
        self.assertIn('loja.example.test',(self.etc/'systemd/system/caddy.service.d/deliveryhub-domain.conf').read_text())

    def test_falha_nao_marca_conclusao_e_mantem_instalador(self):
        with patch.object(finalize,'run') as run,patch.object(finalize,'healthy',return_value=False),patch.object(finalize.time,'monotonic',side_effect=[0,121]),patch.object(finalize.time,'sleep'):
            with self.assertRaises(RuntimeError):finalize.finalize()
        self.assertFalse((self.control/'installed.json').exists())
        self.assertTrue((self.work/'final-error').exists())
        self.assertIn('8765',(self.etc/'caddy/Caddyfile').read_text())

    def test_limpeza_falha_nao_reabre_instalacao(self):
        response_context=unittest.mock.MagicMock();response_context.__enter__.return_value.status=200
        def run(*args,**kwargs):
            if 'disable' in args:raise OSError('limpeza simulada')
        with patch.object(finalize,'run',side_effect=run),patch.object(finalize,'healthy',return_value=True),patch.object(finalize.urllib.request,'urlopen',return_value=response_context):
            finalize.finalize()
        self.assertTrue((self.control/'installed.json').exists())
        self.assertFalse((self.work/'final-error').exists())

    def test_marcador_impede_ativacao_repetida(self):
        (self.control/'installed.json').write_text('{}')
        with patch.object(finalize,'run') as run:finalize.finalize()
        run.assert_not_called()
