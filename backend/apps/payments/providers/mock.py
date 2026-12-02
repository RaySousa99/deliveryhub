import base64
import io
import uuid
from datetime import timedelta
from decimal import Decimal

import qrcode
from django.utils import timezone

from .base import PixCharge, PixProvider


class MockPixProvider(PixProvider):
    """Implementação inicial sem gateway real: gera QR Code/copia-e-cola fictícios,
    suficiente para desenvolver e demonstrar o fluxo de checkout ponta a ponta."""

    def criar_cobranca(self, *, pedido_numero: str, valor: Decimal) -> PixCharge:
        identificador = f"MOCK-{uuid.uuid4().hex[:12].upper()}"
        copia_e_cola = f"00020126580014BR.GOV.BCB.PIX0136{identificador}520400005303986540{valor}5802BR6009MOCKCITY62070503***6304MOCK"
        qr_code_base64 = self._gerar_qr_code_png(copia_e_cola)
        return PixCharge(
            identificador=identificador,
            qr_code_base64=qr_code_base64,
            copia_e_cola=copia_e_cola,
            expira_em=timezone.now() + timedelta(minutes=30),
        )

    def consultar_status(self, identificador: str) -> str:
        return "pendente"

    @staticmethod
    def _gerar_qr_code_png(conteudo: str) -> str:
        """PNG real (não só o texto codificado) — escaneável, mesmo que o pagamento
        em si seja fictício, pra a tela de checkout mostrar um QR de verdade."""
        imagem = qrcode.make(conteudo)
        buffer = io.BytesIO()
        imagem.save(buffer, format="PNG")
        return base64.b64encode(buffer.getvalue()).decode()
