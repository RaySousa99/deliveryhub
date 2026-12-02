from dataclasses import dataclass
from decimal import Decimal
import unicodedata
from django.db.models import Q
from .models import ConfiguracaoEntrega, CidadeEntrega, BloqueioEntrega
from .localidades import consultar_cep, LocalidadeError


@dataclass
class ResultadoFrete:
    area: CidadeEntrega | None
    taxa_entrega: Decimal
    frete_gratis: bool
    pedido_minimo: Decimal


class EntregaInvalidaError(Exception):
    pass


def _normalizar(texto):
    return ''.join(c for c in unicodedata.normalize('NFKD', texto.strip().casefold()) if not unicodedata.combining(c))


def entrega_disponivel():
    return ConfiguracaoEntrega.carregar().ativa and CidadeEntrega.objects.filter(ativa=True).exists()


def calcular_frete(subtotal: Decimal, endereco=None):
    config = ConfiguracaoEntrega.carregar()
    if not config.ativa or not CidadeEntrega.objects.filter(ativa=True).exists():
        raise EntregaInvalidaError('A entrega está indisponível. Escolha retirada ou consumo no local.')
    cidade = None
    if endereco is not None:
        try:
            dados = consultar_cep(endereco.get('cep', ''))
        except LocalidadeError as exc:
            raise EntregaInvalidaError(str(exc))
        cidade = CidadeEntrega.objects.filter(codigo_ibge=str(dados['ibge']), estado=dados['uf'], ativa=True).first()
        if cidade is None:
            raise EntregaInvalidaError('Não realizamos entregas na cidade deste CEP.')
        for campo, oficial in (('cidade', dados['localidade']), ('estado', dados['uf'])):
            if endereco.get(campo) and _normalizar(endereco[campo]) != _normalizar(oficial):
                raise EntregaInvalidaError('A cidade e o estado precisam corresponder ao CEP informado.')
            endereco[campo] = oficial
        bairro_oficial = dados.get('bairro', '')
        if bairro_oficial:
            if endereco.get('bairro') and _normalizar(endereco['bairro']) != _normalizar(bairro_oficial):
                raise EntregaInvalidaError('O bairro informado não corresponde ao CEP. Confira seu endereço.')
            endereco['bairro'] = bairro_oficial
        cep = endereco['cep'].replace('-', '')
        bloqueios = BloqueioEntrega.objects.filter(ativo=True).filter(Q(cidade=cidade) | Q(cidade__isnull=True))
        if any(b.cep_inicial <= cep <= b.cep_final or (b.bairro and _normalizar(b.bairro) == _normalizar(endereco.get('bairro', ''))) for b in bloqueios):
            raise EntregaInvalidaError('Não realizamos entregas neste bairro ou CEP. Escolha retirada.')
        if subtotal < config.pedido_minimo:
            raise EntregaInvalidaError(f'Pedido mínimo para entrega: R$ {config.pedido_minimo}.')
    gratis = config.frete_gratis_acima_de is not None and subtotal >= config.frete_gratis_acima_de
    return ResultadoFrete(cidade, Decimal('0') if gratis else config.taxa_entrega, gratis, config.pedido_minimo)
