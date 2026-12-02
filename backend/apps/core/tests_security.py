import copy
import hashlib
import io
import json
import tempfile
from datetime import timedelta
from pathlib import Path
from unittest.mock import patch
from django.contrib.auth.models import Permission
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings, Client
from django.test.utils import CaptureQueriesContext
from django.db import connection
from django.utils import timezone
from rest_framework.test import APIClient
from apps.accounts.models import User, Funcionario, Cargo, SessaoUsuario
from apps.accounts.mfa import cifra
from apps.catalog.models import Categoria, Produto
from apps.customers.models import Cliente
from apps.financeiro.models import Despesa
from apps.orders.models import Pedido
from apps.payments.models import FormaPagamento
from apps.store.models import ConfiguracaoLoja


class SegurancaRegressaoTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.admin=User.objects.create_user(username='security-owner@example.test',email='security-owner@example.test',password='Audit!Password2026',is_staff=True,is_superuser=True)
        Funcionario.objects.create(usuario=cls.admin)
        cls.staff=User.objects.create_user(username='security-staff@example.test',email='security-staff@example.test',password='Audit!Password2026',is_staff=True)
        cls.cargo=Cargo.objects.create(nome='Sem privilégios')
        Funcionario.objects.create(usuario=cls.staff,cargo=cls.cargo)
        cls.user=User.objects.create_user(username='security-client@example.test',email='security-client@example.test',password='Audit!Password2026')
        Cliente.objects.create(usuario=cls.user,nome='Cliente',telefone='11999999999')
        cls.cat=Categoria.objects.create(nome='Categoria',slug='security-cat')
        cls.product=Produto.objects.create(nome='Produto',slug='security-product',categoria=cls.cat,preco=20,controla_estoque=True,estoque=100)
        cls.cash,_=FormaPagamento.objects.get_or_create(tipo='dinheiro',defaults={'nome_exibicao':'Dinheiro','ativo':True})
        ConfiguracaoLoja.objects.create(nome_empresa='Loja',status_manual=True,cpf='11122233344',cnpj='12345678901234')

    def setUp(self):
        cache.clear()
        self.client=APIClient()
        self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup)
        settings=override_settings(MEDIA_ROOT=Path(self.tmp.name)/'media',PRIVATE_ROOT=Path(self.tmp.name)/'private',BACKUP_ROOT=Path(self.tmp.name)/'backups')
        settings.enable();self.addCleanup(settings.disable)

    def login(self, user=None, admin=True, lembrar=True, codigo=''):
        user=user or self.admin
        r=self.client.post('/api/v1/accounts/'+('admin/auth/login/' if admin else 'auth/login/'),
            {'email':user.email,'identificador':user.email,'senha':'Audit!Password2026','lembrar_me':lembrar,'codigo':codigo},format='json')
        return r

    def payload(self):
        return {'nome_contato':'Auditoria','telefone_contato':'11999999999','tipo_atendimento':'retirada','forma_pagamento_id':self.cash.pk,'itens':[{'produto_id':self.product.pk,'quantidade':1}]}

    def test_senha_fraca_recusada(self):
        r=self.client.post('/api/v1/accounts/auth/registro/',{'nome':'Cliente','email':'weak@example.test','telefone':'11999999998','senha':'12345678'},format='json')
        self.assertEqual(r.status_code,400)

    def test_sessao_revogada_depois_de_trocar_senha(self):
        self.assertEqual(self.login().status_code,200);cookies=copy.deepcopy(self.client.cookies)
        r=self.client.post('/api/v1/accounts/admin/auth/alterar-senha/',{'senha_atual':'Audit!Password2026','nova_senha':'Changed!Password2026'},format='json')
        self.assertEqual(r.status_code,200)
        outra=APIClient();outra.cookies=cookies
        self.assertEqual(outra.get('/api/v1/accounts/admin/auth/me/').status_code,401)
        self.assertEqual(outra.post('/api/v1/accounts/admin/auth/refresh/').status_code,401)

    def test_logout_revoga_access_e_refresh(self):
        self.login();cookies=copy.deepcopy(self.client.cookies)
        self.client.post('/api/v1/accounts/admin/auth/logout/')
        outra=APIClient();outra.cookies=cookies
        self.assertEqual(outra.get('/api/v1/accounts/admin/auth/me/').status_code,401)
        self.assertEqual(outra.post('/api/v1/accounts/admin/auth/refresh/').status_code,401)

    def test_cookie_expirado_nao_impede_login_e_refresh(self):
        from rest_framework_simplejwt.tokens import AccessToken
        self.assertEqual(self.login(self.user,admin=False,lembrar=False).status_code,200)
        expirado=AccessToken(self.client.cookies['dh_access'].value);expirado.set_exp(lifetime=timedelta(seconds=-5))
        self.client.cookies['dh_access']=str(expirado)
        r=self.client.post('/api/v1/accounts/auth/refresh/')
        self.assertEqual(r.status_code,204);self.assertFalse(r.cookies['dh_access']['max-age'])
        self.client.cookies['dh_access']=str(expirado)
        self.assertEqual(self.login().status_code,200)

    def test_escopos_de_cliente_e_admin_nao_se_misturam(self):
        self.login(self.admin,admin=False)
        self.client.cookies['dh_admin_access']=self.client.cookies['dh_access'].value
        self.assertEqual(self.client.get('/api/v1/accounts/admin/auth/me/').status_code,401)

    def test_cargo_sem_permissoes_sem_areas_sensiveis(self):
        self.assertEqual(self.login(self.staff).status_code,200)
        for url in ['/api/v1/admin/backups/backups/','/api/v1/admin/financeiro/despesas/','/api/v1/accounts/admin/configuracoes/seguranca/']:
            self.assertEqual(self.client.get(url).status_code,403,url)
        self.assertEqual(self.client.get('/api/v1/accounts/admin/auth/me/').status_code,200)

    def test_permissao_de_cargo_leitura_sem_criar(self):
        self.cargo.permissoes.add(Permission.objects.get(content_type__app_label='financeiro',codename='view_despesa'))
        self.login(self.staff)
        self.assertEqual(self.client.get('/api/v1/admin/financeiro/despesas/').status_code,200)
        self.assertEqual(self.client.post('/api/v1/admin/financeiro/despesas/',{}).status_code,403)

    def test_mfa_somente_senha_nao_autentica(self):
        import pyotp
        f=self.admin.funcionario;f.dois_fatores_ativo=True;f.totp_segredo=cifra().encrypt(pyotp.random_base32().encode()).decode();f.save()
        r=self.login();self.assertEqual(r.status_code,400);self.assertTrue(r.data['mfa_required'])
        self.assertNotIn('dh_admin_access',r.cookies)

    def test_mfa_totp_nao_reutiliza_codigo(self):
        import pyotp
        segredo=pyotp.random_base32();f=self.admin.funcionario
        f.dois_fatores_ativo=True;f.totp_segredo=cifra().encrypt(segredo.encode()).decode();f.save()
        codigo=pyotp.TOTP(segredo).now()
        self.assertEqual(self.login(codigo=codigo).status_code,200)
        self.assertEqual(self.login(codigo=codigo).status_code,400)

    def test_mfa_preparacao_confirmacao_e_recuperacao(self):
        import pyotp
        from django.contrib.sessions.models import Session
        nativo=Client();nativo.force_login(self.admin)
        chave_nativa=nativo.session.session_key
        self.assertTrue(Session.objects.filter(session_key=chave_nativa).exists())
        self.login()
        r=self.client.post('/api/v1/accounts/admin/configuracoes/dois-fatores/',{'senha_atual':'Audit!Password2026'},format='json')
        self.assertEqual(r.status_code,200)
        segredo=pyotp.parse_uri(r.data['uri']).secret
        self.admin.funcionario.refresh_from_db();self.assertNotIn(segredo,self.admin.funcionario.totp_pendente)
        r=self.client.patch('/api/v1/accounts/admin/configuracoes/dois-fatores/',{'senha_atual':'Audit!Password2026','codigo':pyotp.TOTP(segredo).now(),'dois_fatores_ativo':True},format='json')
        self.assertEqual(r.status_code,200);codigos=r.data['codigos_recuperacao'];self.assertEqual(len(codigos),8)
        self.assertFalse(Session.objects.filter(session_key=chave_nativa).exists())
        self.assertEqual(self.login(codigo=codigos[0]).status_code,200)
        self.assertEqual(self.login(codigo=codigos[0]).status_code,400)

    def test_django_admin_respeita_mfa(self):
        import pyotp
        f=self.admin.funcionario;segredo=pyotp.random_base32();f.dois_fatores_ativo=True;f.totp_segredo=cifra().encrypt(segredo.encode()).decode();f.save()
        cliente=Client()
        sem=cliente.post('/admin/login/',{'username':self.admin.username,'password':'Audit!Password2026'})
        self.assertEqual(sem.status_code,200);self.assertNotIn('_auth_user_id',cliente.session)
        com=cliente.post('/admin/login/',{'username':self.admin.username,'password':'Audit!Password2026','codigo':pyotp.TOTP(segredo).now()})
        self.assertEqual(com.status_code,302)

    def test_cpf_cnpj_fora_da_configuracao_publica(self):
        r=self.client.get('/api/v1/configuracao/')
        self.assertNotIn('cpf',r.data);self.assertNotIn('cnpj',r.data)

    def test_anexo_html_recusado(self):
        self.client.force_authenticate(self.admin)
        r=self.client.post('/api/v1/admin/financeiro/despesas/',{'nome':'Documento','categoria':'outros','valor':1,'data':'2026-10-17','forma_pagamento':self.cash.pk,'anexo':SimpleUploadedFile('arquivo.html',b'<script>alert(1)</script>',content_type='text/html')},format='multipart')
        self.assertEqual(r.status_code,400)

    def test_documento_privado_requer_permissao(self):
        from PIL import Image
        buffer=io.BytesIO();Image.new('RGB',(2,2)).save(buffer,format='PNG')
        self.client.force_authenticate(self.admin)
        r=self.client.post('/api/v1/admin/financeiro/despesas/',{'nome':'Documento','categoria':'outros','valor':1,'data':'2026-10-17','forma_pagamento':self.cash.pk,'anexo':SimpleUploadedFile('arquivo.png',buffer.getvalue(),content_type='image/png')},format='multipart')
        self.assertEqual(r.status_code,201,str(r.data));self.assertNotIn('/media/',r.data['anexo'])
        d=Despesa.objects.get(pk=r.data['id']);self.assertTrue(Path(d.anexo.path).exists())
        url=f'/api/v1/admin/financeiro/despesas/{d.pk}/download_anexo/'
        anon=APIClient();self.assertIn(anon.get(url).status_code,(401,403))
        self.client.force_authenticate(self.staff);self.assertEqual(self.client.get(url).status_code,403)

    def test_idempotencia_preserva_um_pedido_e_um_debito_de_estoque(self):
        self.client.get('/api/v1/accounts/csrf/')
        headers={'HTTP_IDEMPOTENCY_KEY':'pedido-unico-teste'}
        um=self.client.post('/api/v1/pedidos/',self.payload(),format='json',**headers)
        dois=self.client.post('/api/v1/pedidos/',self.payload(),format='json',**headers)
        self.assertEqual(um.status_code,201,str(um.data));self.assertEqual(dois.status_code,201)
        self.assertEqual(um.data['numero'],dois.data['numero']);self.assertEqual(Pedido.objects.count(),1)
        self.product.refresh_from_db();self.assertEqual(self.product.estoque,99)
        payload=self.payload();payload['nome_contato']='Outro'
        self.assertEqual(self.client.post('/api/v1/pedidos/',payload,format='json',**headers).status_code,409)

    def test_checkout_logado_com_origem_e_idempotencia(self):
        self.client.force_authenticate(self.user)
        headers = {'HTTP_ORIGIN': 'http://localhost:3000', 'HTTP_IDEMPOTENCY_KEY': 'checkout-cliente-logado'}
        with override_settings(CORS_ALLOWED_ORIGINS=['http://localhost:3000']):
            primeiro = self.client.post('/api/v1/pedidos/', self.payload(), format='json', **headers)
            repetido = self.client.post('/api/v1/pedidos/', self.payload(), format='json', **headers)
        self.assertEqual(primeiro.status_code, 201, str(primeiro.data))
        self.assertEqual(primeiro['Access-Control-Allow-Origin'], 'http://localhost:3000')
        self.assertEqual(repetido.status_code, 201, str(repetido.data))
        self.assertEqual(primeiro.data['numero'], repetido.data['numero'])
        self.assertEqual(Pedido.objects.count(), 1)

    def test_chave_idempotente_isolada_por_sessao(self):
        self.client.get('/api/v1/accounts/csrf/')
        outra=APIClient();outra.get('/api/v1/accounts/csrf/')
        headers={'HTTP_IDEMPOTENCY_KEY':'pedido-sessoes-distintas'}
        um=self.client.post('/api/v1/pedidos/',self.payload(),format='json',**headers)
        dois=outra.post('/api/v1/pedidos/',self.payload(),format='json',**headers)
        self.assertNotEqual(um.data['numero'],dois.data['numero'])

    def test_limite_de_taxa_pedidos(self):
        for _ in range(10):self.assertEqual(self.client.post('/api/v1/pedidos/',self.payload(),format='json').status_code,201)
        self.assertEqual(self.client.post('/api/v1/pedidos/',self.payload(),format='json').status_code,429)

    def test_favorito_invalido_e_importacao_invalida_retorna_400(self):
        self.client.force_authenticate(self.user)
        self.assertEqual(self.client.post('/api/v1/favoritos/toggle/',{'produto_id':'invalido'},format='json').status_code,400)
        self.client.force_authenticate(self.admin)
        r=self.client.post('/api/v1/admin/importacao-exportacao/importar/?tipo=produtos&formato=json',{'arquivo':SimpleUploadedFile('produtos.json',b'[1]')},format='multipart')
        self.assertEqual(r.status_code,400)

    def test_planilha_nao_exporta_formula_executavel(self):
        from apps.importacao_exportacao.services import exportar
        Produto.objects.filter(pk=self.product.pk).update(nome='=1+1')
        csv,_,_=exportar('produtos','csv');self.assertIn("'=1+1",csv.decode('utf-8-sig'))
        excel,_,_=exportar('produtos','excel')
        import openpyxl
        workbook=openpyxl.load_workbook(io.BytesIO(excel));cabecalho=[c.value for c in workbook.active[1]]
        celula=workbook.active.cell(2,cabecalho.index('nome')+1);self.assertNotEqual(celula.data_type,'f')

    def test_sessao_com_duracao_invalida_recusada(self):
        self.client.force_authenticate(self.admin)
        for valor in (0,4,1441):
            self.assertEqual(self.client.patch('/api/v1/accounts/admin/configuracoes/seguranca/',{'tempo_sessao_minutos':valor},format='json').status_code,400)

    def test_vitrine_compacta_e_categoria_com_paginacao(self):
        Produto.objects.bulk_create([Produto(nome=f'Produto {i}',slug=f'p-{i}',categoria=self.cat,preco=10) for i in range(29)])
        with CaptureQueriesContext(connection) as queries:r=self.client.get('/api/v1/vitrine/')
        self.assertEqual(r.status_code,200);self.assertEqual(r.data['results'][0]['produtos_count'],30)
        self.assertEqual(len(r.data['results'][0]['produtos_preview']),4)
        self.assertLessEqual(len(queries),4)
        pagina=self.client.get('/api/v1/produtos/?categoria__slug=security-cat')
        self.assertEqual(pagina.data['count'],30);self.assertIsNotNone(pagina.data['next'])

    def test_listagem_pedidos_sem_n_mais_um(self):
        self.client.force_authenticate(self.user)
        for _ in range(5):self.client.post('/api/v1/pedidos/',self.payload(),format='json')
        with CaptureQueriesContext(connection) as queries:r=self.client.get('/api/v1/pedidos/')
        self.assertEqual(r.status_code,200)
        individuais=[q for q in queries if 'FROM "catalog_produto"' in q['sql']]
        self.assertLessEqual(len(individuais),1)

    def test_pdf_estatico_aceito_e_javascript_indireto_recusado(self):
        from pypdf import PdfWriter
        from apps.core.uploads import validar_documento
        from rest_framework.exceptions import ValidationError
        pdf=PdfWriter();pdf.add_blank_page(width=100,height=100)
        normal=io.BytesIO();pdf.write(normal)
        self.assertIsNotNone(validar_documento(SimpleUploadedFile('normal.pdf',normal.getvalue())))
        pdf.add_js('app.alert("teste")')
        ativo=io.BytesIO();pdf.write(ativo)
        with self.assertRaises(ValidationError):
            validar_documento(SimpleUploadedFile('ativo.pdf',ativo.getvalue()))

    def test_restaurar_nao_revalida_sessao_nem_regride_numero(self):
        from apps.backups.services import restaurar_backup
        from apps.orders.models import SequenciaPedido
        self.client.force_authenticate(self.user)
        pedido=self.client.post('/api/v1/pedidos/',self.payload(),format='json')
        self.assertEqual(pedido.status_code,201)
        self.login()
        sessao=SessaoUsuario.objects.get(usuario=self.admin,revogada_em__isnull=True)
        fixture=[{'model':'orders.sequenciapedido','pk':1,'fields':{'ultimo_numero':0}}]
        restaurar_backup(io.BytesIO(json.dumps(fixture).encode()))
        sessao.refresh_from_db()
        self.assertIsNotNone(sessao.revogada_em)
        self.assertEqual(SequenciaPedido.objects.get(pk=1).ultimo_numero,int(pedido.data['numero']))

    def test_django_admin_limita_tentativas(self):
        from apps.accounts.forms import MfaAdminAuthenticationForm
        from django.test import RequestFactory
        request=RequestFactory().post('/admin/login/')
        for _ in range(10):
            MfaAdminAuthenticationForm(request,data={'username':'ausente','password':'invalida'}).is_valid()
        formulario=MfaAdminAuthenticationForm(request,data={'username':self.admin.username,'password':'Audit!Password2026'})
        self.assertFalse(formulario.is_valid())
        self.assertIn('Muitas tentativas',str(formulario.errors))

    def test_django_admin_recusa_funcionario_desativado(self):
        from apps.accounts.forms import MfaAdminAuthenticationForm
        from django.test import RequestFactory
        cliente=Client();cliente.force_login(self.admin)
        self.assertEqual(cliente.get('/admin/').status_code,200)
        Funcionario.objects.filter(usuario=self.admin).update(ativo=False)
        self.assertEqual(cliente.get('/admin/').status_code,302)
        formulario=MfaAdminAuthenticationForm(RequestFactory().post('/admin/login/'),data={'username':self.admin.username,'password':'Audit!Password2026'})
        self.assertFalse(formulario.is_valid())
        self.assertIn('desativado',str(formulario.errors))
