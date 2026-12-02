"""Prévia HTTPS local com comandos simulados. Não instala pacotes nem acessa a loja."""
import datetime
import hashlib
import json
import ssl
import tempfile
import threading
import time
from pathlib import Path
from http.server import ThreadingHTTPServer
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.x509.oid import NameOID
from server import Installer, handler_class


def main():
    with tempfile.TemporaryDirectory(prefix='deliveryhub-preview-') as temp:
        root = Path(temp)
        (root/'work').mkdir()
        (root/'bootstrap.json').write_text(json.dumps({'domain':'localhost:8876',
            'code_hash': hashlib.sha256(b'PreviaLocal2026').hexdigest(), 'expires_at': time.time()+3600}))
        fail = [True]
        def runner(args, **options):
            time.sleep(.06)
            if 'build' in args and fail[0]:
                fail[0] = False
                raise RuntimeError('Falha simulada para testar a retomada.')
        installer = Installer(root, root, runner=runner)
        def finalizer():
            while True:
                if (root/'work/ready.json').exists():
                    time.sleep(.5)
                    (root/'installed.json').write_text('{}')
                    return
                time.sleep(.1)
        threading.Thread(target=finalizer, daemon=True).start()
        key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, 'localhost')])
        now = datetime.datetime.now(datetime.timezone.utc)
        certificate = (x509.CertificateBuilder().subject_name(name).issuer_name(name).public_key(key.public_key())
            .serial_number(x509.random_serial_number()).not_valid_before(now-datetime.timedelta(minutes=1))
            .not_valid_after(now+datetime.timedelta(days=1))
            .add_extension(x509.SubjectAlternativeName([x509.DNSName('localhost')]), critical=False)
            .sign(key, hashes.SHA256()))
        (root/'cert.pem').write_bytes(certificate.public_bytes(serialization.Encoding.PEM))
        (root/'key.pem').write_bytes(key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()))
        tls = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        tls.load_cert_chain(root/'cert.pem', root/'key.pem')
        http = ThreadingHTTPServer(('127.0.0.1', 8876), handler_class(installer))
        http.socket = tls.wrap_socket(http.socket, server_side=True)
        print('Prévia simulada: https://localhost:8876/instalar | código fictício: PreviaLocal2026', flush=True)
        try: http.serve_forever()
        except KeyboardInterrupt: pass
        finally: http.server_close()


if __name__ == '__main__': main()
