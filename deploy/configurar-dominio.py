"""Gera somente o override de domínio do Caddy; nunca imprime as outras variáveis."""
import re
import sys
from pathlib import Path


def main():
    arquivo = Path(__file__).resolve().parents[1] / '.env.production'
    try:
        linhas = arquivo.read_text(encoding='utf-8-sig').splitlines()
    except OSError:
        sys.exit('Arquivo .env.production não encontrado ou sem permissão de leitura.')
    dominios = [linha.split('=', 1)[1].strip().strip("\"'") for linha in linhas
                if linha.startswith('DELIVERYHUB_DOMAIN=')]
    if len(dominios) != 1:
        sys.exit('Defina DELIVERYHUB_DOMAIN uma única vez no arquivo .env.production.')
    dominio = dominios[0].lower()
    if (len(dominio) > 253 or dominio == 'loja.exemplo.com.br'
            or not re.fullmatch(r'(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}', dominio)):
        sys.exit('Domínio inválido: use somente o domínio real, sem protocolo, porta ou caminho.')
    print('[Service]')
    print(f'Environment=DELIVERYHUB_DOMAIN={dominio}')


if __name__ == '__main__':
    main()
