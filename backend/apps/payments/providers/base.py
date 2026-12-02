from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal


@dataclass
class PixCharge:
    identificador: str
    qr_code_base64: str
    copia_e_cola: str
    expira_em: datetime | None = None
    chave_pix: str = ''
    nome_beneficiario: str = ''
    banco: str = ''


class PixProvider(ABC):
    """Contrato para geração/consulta de cobranças PIX.

    Trocar de provedor (ex: mock -> Mercado Pago/Efí) é uma questão de apontar
    `settings.PIX_PROVIDER` para outra implementação — o domínio (orders/payments)
    não conhece detalhes do gateway.
    """

    @abstractmethod
    def criar_cobranca(self, *, pedido_numero: str, valor: Decimal) -> PixCharge:
        ...

    @abstractmethod
    def consultar_status(self, identificador: str) -> str:
        ...
