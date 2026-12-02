"""Gera o payload PIX "Copia e Cola" (padrão BR Code / EMV, especificação do Bacen) e o
QR Code correspondente para a chave PIX da própria loja — usado na aba Formas de
Pagamento de Configurações e no checkout. É um QR estático real e escaneável por
qualquer banco, não uma imagem decorativa."""

import base64
import io
from decimal import Decimal
import re
import unicodedata
import uuid
from django.core.validators import validate_email
from django.core.exceptions import ValidationError

import qrcode

GUI_PIX = "br.gov.bcb.pix"


def normalizar_chave_pix(chave):
    chave = chave.strip()
    if '@' in chave:
        chave = chave.lower()
        try:
            validate_email(chave)
        except ValidationError:
            raise ValueError('Informe uma chave PIX de e-mail válida.')
        if not chave.isascii() or len(chave) > 77:
            raise ValueError('A chave PIX precisa ter até 77 caracteres ASCII.')
        return chave
    if chave.startswith('+'):
        chave = re.sub(r'[\s().-]', '', chave)
        if re.fullmatch(r'\+[1-9][0-9]{1,14}', chave):
            return chave
    elif re.fullmatch(r'[0-9./\s-]+', chave):
        digitos = re.sub(r'\D', '', chave)
        if len(digitos) in (11, 14):
            return digitos
    else:
        try:
            return str(uuid.UUID(chave))
        except ValueError:
            pass
    raise ValueError('Informe uma chave PIX CPF/CNPJ, e-mail, telefone com +DDI ou chave aleatória válida.')


def _texto_emv(texto, limite, padrao):
    texto = unicodedata.normalize('NFKD', texto or '').encode('ascii', 'ignore').decode().upper()
    texto = re.sub(r'[^A-Z0-9 $%*+./:-]', '', texto)
    return ' '.join(texto.split())[:limite] or padrao


def _tlv(id_: str, valor: str) -> str:
    tamanho = len(valor.encode('utf-8'))
    if tamanho > 99:
        raise ValueError('Campo PIX excede o tamanho permitido.')
    return f"{id_}{tamanho:02d}{valor}"


def _crc16_ccitt(payload: str) -> str:
    poly = 0x1021
    crc = 0xFFFF
    for byte in payload.encode("utf-8"):
        crc ^= byte << 8
        for _ in range(8):
            if crc & 0x8000:
                crc = ((crc << 1) ^ poly) & 0xFFFF
            else:
                crc = (crc << 1) & 0xFFFF
    return f"{crc:04X}"


def gerar_payload_pix(chave: str, nome: str, cidade: str, valor: Decimal | None = None, txid: str = '***') -> str:
    chave = normalizar_chave_pix(chave)
    nome = _texto_emv(nome, 25, 'LOJA')
    cidade = _texto_emv(cidade, 15, 'BRASIL')
    if txid != '***' and not re.fullmatch(r'[A-Za-z0-9]{1,25}', txid):
        raise ValueError('Identificador PIX inválido.')
    if valor is not None and (not valor.is_finite() or valor <= 0 or len(f'{valor:.2f}') > 13 or valor != valor.quantize(Decimal('0.01'))):
        raise ValueError('O valor do pagamento PIX precisa ser positivo e ter até duas casas decimais.')

    conta_pix = _tlv("00", GUI_PIX) + _tlv("01", chave)

    campos = [
        _tlv("00", "01"),  # Payload Format Indicator
        _tlv("26", conta_pix),  # Merchant Account Information — PIX
        _tlv("52", "0000"),  # Merchant Category Code
        _tlv("53", "986"),  # Moeda: Real (ISO 4217)
    ]
    if valor is not None:
        campos.append(_tlv("54", f"{valor:.2f}"))
    campos += [
        _tlv("58", "BR"),
        _tlv("59", nome),
        _tlv("60", cidade),
        _tlv("62", _tlv("05", txid)),
    ]

    payload_sem_crc = "".join(campos) + "6304"
    return payload_sem_crc + _crc16_ccitt(payload_sem_crc)


def gerar_qr_code_base64(payload: str) -> str:
    imagem = qrcode.make(payload)
    buffer = io.BytesIO()
    imagem.save(buffer, format="PNG")
    return base64.b64encode(buffer.getvalue()).decode()
