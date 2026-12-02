import base64
import binascii
import io
from decimal import Decimal
from datetime import timedelta

from django.core.management import call_command
from django.test import TestCase, override_settings
from django.utils import timezone
from PIL import Image
import zxingcpp
from rest_framework.test import APIClient

from apps.catalog.models import Categoria, Produto
from apps.orders.models import Pedido
from apps.store.models import ConfiguracaoLoja
from .models import FormaPagamento, TransacaoPix
from .pix_qrcode import gerar_payload_pix, normalizar_chave_pix
from .admin_serializers import FormaPagamentoAdminSerializer


def campos(payload):
    resultado = {}
    posicao = 0
    while posicao < len(payload):
        campo = payload[posicao:posicao + 2]
        tamanho = int(payload[posicao + 2:posicao + 4])
        valor = payload[posicao + 4:posicao + 4 + tamanho]
        assert len(valor) == tamanho
        resultado[campo] = valor
        posicao += 4 + tamanho
    assert posicao == len(payload)
    return resultado


@override_settings(PIX_PROVIDER='apps.payments.providers.manual.ManualPixProvider')
class PixManualTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        ConfiguracaoLoja.objects.create(nome_empresa='Café São João',cidade='São Paulo',status_manual=True)
        categoria=Categoria.objects.create(nome='Teste',slug='teste')
        cls.produto=Produto.objects.create(nome='Produto PIX',slug='produto-pix',categoria=categoria,preco=Decimal('23.40'),controla_estoque=True,estoque=10)
        cls.pix,_=FormaPagamento.objects.update_or_create(tipo='pix',defaults={'ativo':True,'nome_exibicao':'PIX','pix_chave':'recebimento@example.com','pix_nome_beneficiario':'José da Silva','pix_banco':'Banco da Loja'})

    def pedido(self):
        return APIClient().post('/api/v1/pedidos/',{'nome_contato':'Cliente','telefone_contato':'11999999999','tipo_atendimento':'retirada','forma_pagamento_id':self.pix.pk,'itens':[{'produto_id':self.produto.pk,'quantidade':2}]},format='json')

    def test_payload_usa_chave_valor_txid_e_crc_validos(self):
        resposta=self.pedido()
        self.assertEqual(resposta.status_code,201,str(resposta.data))
        pix=resposta.data['transacao_pix']; payload=pix['copia_e_cola']; tlv=campos(payload)
        self.assertEqual(campos(tlv['26']),{'00':'br.gov.bcb.pix','01':'recebimento@example.com'})
        self.assertEqual(tlv['54'],'46.80')
        self.assertEqual(tlv['59'],'JOSE DA SILVA')
        self.assertEqual(tlv['60'],'SAO PAULO')
        self.assertEqual(campos(tlv['62'])['05'],resposta.data['numero'])
        self.assertEqual(tlv['63'],f'{binascii.crc_hqx(payload[:-4].encode(),0xFFFF):04X}')
        self.assertIsNone(pix['expira_em'])
        self.assertEqual(pix['chave_pix'],'recebimento@example.com')
        self.assertEqual(pix['status'],'pendente')

    def test_qr_code_decodifica_exatamente_o_copia_e_cola(self):
        resposta=self.pedido()
        self.assertEqual(resposta.status_code,201)
        pix=resposta.data['transacao_pix']
        imagem=Image.open(io.BytesIO(base64.b64decode(pix['qr_code_base64'])))
        lido=zxingcpp.read_barcode(imagem)
        self.assertIsNotNone(lido)
        self.assertEqual(lido.text,pix['copia_e_cola'])

    def test_pix_sem_chave_rejeitado_e_estoque_preservado(self):
        self.pix.pix_chave='';self.pix.save()
        resposta=self.pedido()
        self.assertEqual(resposta.status_code,400)
        self.assertEqual(Pedido.objects.count(),0)
        self.produto.refresh_from_db();self.assertEqual(self.produto.estoque,10)

    def test_pix_mal_configurado_retorna_400(self):
        self.pix.pix_chave='chave-invalida';self.pix.save()
        self.assertEqual(self.pedido().status_code,400)

    def test_alteracao_da_chave_nao_altera_cobranca_anterior(self):
        self.assertEqual(self.pedido().status_code,201)
        transacao=TransacaoPix.objects.get();payload=transacao.copia_e_cola
        self.pix.pix_chave='outra@example.com';self.pix.save()
        transacao.refresh_from_db()
        self.assertEqual(transacao.copia_e_cola,payload)
        self.assertEqual(transacao.chave_pix,'recebimento@example.com')

    @override_settings(DEBUG=False)
    def test_pix_configurado_funciona_em_producao(self):
        self.assertEqual(self.pedido().status_code,201)

    def test_normalizacao_chaves(self):
        self.assertEqual(normalizar_chave_pix('  Cliente@EXAMPLE.COM '),'cliente@example.com')
        self.assertEqual(normalizar_chave_pix('+55 (11) 99999-9999'),'+5511999999999')
        self.assertEqual(normalizar_chave_pix('123.456.789-09'),'12345678909')
        self.assertEqual(normalizar_chave_pix('123e4567-e89b-12d3-a456-426614174000'),'123e4567-e89b-12d3-a456-426614174000')

    def test_admin_rejeita_chave_invalida(self):
        serializer=FormaPagamentoAdminSerializer(self.pix,data={'pix_chave':'invalida'},partial=True)
        self.assertFalse(serializer.is_valid());self.assertIn('pix_chave',serializer.errors)

    def test_atualiza_somente_simulados_pendentes(self):
        self.assertEqual(self.pedido().status_code,201)
        transacao=TransacaoPix.objects.get()
        transacao.identificador='MOCK-ANTIGO';transacao.copia_e_cola='simulado';transacao.expira_em=timezone.now()+timedelta(minutes=30);transacao.save()
        call_command('atualizar_pix_simulados',stdout=io.StringIO())
        transacao.refresh_from_db()
        self.assertTrue(transacao.identificador.startswith('MANUAL-'))
        self.assertEqual(campos(campos(transacao.copia_e_cola)['26'])['01'],self.pix.pix_chave)
        transacao.status='pago';transacao.identificador='MOCK-PAGO';transacao.save()
        call_command('atualizar_pix_simulados',stdout=io.StringIO())
        transacao.refresh_from_db();self.assertEqual(transacao.identificador,'MOCK-PAGO')

    def test_admin_qr_sem_valor_e_checkout_com_valor(self):
        preview=FormaPagamentoAdminSerializer(self.pix).data['pix_payload']
        self.assertNotIn('54',campos(preview))
        self.assertEqual(campos(campos(preview)['26'])['01'],self.pix.pix_chave)
        self.assertEqual(campos(self.pedido().data['transacao_pix']['copia_e_cola'])['54'],'46.80')
