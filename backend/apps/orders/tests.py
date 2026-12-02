from pathlib import Path
from decimal import Decimal
from datetime import timedelta
from django.test import TestCase, TransactionTestCase
from django.test.runner import DiscoverRunner
from django.utils import timezone
from django.core.cache import cache
from rest_framework.test import APIClient
from apps.accounts.models import User, Funcionario, Cargo
from apps.customers.models import Cliente, Endereco
from apps.catalog.models import Categoria, Produto, GrupoAdicional, ItemAdicional
from apps.payments.models import FormaPagamento
from apps.orders.models import Pedido
from apps.orders.services import avancar_status_pedido
from apps.delivery.models import AreaEntrega, CidadeEntrega, ConfiguracaoEntrega
from unittest.mock import patch
from apps.delivery.localidades import LocalidadeError
from apps.store.models import ConfiguracaoLoja
from apps.promotions.models import Cupom

OBSERVATIONS = []

class SystemAudit(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.category = Categoria.objects.create(nome='Auditoria', slug='audit')
        cls.product = Produto.objects.create(nome='Produto auditoria', slug='audit', categoria=cls.category, preco=Decimal('20.00'))
        cls.cash, _ = FormaPagamento.objects.update_or_create(tipo='dinheiro', defaults={'nome_exibicao': 'Dinheiro', 'ativo': True})
        cls.user = User.objects.create_user(username='audit@example.test', email='audit@example.test', password='Audit!Password2026')
        cls.customer = Cliente.objects.create(usuario=cls.user, nome='Auditoria', telefone='11999999999')
        cls.admin = User.objects.create_user(username='admin@example.test', email='admin@example.test', password='Audit!Password2026', is_staff=True,is_superuser=True)
        cls.employee = Funcionario.objects.create(usuario=cls.admin)
        ConfiguracaoLoja.objects.create(nome_empresa='Auditoria', status_manual=True)
        CidadeEntrega.objects.create(codigo_ibge='1234567',nome='Teste',estado='SP')
        ConfiguracaoEntrega.objects.update_or_create(pk=1,defaults={'ativa':True,'taxa_entrega':5})

    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.client.raise_request_exception = False
        def cep(entrada):
            codigo=entrada.replace('-','')
            if codigo not in ('13500000','13500001','13000000'):
                raise LocalidadeError('CEP inválido.')
            return {'cep':codigo,'ibge':'7654321' if codigo=='13000000' else '1234567','localidade':'Outra Cidade' if codigo=='13000000' else 'Teste','uf':'SP','bairro':'Jardim' if codigo=='13500001' else 'Centro','logradouro':'Rua A'}
        mock=patch('apps.delivery.services.consultar_cep',side_effect=cep)
        mock.start();self.addCleanup(mock.stop)

    def payload(self, **changes):
        data = {'nome_contato':'Auditoria', 'telefone_contato':'11999999999', 'tipo_atendimento':'retirada', 'forma_pagamento_id':self.cash.pk, 'itens':[{'produto_id':self.product.pk,'quantidade':1}]}
        data.update(changes)
        return data

    def create_order(self, **changes):
        return self.client.post('/api/v1/pedidos/', self.payload(**changes), format='json')

    def reject(self, response):
        self.assertIn(response.status_code, (400,403,404,409), str(getattr(response, 'data', ''))[:500])

    def test_01_guest_checkout(self):
        r = self.create_order()
        self.assertEqual(r.status_code,201,str(r.data))
        self.assertEqual(Decimal(r.data['total']),Decimal('20'))

    def test_02_server_price_authority(self):
        r = self.create_order(total='0.01',itens=[{'produto_id':self.product.pk,'quantidade':2,'preco_unitario':'0.01'}])
        self.assertEqual(r.status_code,201,str(r.data))
        self.assertEqual(Decimal(r.data['total']),Decimal('40'))

    def test_03_empty_order(self): self.reject(self.create_order(itens=[]))
    def test_04_negative_quantity(self): self.reject(self.create_order(itens=[{'produto_id':self.product.pk,'quantidade':-1}]))
    def test_05_delivery_without_address(self): self.reject(self.create_order(tipo_atendimento='delivery'))
    def test_06_unavailable_product(self):
        self.product.disponivel=False; self.product.save()
        self.reject(self.create_order())
    def test_07_hidden_product(self):
        self.product.oculto=True; self.product.save()
        self.reject(self.create_order())
    def test_08_deleted_product(self):
        self.product.excluir()
        self.reject(self.create_order())
    def test_09_zero_stock(self):
        self.product.controla_estoque=True; self.product.estoque=0; self.product.save()
        self.reject(self.create_order())
    def test_10_insufficient_stock(self):
        self.product.controla_estoque=True; self.product.estoque=1; self.product.save()
        self.reject(self.create_order(itens=[{'produto_id':self.product.pk,'quantidade':2}]))
    def test_11_stock_decrement(self):
        self.product.controla_estoque=True; self.product.estoque=5; self.product.save()
        r=self.create_order(); self.assertEqual(r.status_code,201,str(r.data))
        self.product.refresh_from_db(); self.assertEqual(self.product.estoque,4)
    def test_12_closed_store(self):
        c=ConfiguracaoLoja.carregar(); c.status_manual=False; c.save()
        self.reject(self.create_order())
    def test_13_disabled_pickup(self):
        self.product.disponivel_retirada=False; self.product.save()
        self.reject(self.create_order())
    def test_14_required_options(self):
        GrupoAdicional.objects.create(produto=self.product,nome='Obrigatorio',obrigatorio=True,quantidade_minima=1,quantidade_maxima=1)
        self.reject(self.create_order())
    def test_15_foreign_option(self):
        other=Produto.objects.create(nome='Outro',slug='other',categoria=self.category,preco=10)
        group=GrupoAdicional.objects.create(produto=other,nome='Extras')
        extra=ItemAdicional.objects.create(grupo=group,nome='Extra alheio',preco_adicional=1)
        self.reject(self.create_order(itens=[{'produto_id':self.product.pk,'quantidade':1,'adicionais':[{'item_adicional_id':extra.pk,'quantidade':1}]}]))
    def test_16_option_limit(self):
        group=GrupoAdicional.objects.create(produto=self.product,nome='Extras',quantidade_maxima=1)
        extra=ItemAdicional.objects.create(grupo=group,nome='Extra',preco_adicional=1)
        self.reject(self.create_order(itens=[{'produto_id':self.product.pk,'quantidade':1,'adicionais':[{'item_adicional_id':extra.pk,'quantidade':99}]}]))
    def test_17_delivery_minimum(self):
        ConfiguracaoEntrega.objects.filter(pk=1).update(pedido_minimo=100)
        self.reject(self.create_order(tipo_atendimento='delivery',endereco={'cep':'13500000','logradouro':'Rua A','numero':'1','bairro':'Centro','cidade':'Teste','estado':'SP'}))
    def test_18_outside_delivery_area(self):
        AreaEntrega.objects.create(nome='Centro',tipo='bairro',bairro='Centro',taxa_entrega=5,principal=True)
        self.reject(self.create_order(tipo_atendimento='delivery',endereco={'cep':'13000000','logradouro':'Rua A','numero':'1','bairro':'Centro','cidade':'Outra Cidade','estado':'SP'}))
    def test_19_disabled_payment(self):
        self.cash.ativo=False; self.cash.save()
        self.reject(self.create_order())
    def test_20_blocked_customer(self):
        self.customer.bloqueado=True; self.customer.save()
        self.client.force_authenticate(self.user)
        self.reject(self.create_order())
    def test_21_anonymous_order_privacy(self):
        r=self.create_order(); self.assertEqual(r.status_code,201,str(r.data))
        other=APIClient(); r=other.get('/api/v1/pedidos/'+r.data['numero']+'/')
        self.assertIn(r.status_code,(401,403,404),'Dados do pedido expostos sem autenticacao: '+str(r.data)[:350])
    def test_22_list_requires_login(self):
        self.assertIn(self.client.get('/api/v1/pedidos/').status_code,(401,403))
    def test_23_customer_signup_and_cookie(self):
        r=self.client.post('/api/v1/accounts/auth/registro/',{'nome':'Novo Cliente','email':'new@example.test','telefone':'11988888888','senha':'Audit!Password2026'},format='json')
        self.assertEqual(r.status_code,201,str(r.data)); self.assertIn('dh_access',r.cookies)
        self.assertEqual(self.client.get('/api/v1/accounts/auth/me/').status_code,200)
    def test_24_admin_login(self):
        r=self.client.post('/api/v1/accounts/admin/auth/login/',{'email':'admin@example.test','senha':'Audit!Password2026'},format='json')
        self.assertEqual(r.status_code,200,str(r.data)); self.assertIn('dh_admin_access',r.cookies)
        self.assertEqual(self.client.get('/api/v1/accounts/admin/auth/me/').status_code,200)
    def test_25_customer_cannot_login_admin(self):
        r=self.client.post('/api/v1/accounts/admin/auth/login/',{'email':'audit@example.test','senha':'Audit!Password2026'},format='json')
        self.assertEqual(r.status_code,401)
    def test_26_admin_routes_protected(self):
        from django.urls import get_resolver, URLResolver
        def paths(patterns,prefix=''):
            for p in patterns:
                path=prefix+str(p.pattern)
                if isinstance(p,URLResolver): yield from paths(p.url_patterns,path)
                else: yield path.replace('^','').replace('$','')
        for path in sorted(set(paths(get_resolver().url_patterns))):
            if not path.startswith('api/v1/admin/') or any(s in path for s in ('(?','<','\\','.')): continue
            r=self.client.get('/'+path)
            OBSERVATIONS.append({'mode':'anonymous-admin','path':'/'+path,'status':r.status_code})
            with self.subTest(path=path): self.assertIn(r.status_code,(401,403,405))
    def test_27_admin_get_routes(self):
        from django.urls import get_resolver, URLResolver
        def paths(patterns,prefix=''):
            for p in patterns:
                path=prefix+str(p.pattern)
                if isinstance(p,URLResolver): yield from paths(p.url_patterns,path)
                else: yield path.replace('^','').replace('$','')
        self.client.force_authenticate(self.admin)
        self.create_order()
        for path in sorted(set(paths(get_resolver().url_patterns))):
            if not path.startswith('api/v1/admin/') or any(s in path for s in ('(?','<','\\','.')): continue
            r=self.client.get('/'+path)
            OBSERVATIONS.append({'mode':'admin','path':'/'+path,'status':r.status_code,'detail':str(getattr(r,'data',''))[:200] if r.status_code>=500 else ''})
            with self.subTest(path=path): self.assertLess(r.status_code,500)
    def test_28_coupon_expired(self):
        Cupom.objects.create(codigo='EXPIRED',tipo_desconto='valor_fixo',valor=5,valido_de=timezone.now()-timedelta(days=2),valido_ate=timezone.now()-timedelta(days=1))
        self.reject(self.create_order(cupom_codigo='EXPIRED'))
    def test_29_coupon_product_scope(self):
        coupon=Cupom.objects.create(codigo='SCOPED',tipo_desconto='percentual',valor=50,aplicacao='produtos',valido_de=timezone.now()-timedelta(days=1),valido_ate=timezone.now()+timedelta(days=1))
        coupon.produtos.add(self.product)
        other=Produto.objects.create(nome='Outro',slug='other',categoria=self.category,preco=100)
        r=self.create_order(cupom_codigo='SCOPED',itens=[{'produto_id':self.product.pk,'quantidade':1},{'produto_id':other.pk,'quantidade':1}])
        self.assertEqual(r.status_code,201,str(r.data))
        self.assertEqual(Decimal(r.data['desconto']),Decimal('10'),'Cupom restrito a produto desconta todo o carrinho')
    def test_30_cancel_own_order(self):
        self.client.force_authenticate(self.user)
        r=self.create_order(); self.assertEqual(r.status_code,201,str(r.data))
        r=self.client.post('/api/v1/pedidos/'+r.data['numero']+'/cancelar/',{},format='json')
        self.assertEqual(r.status_code,200,str(r.data)); self.assertEqual(r.data['status'],'cancelado')
    def test_31_cannot_cancel_preparing(self):
        self.client.force_authenticate(self.user)
        r=self.create_order(); p=Pedido.objects.get(numero=r.data['numero']); p.status='preparando'; p.save()
        self.reject(self.client.post('/api/v1/pedidos/'+p.numero+'/cancelar/',{},format='json'))
    def test_32_pickup_status_skips_delivery(self):
        r=self.create_order(); p=Pedido.objects.get(numero=r.data['numero']); p.status='pronto'; p.save()
        avancar_status_pedido(p); self.assertEqual(p.status,'entregue')
    def test_33_customer_cannot_read_other_address(self):
        address=Endereco.objects.create(cliente=self.customer,logradouro='Rua A',numero='1',bairro='Centro',cidade='Teste',estado='SP')
        other=User.objects.create_user(username='other',password='Audit!Password2026')
        Cliente.objects.create(usuario=other,nome='Outro',telefone='11977777777')
        self.client.force_authenticate(other)
        self.assertEqual(self.client.get('/api/v1/enderecos/'+str(address.pk)+'/').status_code,404)
    def test_34_inactive_admin_refresh(self):
        r=self.client.post('/api/v1/accounts/admin/auth/login/',{'email':'admin@example.test','senha':'Audit!Password2026'},format='json')
        self.assertEqual(r.status_code,200,str(r.data))
        self.employee.ativo=False; self.employee.save()
        r=self.client.post('/api/v1/accounts/admin/auth/refresh/',{},format='json')
        self.assertIn(r.status_code,(401,403),'Funcionario desativado ainda renova token')
    def test_35_admin_csrf(self):
        c=APIClient(enforce_csrf_checks=True)
        csrf=c.get('/api/v1/accounts/csrf/').data['csrfToken']
        c.credentials(HTTP_X_CSRFTOKEN=csrf)
        r=c.post('/api/v1/accounts/admin/auth/login/',{'email':'admin@example.test','senha':'Audit!Password2026'},format='json')
        self.assertEqual(r.status_code,200,str(r.data))
        r=c.patch('/api/v1/accounts/admin/auth/me/',{'nome':'Alterado sem CSRF'},format='json',HTTP_ORIGIN='https://untrusted.example')
        self.assertEqual(r.status_code,403)
    def test_37_two_factor_activation_unavailable(self):
        self.client.force_authenticate(self.admin)
        r=self.client.patch('/api/v1/accounts/admin/configuracoes/dois-fatores/',{'dois_fatores_ativo':True},format='json')
        self.assertEqual(r.status_code,400)
        self.employee.refresh_from_db()
        self.assertFalse(self.employee.dois_fatores_ativo)

    def test_38_guest_can_track_own_order(self):
        r=self.create_order()
        self.assertEqual(r.status_code,201)
        self.assertEqual(self.client.get('/api/v1/pedidos/'+r.data['numero']+'/').status_code,200)
        cookie='dh_pedido_'+r.data['numero']
        self.client.cookies[cookie]='assinatura-adulterada'
        self.assertEqual(self.client.get('/api/v1/pedidos/'+r.data['numero']+'/').status_code,404)

    def test_39_cancel_restores_stock_once(self):
        self.product.controla_estoque=True; self.product.estoque=2; self.product.save()
        self.client.force_authenticate(self.user)
        r=self.create_order(); numero=r.data['numero']
        self.product.refresh_from_db(); self.assertEqual(self.product.estoque,1)
        self.assertEqual(self.client.post(f'/api/v1/pedidos/{numero}/cancelar/',{},format='json').status_code,200)
        self.product.refresh_from_db(); self.assertEqual(self.product.estoque,2)
        self.reject(self.client.post(f'/api/v1/pedidos/{numero}/cancelar/',{},format='json'))
        self.product.refresh_from_db(); self.assertEqual(self.product.estoque,2)

    def test_40_duplicate_lines_share_stock(self):
        self.product.controla_estoque=True; self.product.estoque=1; self.product.save()
        self.reject(self.create_order(itens=[{'produto_id':self.product.pk,'quantidade':1}]*2))
        self.product.refresh_from_db(); self.assertEqual(self.product.estoque,1)

    def test_41_validation_rolls_back_stock(self):
        self.product.controla_estoque=True; self.product.estoque=3; self.product.save()
        GrupoAdicional.objects.create(produto=self.product,nome='Obrigatório',obrigatorio=True,quantidade_minima=1)
        self.reject(self.create_order())
        self.product.refresh_from_db(); self.assertEqual(self.product.estoque,3)
        self.assertEqual(Pedido.objects.count(),0)

    def test_42_delivery_inside_area(self):
        AreaEntrega.objects.create(nome='Centro',tipo='bairro',bairro='Centro',taxa_entrega=5,pedido_minimo=10,principal=True)
        r=self.create_order(tipo_atendimento='delivery',endereco={'cep':'13500000','logradouro':'Rua A','numero':'1','bairro':'centro','cidade':'Teste','estado':'SP'})
        self.assertEqual(r.status_code,201,str(r.data)); self.assertEqual(Decimal(r.data['total']),25)

    def test_43_guest_csrf_bootstrap(self):
        client=APIClient(enforce_csrf_checks=True)
        self.assertEqual(client.post('/api/v1/pedidos/',self.payload(),format='json').status_code,403)
        token=client.get('/api/v1/accounts/csrf/').data['csrfToken']
        client.credentials(HTTP_X_CSRFTOKEN=token)
        self.assertEqual(client.post('/api/v1/pedidos/',self.payload(),format='json',HTTP_ORIGIN='http://localhost:3000').status_code,201)

    def test_44_coupon_preview_matches_order(self):
        coupon=Cupom.objects.create(codigo='PREVIEW',tipo_desconto='percentual',valor=50,aplicacao='produtos',valido_de=timezone.now()-timedelta(days=1),valido_ate=timezone.now()+timedelta(days=1))
        coupon.produtos.add(self.product)
        other=Produto.objects.create(nome='Outro',slug='other',categoria=self.category,preco=100)
        itens=[{'produto_id':self.product.pk,'quantidade':1},{'produto_id':other.pk,'quantidade':1}]
        preview=self.client.post('/api/v1/cupons/validar/',{'codigo':'PREVIEW','subtotal':0.01,'itens':itens,'tipo_atendimento':'retirada'},format='json')
        self.assertEqual(preview.status_code,200,str(preview.data))
        order=self.create_order(itens=itens,cupom_codigo='PREVIEW')
        self.assertEqual(preview.data['desconto'],order.data['desconto']); self.assertEqual(Decimal(preview.data['desconto']),10)

    def test_45_wrong_customer_cannot_read_order(self):
        self.client.force_authenticate(self.user)
        r=self.create_order()
        other=APIClient(); other.force_authenticate(self.admin)
        self.assertEqual(other.get('/api/v1/pedidos/'+r.data['numero']+'/').status_code,404)

    def test_46_refresh_session_duration(self):
        from apps.accounts.models import ConfiguracaoSeguranca
        from rest_framework_simplejwt.tokens import AccessToken
        ConfiguracaoSeguranca.objects.create(tempo_sessao_minutos=90)
        self.client.post('/api/v1/accounts/admin/auth/login/',{'email':'admin@example.test','senha':'Audit!Password2026'},format='json')
        r=self.client.post('/api/v1/accounts/admin/auth/refresh/',{},format='json')
        self.assertEqual(r.status_code,204)
        token=AccessToken(r.cookies['dh_admin_access'].value)
        self.assertEqual(token['exp']-token['iat'],90*60)

    def test_47_mock_pix_rejected_in_production(self):
        from django.test import override_settings
        pix,_=FormaPagamento.objects.get_or_create(tipo='pix',defaults={'nome_exibicao':'PIX'})
        with override_settings(DEBUG=False,PIX_PROVIDER='apps.payments.providers.mock.MockPixProvider'):
            self.reject(self.create_order(forma_pagamento_id=pix.pk))
            response=self.client.get('/api/v1/formas-pagamento/')
            self.assertNotIn('pix',[p['tipo'] for p in response.data['results']])

    def test_48_backup_schedule_available(self):
        self.client.force_authenticate(self.admin)
        r=self.client.patch('/api/v1/admin/backups/configuracao/',{'automatico_ativo':True},format='json')
        self.assertEqual(r.status_code,200)
        self.assertTrue(r.data['automatico_ativo'])
        self.assertIsNotNone(r.data['proxima_execucao'])

    def test_49_store_hours_and_override(self):
        from datetime import datetime, time
        from zoneinfo import ZoneInfo
        from apps.store.services import loja_aberta
        from apps.store.models import HorarioFuncionamento, JanelaHorario
        config=ConfiguracaoLoja.carregar(); config.status_manual=None; config.save()
        h=HorarioFuncionamento.objects.create(dia_semana=0,fechado=False)
        JanelaHorario.objects.create(horario=h,abre_em=time(22),fecha_em=time(2))
        self.assertTrue(loja_aberta(datetime(2026,10,20,1,tzinfo=ZoneInfo('America/Sao_Paulo'))))
        self.assertFalse(loja_aberta(datetime(2026,10,20,3,tzinfo=ZoneInfo('America/Sao_Paulo'))))

    def test_51_legacy_order_does_not_restore_unreserved_stock(self):
        from apps.orders.models import ItemPedido
        self.product.controla_estoque=True; self.product.estoque=5; self.product.save()
        self.client.force_authenticate(self.user)
        order=Pedido.objects.create(numero='legacy',cliente=self.customer,nome_contato='Legado',telefone_contato='11999999999',tipo_atendimento='retirada',forma_pagamento=self.cash,total=20)
        ItemPedido.objects.create(pedido=order,produto=self.product,nome_produto='Produto',preco_unitario=20,quantidade=1)
        self.assertEqual(self.client.post('/api/v1/pedidos/legacy/cancelar/',{},format='json').status_code,200)
        self.product.refresh_from_db(); self.assertEqual(self.product.estoque,5)

    def test_54_seed_demo_is_repeatable(self):
        import tempfile
        from django.test import override_settings
        from django.core.management import call_command
        from io import StringIO
        from apps.store.models import HorarioFuncionamento, JanelaHorario
        with tempfile.TemporaryDirectory() as media, override_settings(MEDIA_ROOT=media):
            call_command('seed_demo',stdout=StringIO())
            call_command('seed_demo',stdout=StringIO())
        self.assertEqual(HorarioFuncionamento.objects.count(),7)
        self.assertEqual(JanelaHorario.objects.count(),7)

    def test_55_delivery_quote_uses_default_fee(self):
        ConfiguracaoEntrega.objects.filter(pk=1).update(taxa_entrega=12)
        endereco={'cep':'13500001','logradouro':'Rua A','numero':'1','bairro':'Jardim'}
        quote=self.client.post('/api/v1/entrega/cotar/',{'subtotal':20,'endereco':endereco},format='json')
        self.assertEqual(quote.status_code,200,str(quote.data))
        order=self.create_order(tipo_atendimento='delivery',endereco=endereco)
        self.assertEqual(order.status_code,201,str(order.data))
        self.assertEqual(Decimal(quote.data['taxa_entrega']),12)
        self.assertEqual(quote.data['taxa_entrega'],order.data['taxa_entrega'])

    def test_56_large_order_rejected_without_server_error(self):
        self.product.preco=Decimal('99999999.99'); self.product.save()
        self.reject(self.create_order(itens=[{'produto_id':self.product.pk,'quantidade':10000}]))
        self.assertEqual(Pedido.objects.count(),0)

    def test_57_pedidos_recebem_numeros_sequenciais(self):
        primeiro=self.create_order(); segundo=self.create_order()
        self.assertEqual(primeiro.status_code,201)
        self.assertEqual(segundo.status_code,201)
        self.assertEqual(primeiro.data['numero'],'000001')
        self.assertEqual(segundo.data['numero'],'000002')

    def test_59_sequencia_respeita_numeros_antigos_sem_renomear(self):
        import importlib
        from django.apps import apps
        antigo=Pedido.objects.create(numero='000040',nome_contato='Antigo',telefone_contato='11999999999',tipo_atendimento='retirada',forma_pagamento=self.cash)
        aleatorio=Pedido.objects.create(numero='a47994e96a5a50aed08b',nome_contato='Antigo',telefone_contato='11999999999',tipo_atendimento='retirada',forma_pagamento=self.cash)
        importlib.import_module('apps.orders.migrations.0004_sequenciapedido').iniciar_sequencia(apps,None)
        resposta=self.create_order()
        self.assertEqual(resposta.status_code,201)
        self.assertEqual(resposta.data['numero'],'000041')
        antigo.refresh_from_db();aleatorio.refresh_from_db()
        self.assertEqual(antigo.numero,'000040')
        self.assertEqual(aleatorio.numero,'a47994e96a5a50aed08b')

class InvalidIngredientAudit(TransactionTestCase):
    def _fixture(self):
        cache.clear()
        category=Categoria.objects.create(nome='Audit',slug='audit')
        product=Produto.objects.create(nome='Audit',slug='audit',categoria=category,preco=20,controla_estoque=True,estoque=1)
        ConfiguracaoLoja.objects.update_or_create(pk=1,defaults={'nome_empresa':'Audit','status_manual':True})
        cash,_=FormaPagamento.objects.get_or_create(tipo='dinheiro',defaults={'nome_exibicao':'Dinheiro'})
        return {'nome_contato':'Audit','telefone_contato':'11999999999','tipo_atendimento':'retirada','forma_pagamento_id':cash.pk,'itens':[{'produto_id':product.pk,'quantidade':1}]}

    def _parallel_posts(self, path, payloads):
        from concurrent.futures import ThreadPoolExecutor
        from threading import Barrier
        from django.db import connections, close_old_connections
        barrier=Barrier(len(payloads))
        def post(payload):
            close_old_connections()
            try:
                client=APIClient(); client.raise_request_exception=False
                barrier.wait(timeout=10)
                return client.post(path,payload,format='json').status_code
            finally:
                connections.close_all()
        with ThreadPoolExecutor(max_workers=len(payloads)) as pool:
            return sorted(pool.map(post,payloads))

    def test_50_concurrent_last_stock(self):
        payload=self._fixture()
        self.assertEqual(self._parallel_posts('/api/v1/pedidos/',[payload,payload]),[201,400])
        self.assertEqual(Produto.objects.get(slug='audit').estoque,0)
        self.assertEqual(Pedido.objects.count(),1)

    def test_58_concurrent_sequence_with_different_products(self):
        payload=self._fixture()
        categoria=Categoria.objects.get(slug='audit')
        outro=Produto.objects.create(nome='Outro',slug='outro',categoria=categoria,preco=20)
        segundo={**payload,'itens':[{'produto_id':outro.pk,'quantidade':1}]}
        self.assertEqual(self._parallel_posts('/api/v1/pedidos/',[payload,segundo]),[201,201])
        self.assertEqual(sorted(Pedido.objects.values_list('numero',flat=True)),['000001','000002'])

    def test_52_concurrent_coupon_limit(self):
        payload=self._fixture()
        Produto.objects.filter(slug='audit').update(estoque=2)
        Cupom.objects.create(codigo='LIMIT',tipo_desconto='valor_fixo',valor=1,limite_uso_total=1,valido_de=timezone.now()-timedelta(days=1),valido_ate=timezone.now()+timedelta(days=1))
        payload['cupom_codigo']='LIMIT'
        self.assertEqual(self._parallel_posts('/api/v1/pedidos/',[payload,payload]),[201,400])
        self.assertEqual(Cupom.objects.get(codigo='LIMIT').usos_realizados,1)
        self.assertEqual(Produto.objects.get(slug='audit').estoque,1)

    def test_53_concurrent_first_admin(self):
        cache.clear()
        ConfiguracaoLoja.objects.create(nome_empresa='Audit',status_manual=True)
        payload={'nome':'Audit','sobrenome':'Admin','empresa':'Audit','email':'first@example.test','whatsapp':'11999999999','senha':'Audit!Password2026'}
        other={**payload,'email':'second@example.test'}
        self.assertEqual(self._parallel_posts('/api/v1/accounts/admin/primeiro-acesso/',[payload,other]),[201,409])
        self.assertEqual(User.objects.filter(is_staff=True,is_superuser=True).count(),1)

    def test_36_unknown_ingredient(self):
        cache.clear()
        category=Categoria.objects.create(nome='Audit',slug='audit')
        product=Produto.objects.create(nome='Audit',slug='audit',categoria=category,preco=20)
        ConfiguracaoLoja.objects.update_or_create(pk=1, defaults={'nome_empresa':'Audit','status_manual':True})
        cash,_=FormaPagamento.objects.get_or_create(tipo='dinheiro',defaults={'nome_exibicao':'Dinheiro'})
        client=APIClient(); client.raise_request_exception=False
        r=client.post('/api/v1/pedidos/',{'nome_contato':'Audit','telefone_contato':'11999999999','tipo_atendimento':'retirada','forma_pagamento_id':cash.pk,'itens':[{'produto_id':product.pk,'quantidade':1,'ingredientes_removidos_ids':[99999999]}]},format='json')
        self.assertIn(r.status_code,(400,403,404,409),'Ingrediente inexistente gera HTTP '+str(r.status_code))

