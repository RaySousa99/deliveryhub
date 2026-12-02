from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

from django.core.cache import cache
from django.db import close_old_connections, connections
from django.test import TransactionTestCase
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.catalog.models import Categoria, Produto
from apps.customers.models import Cliente
from apps.payments.models import FormaPagamento
from apps.store.models import ConfiguracaoLoja
from .models import Pedido


class PedidosSimultaneosTests(TransactionTestCase):
    def setUp(self):
        cache.clear()
        ConfiguracaoLoja.objects.create(nome_empresa='Loja de teste', status_manual=True)
        self.usuario = User.objects.create_user(username='concorrencia@example.test')
        self.cliente = Cliente.objects.create(usuario=self.usuario, nome='Cliente teste', telefone='11999999999')
        categoria = Categoria.objects.create(nome='Teste', slug='teste')
        self.produto = Produto.objects.create(nome='Produto teste', slug='teste', categoria=categoria, preco='19.90', controla_estoque=True, estoque=10)
        pagamento, _ = FormaPagamento.objects.get_or_create(tipo='dinheiro', defaults={'nome_exibicao': 'Dinheiro', 'ativo': True})
        self.payload = {'nome_contato': 'Cliente teste', 'telefone_contato': '11999999999', 'tipo_atendimento': 'retirada', 'forma_pagamento_id': pagamento.pk, 'itens': [{'produto_id': self.produto.pk, 'quantidade': 1}]}

    def executar(self, quantidade, caminho='/api/v1/pedidos/', chave=None):
        barreira = Barrier(quantidade)

        def enviar(_):
            close_old_connections()
            try:
                client = APIClient()
                client.force_authenticate(self.usuario)
                client.raise_request_exception = False
                barreira.wait(timeout=15)
                headers = {'HTTP_IDEMPOTENCY_KEY': chave} if chave else {}
                resposta = client.post(caminho, self.payload if caminho == '/api/v1/pedidos/' else {}, format='json', **headers)
                return resposta.status_code, getattr(resposta, 'data', {})
            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=quantidade) as executor:
            return list(executor.map(enviar, range(quantidade)))

    def test_dez_pedidos_simultaneos_numeracao_e_estoque(self):
        respostas = self.executar(10)
        self.assertEqual([status for status, _ in respostas], [201] * 10, str(respostas))
        self.assertEqual(len({dados['numero'] for _, dados in respostas}), 10)
        self.assertEqual(Pedido.objects.count(), 10)
        self.produto.refresh_from_db()
        self.assertEqual(self.produto.estoque, 0)

    def test_mesma_solicitacao_simultanea_cria_um_pedido(self):
        respostas = self.executar(6, chave='checkout-concorrente-teste')
        self.assertEqual([status for status, _ in respostas], [201] * 6, str(respostas))
        self.assertEqual(len({dados['numero'] for _, dados in respostas}), 1)
        self.assertEqual(Pedido.objects.count(), 1)
        self.produto.refresh_from_db()
        self.assertEqual(self.produto.estoque, 9)

    def test_cancelamentos_simultaneos_restituem_estoque_uma_vez(self):
        client = APIClient()
        client.force_authenticate(self.usuario)
        criado = client.post('/api/v1/pedidos/', self.payload, format='json')
        self.assertEqual(criado.status_code, 201, str(criado.data))
        respostas = self.executar(6, caminho=f"/api/v1/pedidos/{criado.data['numero']}/cancelar/")
        self.assertTrue(all(status in (200, 400) for status, _ in respostas), str(respostas))
        self.assertIn(200, [status for status, _ in respostas])
        self.produto.refresh_from_db()
        self.assertEqual(self.produto.estoque, 10)
        self.assertEqual(Pedido.objects.get().status, 'cancelado')
