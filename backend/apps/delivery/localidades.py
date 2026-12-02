import json
import gzip
import re
from urllib.request import urlopen, Request
from urllib.error import URLError
from django.core.cache import cache


class LocalidadeError(ValueError):
    pass


def _json(url):
    try:
        with urlopen(Request(url, headers={'Accept': 'application/json', 'User-Agent': 'DeliveryHub/1.0'}), timeout=6) as response:
            conteudo = response.read()
            if response.headers.get('Content-Encoding', '').lower() == 'gzip' or conteudo.startswith(b'\x1f\x8b'):
                conteudo = gzip.decompress(conteudo)
            return json.loads(conteudo)
    except (URLError, OSError, ValueError):
        raise LocalidadeError('Não foi possível consultar os endereços agora. Tente novamente em instantes.')


def consultar_cep(cep):
    if not re.fullmatch(r'\d{5}-?\d{3}', cep or '', flags=re.ASCII):
        raise LocalidadeError('Informe um CEP válido com 8 dígitos.')
    cep = cep.replace('-', '')
    chave = f'entrega:cep:{cep}'
    dados = cache.get(chave)
    if dados is None:
        dados = _json(f'https://viacep.com.br/ws/{cep}/json/')
        if not isinstance(dados, dict) or dados.get('erro') or not re.fullmatch(r'[0-9]{7}', str(dados.get('ibge', ''))) or not dados.get('localidade') or not re.fullmatch('[A-Z]{2}', str(dados.get('uf', ''))):
            raise LocalidadeError('CEP não encontrado. Confira o CEP do endereço.')
        if re.sub(r'\D', '', dados.get('cep', '')) != cep:
            raise LocalidadeError('Não foi possível confirmar o CEP informado.')
        cache.set(chave, dados, 86400)
    return dados


def listar_municipios(uf):
    uf = str(uf).upper()
    if uf not in ('AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'):
        raise LocalidadeError('Selecione um estado válido.')
    chave = f'entrega:municipios:{uf}'
    dados = cache.get(chave)
    if dados is None:
        dados = _json(f'https://servicodados.ibge.gov.br/api/v1/localidades/estados/{uf}/municipios?orderBy=nome')
        if not isinstance(dados, list) or not dados:
            raise LocalidadeError('Não foi possível carregar as cidades desse estado.')
        try:
            dados = [{'codigo_ibge': str(item['id']), 'nome': item['nome'], 'estado': uf} for item in dados]
        except (KeyError, TypeError):
            raise LocalidadeError('Não foi possível carregar as cidades desse estado.')
        cache.set(chave, dados, 86400)
    return dados
