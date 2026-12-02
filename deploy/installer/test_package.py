import importlib.util
import tempfile
import unittest
import zipfile
from pathlib import Path

spec = importlib.util.spec_from_file_location('deliveryhub_package', Path(__file__).parents[1]/'preparar_pacote.py')
package = importlib.util.module_from_spec(spec); spec.loader.exec_module(package)


class PackageTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name)/'source';self.root.mkdir()
        for path, data in {'CONFIGURAR-HOSPEDAGEM.env':"DJANGO_SECRET_KEY='PREENCHER'\nPOSTGRES_PASSWORD='PREENCHER'\n",
                           'deploy/production.env.example':"DJANGO_SECRET_KEY='PREENCHER'\n",
                           'instalar.sh':'#!/bin/bash\r\necho teste\r\n',
                           '.env.local':'SEGREDO_QUE_NAO_DEVE_IR_NA_ENTREGA',
                           'backend/media/foto.txt':'ARQUIVO_PRIVADO',
                           'backend/private/backup.json':'DADOS_PRIVADOS',
                           'frontend/node_modules/exemplo.js':'DEPENDENCIA_LOCAL',
                           'frontend/.env.production':'SENHA_REAL',
                           'frontend/src/page.tsx':'CODIGO_PUBLICO'}.items():
            file=self.root/path;file.parent.mkdir(parents=True,exist_ok=True);file.write_bytes(data.encode())

    def test_pacote_so_contem_codigo_e_modelos(self):
        output=Path(self.temp.name)/'saida.zip'
        package.build(output,self.root)
        with zipfile.ZipFile(output) as archive:
            data=b''.join(archive.read(n) for n in archive.namelist())
            for secret in (b'SEGREDO_',b'ARQUIVO_PRIVADO',b'DADOS_PRIVADOS',b'DEPENDENCIA_LOCAL',b'SENHA_REAL'):
                self.assertNotIn(secret,data)
            self.assertIn('DeliveryHub/frontend/src/page.tsx',archive.namelist())

    def test_modelo_com_senha_real_recusado(self):
        (self.root/'CONFIGURAR-HOSPEDAGEM.env').write_text("DJANGO_SECRET_KEY='real-secret-nao-entregar'\n")
        with self.assertRaises(ValueError):package.build(Path(self.temp.name)/'saida.zip',self.root)

    def test_scripts_linux_recebem_quebras_lf(self):
        output=Path(self.temp.name)/'saida.zip';package.build(output,self.root)
        with zipfile.ZipFile(output) as archive:
            self.assertNotIn(b'\r\n',archive.read('DeliveryHub/instalar.sh'))
