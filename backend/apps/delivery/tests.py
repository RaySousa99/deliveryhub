from decimal import Decimal
from unittest.mock import patch
from django.test import TestCase
from django.core.cache import cache
from rest_framework.test import APIClient
from apps.accounts.models import User
from apps.catalog.models import Produto,Categoria
from apps.payments.models import FormaPagamento
from apps.orders.models import Pedido
from apps.store.models import ConfiguracaoLoja
from .models import ConfiguracaoEntrega,CidadeEntrega,BloqueioEntrega
from .localidades import LocalidadeError,consultar_cep


class EntregaTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.admin=User.objects.create_user(username='entrega',password='Audit!Password2026',is_staff=True,is_superuser=True)
        cls.cidade=CidadeEntrega.objects.create(codigo_ibge='3550308',nome='São Paulo',estado='SP')
        ConfiguracaoEntrega.objects.update_or_create(pk=1,defaults={'ativa':True,'taxa_entrega':Decimal('7.50'),'pedido_minimo':0})
        ConfiguracaoLoja.objects.create(nome_empresa='Loja',status_manual=True)
        categoria=Categoria.objects.create(nome='Categoria',slug='categoria')
        cls.produto=Produto.objects.create(nome='Produto',slug='produto',categoria=categoria,preco=20,controla_estoque=True,estoque=10)
        cls.pagamento,_=FormaPagamento.objects.get_or_create(tipo='dinheiro',defaults={'nome_exibicao':'Dinheiro'})

    def setUp(self):
        cache.clear()
        self.client=APIClient();self.admin_client=APIClient();self.admin_client.force_authenticate(self.admin)
        self.endereco={'cep':'01001000','logradouro':'Praça da Sé','numero':'1','bairro':'Sé','cidade':'São Paulo','estado':'SP'}
        self.dados={'cep':'01001-000','logradouro':'Praça da Sé','bairro':'Sé','localidade':'São Paulo','uf':'SP','ibge':'3550308'}
        self.mock=patch('apps.delivery.services.consultar_cep',return_value=self.dados);self.mock.start();self.addCleanup(self.mock.stop)

    def cotar(self):return self.client.post('/api/v1/entrega/cotar/',{'subtotal':40,'endereco':self.endereco},format='json')
    def comprar(self):return self.client.post('/api/v1/pedidos/',{'nome_contato':'Cliente','telefone_contato':'11999999999','tipo_atendimento':'delivery','endereco':self.endereco,'forma_pagamento_id':self.pagamento.pk,'itens':[{'produto_id':self.produto.pk,'quantidade':2}]},format='json')

    def test_taxa_padrao_igual_cotacao_e_pedido(self):
        quote=self.cotar();order=self.comprar()
        self.assertEqual(quote.status_code,200,str(quote.data));self.assertEqual(order.status_code,201,str(order.data))
        self.assertEqual(quote.data['taxa_entrega'],'7.50');self.assertEqual(order.data['taxa_entrega'],'7.50')
        self.assertEqual(order.data['total'],'47.50')

    def test_cotacao_e_pedido_com_centavos_e_numero_alfanumerico(self):
        from apps.customers.models import Cliente, Endereco
        usuario = User.objects.create_user(username='cliente-entrega', email='entrega@example.test')
        cliente = Cliente.objects.create(usuario=usuario, nome='Cliente', telefone='11999999999')
        self.client.force_authenticate(usuario)
        self.endereco['salvar'] = True
        self.produto.preco = Decimal('19.90')
        self.produto.save(update_fields=['preco'])
        for numero in ['1', '12345', '12A', 'S/N']:
            with self.subTest(numero=numero):
                self.endereco['numero'] = numero
                cotacao = self.client.post('/api/v1/entrega/cotar/', {'subtotal': '59.70', 'endereco': self.endereco}, format='json')
                self.assertEqual(cotacao.status_code, 200, str(cotacao.data))
        pedido = self.client.post('/api/v1/pedidos/', {'nome_contato': 'Cliente', 'telefone_contato': '11999999999', 'tipo_atendimento': 'delivery', 'endereco': self.endereco, 'forma_pagamento_id': self.pagamento.pk, 'itens': [{'produto_id': self.produto.pk, 'quantidade': 3}]}, format='json')
        self.assertEqual(pedido.status_code, 201, str(pedido.data))
        self.assertEqual(pedido.data['subtotal'], '59.70')
        self.assertEqual(pedido.data['total'], '67.20')
        self.assertEqual(Pedido.objects.get().cliente_id, cliente.pk)
        self.assertEqual(Endereco.objects.get(cliente=cliente).numero, 'S/N')

    def test_sem_cidades_desativa_entrega(self):
        CidadeEntrega.objects.all().delete()
        self.assertFalse(self.client.get('/api/v1/entrega/configuracao/').data['disponivel'])
        self.assertEqual(self.comprar().status_code,400)

    def test_cidade_desmarcada_desativa_entrega(self):
        CidadeEntrega.objects.all().update(ativa=False)
        self.assertFalse(self.client.get('/api/v1/entrega/configuracao/').data['disponivel'])

    def test_desativacao_manual_bloqueia_api(self):
        r=self.admin_client.patch('/api/v1/admin/delivery/configuracao/',{'ativa':False},format='json')
        self.assertEqual(r.status_code,200);self.assertFalse(r.data['disponivel'])
        self.assertEqual(self.cotar().status_code,400);self.assertEqual(self.comprar().status_code,400)
        self.produto.refresh_from_db();self.assertEqual(self.produto.estoque,10)

    def test_cep_de_outra_cidade_rejeitado_mesmo_com_nome_adulterado(self):
        self.dados.update(ibge='3509502',localidade='Campinas')
        self.assertEqual(self.comprar().status_code,400)
        self.assertEqual(Pedido.objects.count(),0)

    def test_cidade_informada_precisa_combinar_com_cep(self):
        self.endereco['cidade']='Campinas'
        self.assertEqual(self.cotar().status_code,400)

    def test_bairro_adulterado_rejeitado(self):
        self.endereco['bairro']='Outro'
        self.assertEqual(self.comprar().status_code,400)

    def test_bloqueio_cep_exato(self):
        BloqueioEntrega.objects.create(nome='Restrito',cidade=self.cidade,cep_inicial='01001000',cep_final='01001000')
        self.assertEqual(self.cotar().status_code,400);self.assertEqual(self.comprar().status_code,400)

    def test_faixa_cep_inclusive(self):
        BloqueioEntrega.objects.create(nome='Restrito',cep_inicial='01000000',cep_final='01001000')
        self.assertEqual(self.cotar().status_code,400)

    def test_bloqueio_inativo_nao_impede(self):
        BloqueioEntrega.objects.create(nome='Restrito',cep_inicial='01001000',cep_final='01001000',ativo=False)
        self.assertEqual(self.comprar().status_code,201)

    def test_bloqueio_outro_municipio_nao_impede(self):
        outra=CidadeEntrega.objects.create(codigo_ibge='3509502',nome='Campinas',estado='SP')
        BloqueioEntrega.objects.create(nome='Restrito',cidade=outra,cep_inicial='01001000',cep_final='01001000')
        self.assertEqual(self.comprar().status_code,201)

    def test_nome_bairro_bloqueado_tambem_recusado(self):
        BloqueioEntrega.objects.create(nome='Restrito',bairro='Sé',cep_inicial='01002000',cep_final='01002000')
        self.assertEqual(self.comprar().status_code,400)

    def test_frete_gratis_configurado(self):
        ConfiguracaoEntrega.objects.filter(pk=1).update(frete_gratis_acima_de=40)
        self.assertEqual(self.comprar().data['taxa_entrega'],'0.00')

    def test_pedido_minimo_preserva_estoque(self):
        ConfiguracaoEntrega.objects.filter(pk=1).update(pedido_minimo=50)
        self.assertEqual(self.comprar().status_code,400)
        self.produto.refresh_from_db();self.assertEqual(self.produto.estoque,10)

    def test_falha_validacao_cep_nao_libera_pedido(self):
        with patch('apps.delivery.services.consultar_cep',side_effect=LocalidadeError('Consulta indisponível')):
            self.assertEqual(self.comprar().status_code,400)

    def test_taxa_negativa_rejeitada(self):
        r=self.admin_client.patch('/api/v1/admin/delivery/configuracao/',{'taxa_entrega':'-1'},format='json')
        self.assertEqual(r.status_code,400)

    def test_bloqueio_faixa_invertida_rejeitada(self):
        r=self.admin_client.post('/api/v1/admin/delivery/bloqueios/',{'nome':'Teste','cep_inicial':'01002000','cep_final':'01001000'},format='json')
        self.assertEqual(r.status_code,400)

    def test_bloqueio_hifen_normalizado(self):
        r=self.admin_client.post('/api/v1/admin/delivery/bloqueios/',{'nome':'Teste','cep_inicial':'01001-000','cep_final':'01001-999'},format='json')
        self.assertEqual(r.status_code,201,str(r.data));self.assertEqual(r.data['cep_inicial'],'01001000')

    def test_cadastro_cidade_pelo_cep(self):
        CidadeEntrega.objects.all().delete()
        with patch('apps.delivery.admin_serializers.consultar_cep',return_value=self.dados):
            r=self.admin_client.post('/api/v1/admin/delivery/cidades/',{'cep':'01001000'},format='json')
        self.assertEqual(r.status_code,201,str(r.data));self.assertEqual(r.data['nome'],'São Paulo')
        self.assertTrue(self.client.get('/api/v1/entrega/configuracao/').data['disponivel'])

    def test_cidade_duplicada_rejeitada(self):
        with patch('apps.delivery.admin_serializers.consultar_cep',return_value=self.dados):
            r=self.admin_client.post('/api/v1/admin/delivery/cidades/',{'cep':'01001000'},format='json')
        self.assertEqual(r.status_code,400)

    def test_usuario_anonimo_nao_altera_entrega(self):
        self.assertIn(self.client.patch('/api/v1/admin/delivery/configuracao/',{'ativa':False},format='json').status_code,(401,403))


class ConsultaCepTests(TestCase):
    def setUp(self):cache.clear()

    def test_resposta_ibge_comprimida(self):
        import gzip
        from apps.delivery.localidades import _json
        resposta = {'id': 3550308, 'nome': 'São Paulo'}
        import json
        from unittest.mock import MagicMock
        http = MagicMock()
        http.__enter__.return_value = http
        http.headers = {'Content-Encoding': 'gzip'}
        http.read.return_value = gzip.compress(json.dumps(resposta).encode())
        with patch('apps.delivery.localidades.urlopen', return_value=http):
            self.assertEqual(_json('https://example.test/'), resposta)

    def test_cep_invalido_nao_acessa_rede(self):
        with patch('apps.delivery.localidades._json') as rede:
            with self.assertRaises(LocalidadeError):consultar_cep('ABC01001000')
            rede.assert_not_called()

    def test_cep_nao_encontrado(self):
        with patch('apps.delivery.localidades._json',return_value={'erro':True}):
            with self.assertRaises(LocalidadeError):consultar_cep('99999999')

    def test_consulta_em_cache(self):
        dados={'cep':'01001-000','ibge':'3550308','localidade':'São Paulo','uf':'SP','bairro':'Sé'}
        with patch('apps.delivery.localidades._json',return_value=dados) as rede:
            self.assertEqual(consultar_cep('01001000'),dados)
            self.assertEqual(consultar_cep('01001-000'),dados)
            self.assertEqual(rede.call_count,1)
