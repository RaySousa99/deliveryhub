import uuid

from apps.payments.models import FormaPagamento
from apps.payments.pix_qrcode import gerar_payload_pix, gerar_qr_code_base64, normalizar_chave_pix
from apps.store.models import ConfiguracaoLoja
from .base import PixCharge, PixProvider


class ManualPixProvider(PixProvider):
    """PIX estático com a chave da loja; conferência manual do recebimento."""

    def criar_cobranca(self, *, pedido_numero, valor):
        forma = FormaPagamento.objects.get(tipo=FormaPagamento.Tipo.PIX, ativo=True)
        if not forma.pix_chave.strip():
            raise ValueError('A chave PIX da loja ainda não foi configurada. Escolha outra forma de pagamento.')
        chave = normalizar_chave_pix(forma.pix_chave)
        config = ConfiguracaoLoja.carregar()
        nome = forma.pix_nome_beneficiario.strip() or config.nome_empresa
        payload = gerar_payload_pix(chave=chave, nome=nome, cidade=config.cidade, valor=valor, txid=pedido_numero)
        return PixCharge(
            identificador=f'MANUAL-{uuid.uuid4().hex}',
            qr_code_base64=gerar_qr_code_base64(payload),
            copia_e_cola=payload,
            chave_pix=chave,
            nome_beneficiario=nome,
            banco=forma.pix_banco,
        )

    def consultar_status(self, identificador):
        # Enviar comprovante ou abrir o WhatsApp não prova a liquidação bancária.
        return 'pendente'
