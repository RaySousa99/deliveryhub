"""Identidade da empresa e imagens incorporadas para os e-mails transacionais."""
import io
import hashlib
import re
import warnings
from email.mime.image import MIMEImage
from email.utils import formataddr, parseaddr

from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.utils import timezone
from PIL import Image, ImageOps, UnidentifiedImageError

from apps.store.models import ConfiguracaoLoja

def _logo_cid(imagem):
    return f'marca.{hashlib.sha256(imagem[0]).hexdigest()[:20]}@deliveryhub.email'


def _cor(valor, padrao):
    return valor if isinstance(valor, str) and re.fullmatch(r'#[0-9a-fA-F]{6}', valor) else padrao


def _luminancia(cor):
    canais = [int(cor[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    canais = [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in canais]
    return sum(v * peso for v, peso in zip(canais, (0.2126, 0.7152, 0.0722)))


def _contraste(cor):
    return '#ffffff' if _luminancia(cor) < 0.179 else '#000000'


def _fundo_marca(cores):
    def legibilidade(fundo):
        luminosidade = _luminancia(fundo)
        return min((max(luminosidade, _luminancia(cor)) + 0.05) / (min(luminosidade, _luminancia(cor)) + 0.05) for cor in cores)
    return max(('#ffffff', '#101828', '#667085'), key=legibilidade)


def identidade_email():
    loja = ConfiguracaoLoja.objects.filter(pk=1).first()
    empresa = ' '.join((loja.nome_empresa if loja else '').split()) or 'DeliveryHub'
    primaria = _cor(loja.cor_primaria if loja else '', '#4338ca')
    contato = loja.email_contato if loja else ''
    try:
        validate_email(contato)
    except ValidationError:
        contato = ''
    contexto = {'empresa': empresa, 'cor_primaria': primaria, 'cor_botao_texto': _contraste(primaria),
                'cor_link': primaria if _contraste(primaria) == '#ffffff' else '#344054',
                'contato': contato, 'ano': timezone.localdate().year, 'logo_cid': '',
                'marca_parte1': '', 'marca_parte2': '', 'marca_cor1': '#0ea5e9', 'marca_cor2': '#101828', 'marca_fundo': '#ffffff'}
    imagem = None
    if loja and loja.logo_tipo == 'texto':
        contexto.update(marca_parte1=loja.logo_texto_parte1.strip(), marca_parte2=loja.logo_texto_parte2.strip(),
                        marca_cor1=_cor(loja.logo_texto_cor1, '#0ea5e9'), marca_cor2=_cor(loja.logo_texto_cor2, '#101828'))
        cores = [contexto[cor] for parte, cor in (('marca_parte1', 'marca_cor1'), ('marca_parte2', 'marca_cor2')) if contexto[parte]]
        contexto['marca_fundo'] = _fundo_marca(cores) if cores else '#ffffff'
    elif loja and loja.logo:
        imagem = _preparar_logo(loja.logo)
        if imagem:
            _, largura, altura = imagem
            escala = min(192 / largura, 64 / altura, 1)
            contexto.update(logo_cid=_logo_cid(imagem), logo_largura=max(1, round(largura * escala)), logo_altura=max(1, round(altura * escala)))
    return contexto, imagem


def _preparar_logo(arquivo):
    try:
        with arquivo.open('rb') as origem:
            dados = origem.read(8 * 1024 * 1024 + 1)
        if len(dados) > 8 * 1024 * 1024:
            return None
        with warnings.catch_warnings():
            warnings.simplefilter('error', Image.DecompressionBombWarning)
            with Image.open(io.BytesIO(dados)) as original:
                if original.width * original.height > 20_000_000:
                    return None
                imagem = ImageOps.exif_transpose(original)
                imagem.thumbnail((384, 128), Image.Resampling.LANCZOS)
                limpa = Image.new('RGBA', imagem.size)
                limpa.paste(imagem.convert('RGBA'))
                destino = io.BytesIO()
                limpa.save(destino, format='PNG', optimize=True)
                return destino.getvalue(), limpa.width, limpa.height
    except (OSError, ValueError, UnidentifiedImageError, Image.DecompressionBombError, Image.DecompressionBombWarning):
        return None


def remetente_identificado(endereco, empresa, finalidade='Recuperar senha'):
    return formataddr((f'{empresa} | {finalidade}', parseaddr(endereco)[1]))


def incorporar_logo(email, imagem):
    if imagem is None:
        return
    anexo = MIMEImage(imagem[0], _subtype='png')
    anexo.add_header('Content-ID', f'<{_logo_cid(imagem)}>')
    anexo.add_header('Content-Disposition', 'inline', filename='logo.png')
    email.mixed_subtype = 'related'
    email.attach(anexo)
