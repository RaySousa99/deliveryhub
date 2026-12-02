import csv
import io
import json
import zipfile
from decimal import Decimal, InvalidOperation
from django.db import transaction, IntegrityError, DataError
from django.core.exceptions import ValidationError

import openpyxl

from apps.catalog.models import Categoria, Nicho, Produto
from apps.orders.models import Pedido
from apps.store.models import ConfiguracaoLoja

TIPOS_EXPORTAVEIS = ("produtos", "categorias", "clientes", "pedidos", "configuracoes")
TIPOS_IMPORTAVEIS = ("produtos", "categorias", "clientes", "configuracoes")  # pedidos: só exportação, ver plano
FORMATOS = ("json", "csv", "excel")


@transaction.atomic
def _upsert_validado(modelo, lookup, dados):
    instancia = modelo.objects.filter(**lookup).first()
    criado = instancia is None
    instancia = instancia or modelo(**lookup)
    for campo, valor in dados.items():
        setattr(instancia, campo, valor)
    instancia.full_clean()
    instancia.save()
    return instancia, criado

CONTENT_TYPES = {
    "json": "application/json",
    "csv": "text/csv",
    "excel": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
}
EXTENSOES = {"json": "json", "csv": "csv", "excel": "xlsx"}


def _bool(valor, padrao=False):
    if isinstance(valor, bool):
        return valor
    if valor is None or valor == "":
        return padrao
    return str(valor).strip().lower() in ("1", "true", "sim", "yes", "x")


# --------------------------------------------------------------------------- exportação


def _linhas_produtos():
    campos = [
        "slug", "nome", "categoria_slug", "nicho_slug", "descricao_curta", "descricao",
        "preco", "preco_promocional", "codigo", "sku", "estoque", "controla_estoque",
        "disponivel", "destaque", "tempo_preparo_minutos",
    ]
    linhas = [
        {
            "slug": p.slug,
            "nome": p.nome,
            "categoria_slug": p.categoria.slug if p.categoria_id else "",
            "nicho_slug": p.nicho.slug if p.nicho_id else "",
            "descricao_curta": p.descricao_curta,
            "descricao": p.descricao,
            "preco": str(p.preco),
            "preco_promocional": str(p.preco_promocional) if p.preco_promocional else "",
            "codigo": p.codigo,
            "sku": p.sku or "",
            "estoque": p.estoque,
            "controla_estoque": p.controla_estoque,
            "disponivel": p.disponivel,
            "destaque": p.destaque,
            "tempo_preparo_minutos": p.tempo_preparo_minutos,
        }
        for p in Produto.objects.ativos().select_related("categoria", "nicho")
    ]
    return campos, linhas


def _linhas_categorias():
    campos = ["slug", "nome", "nicho_slug", "descricao", "ativo", "ordem"]
    linhas = [
        {
            "slug": c.slug,
            "nome": c.nome,
            "nicho_slug": c.nicho.slug if c.nicho_id else "",
            "descricao": c.descricao,
            "ativo": c.ativo,
            "ordem": c.ordem,
        }
        for c in Categoria.objects.select_related("nicho")
    ]
    return campos, linhas


def _linhas_clientes():
    from apps.customers.models import Cliente

    campos = ["email", "nome", "telefone", "bloqueado", "criado_em"]
    linhas = [
        {
            "email": c.usuario.email,
            "nome": c.nome,
            "telefone": c.telefone,
            "bloqueado": c.bloqueado,
            "criado_em": c.criado_em.isoformat(),
        }
        for c in Cliente.objects.ativos().select_related("usuario")
    ]
    return campos, linhas


def _linhas_pedidos():
    campos = [
        "numero", "criado_em", "cliente_nome", "telefone_contato", "tipo_atendimento",
        "forma_pagamento_nome", "subtotal", "desconto", "taxa_entrega", "total", "status",
    ]
    linhas = [
        {
            "numero": p.numero,
            "criado_em": p.criado_em.isoformat(),
            "cliente_nome": p.nome_contato,
            "telefone_contato": p.telefone_contato,
            "tipo_atendimento": p.tipo_atendimento,
            "forma_pagamento_nome": p.forma_pagamento.nome_exibicao,
            "subtotal": str(p.subtotal),
            "desconto": str(p.desconto),
            "taxa_entrega": str(p.taxa_entrega),
            "total": str(p.total),
            "status": p.status,
        }
        for p in Pedido.objects.select_related("forma_pagamento").order_by("-criado_em")[:5000]
    ]
    return campos, linhas


CAMPOS_CONFIGURACOES = [
    "nome_empresa", "tipo_pessoa", "cpf", "cnpj", "site", "descricao_curta",
    "whatsapp", "instagram", "facebook", "tiktok", "telefone_contato", "email_contato",
    "cep", "rua", "numero", "complemento", "bairro", "cidade", "estado", "pais",
    "tempo_preparo_padrao_minutos",
]


def _linhas_configuracoes():
    config = ConfiguracaoLoja.carregar()
    linha = {campo: getattr(config, campo) for campo in CAMPOS_CONFIGURACOES}
    return CAMPOS_CONFIGURACOES, [linha]


GERADORES = {
    "produtos": _linhas_produtos,
    "categorias": _linhas_categorias,
    "clientes": _linhas_clientes,
    "pedidos": _linhas_pedidos,
    "configuracoes": _linhas_configuracoes,
}


def _para_json(campos, linhas):
    return json.dumps(linhas, ensure_ascii=False, indent=2, default=str).encode("utf-8")


def _para_csv(campos, linhas):
    buffer = io.StringIO()
    writer = csv.DictWriter(buffer, fieldnames=campos, extrasaction="ignore")
    writer.writeheader()
    for linha in linhas:
        writer.writerow({chave: celula_segura(valor) for chave, valor in linha.items()})
    return buffer.getvalue().encode("utf-8-sig")


def _para_excel(campos, linhas):
    workbook = openpyxl.Workbook()
    planilha = workbook.active
    planilha.append(campos)
    for linha in linhas:
        planilha.append([celula_segura(linha.get(campo, "")) for campo in campos])
    buffer = io.BytesIO()
    workbook.save(buffer)
    return buffer.getvalue()


def exportar(tipo: str, formato: str):
    if tipo not in TIPOS_EXPORTAVEIS:
        raise ValueError(f"Tipo inválido: {tipo}")
    if formato not in FORMATOS:
        raise ValueError(f"Formato inválido: {formato}")

    campos, linhas = GERADORES[tipo]()
    conteudo = {"json": _para_json, "csv": _para_csv, "excel": _para_excel}[formato](campos, linhas)
    nome_arquivo = f"{tipo}.{EXTENSOES[formato]}"
    return conteudo, nome_arquivo, CONTENT_TYPES[formato]


# --------------------------------------------------------------------------- importação


def _ler_arquivo(arquivo, formato: str):
    if arquivo.size > 5 * 1024 * 1024:
        raise ValueError('Envie um arquivo de até 5 MB.')
    conteudo = arquivo.read()
    if formato == "json":
        dados = json.loads(conteudo)
        return dados if isinstance(dados, list) else [dados]
    if formato == "csv":
        texto = conteudo.decode("utf-8-sig")
        return list(csv.DictReader(io.StringIO(texto)))
    if formato == "excel":
        try:
            with zipfile.ZipFile(io.BytesIO(conteudo)) as pacote:
                if len(pacote.infolist()) > 2000 or sum(item.file_size for item in pacote.infolist()) > 50*1024*1024:
                    raise ValueError('Planilha excede os limites permitidos.')
        except zipfile.BadZipFile:
            raise ValueError('Planilha inválida. Envie um arquivo XLSX.')
        workbook = openpyxl.load_workbook(io.BytesIO(conteudo), read_only=True, data_only=True)
        planilha = workbook.active
        linhas_iter = planilha.iter_rows(values_only=True)
        cabecalho = [str(c) for c in next(linhas_iter)]
        return [
            {cabecalho[i]: valor for i, valor in enumerate(linha) if i < len(cabecalho)}
            for linha in linhas_iter
            if any(v is not None for v in linha)
        ]
    raise ValueError(f"Formato inválido: {formato}")


def _importar_produtos(linhas):
    criados = atualizados = 0
    erros = []
    for i, linha in enumerate(linhas, start=2):
        try:
            slug = str(linha.get("slug") or "").strip()
            nome = str(linha.get("nome") or "").strip()
            categoria_slug = str(linha.get("categoria_slug") or "").strip()
            if not slug or not nome:
                raise ValueError("'slug' e 'nome' são obrigatórios.")
            if not categoria_slug:
                raise ValueError("'categoria_slug' é obrigatório.")
            categoria = Categoria.objects.filter(slug=categoria_slug).first()
            if categoria is None:
                raise ValueError(f"Categoria '{categoria_slug}' não encontrada.")
            nicho_slug = str(linha.get("nicho_slug") or "").strip()
            nicho = Nicho.objects.filter(slug=nicho_slug).first() if nicho_slug else None

            preco_promocional = linha.get("preco_promocional")
            dados = {
                "nome": nome,
                "categoria": categoria,
                "nicho": nicho,
                "descricao_curta": linha.get("descricao_curta") or "",
                "descricao": linha.get("descricao") or "",
                "preco": Decimal(str(linha.get("preco") or "0")),
                "preco_promocional": Decimal(str(preco_promocional)) if preco_promocional else None,
                "codigo": linha.get("codigo") or "",
                "sku": (str(linha["sku"]).strip() or None) if linha.get("sku") else None,
                "estoque": int(linha.get("estoque") or 0),
                "controla_estoque": _bool(linha.get("controla_estoque")),
                "disponivel": _bool(linha.get("disponivel"), padrao=True),
                "destaque": _bool(linha.get("destaque")),
                "tempo_preparo_minutos": int(linha.get("tempo_preparo_minutos") or 0),
            }
            if not dados['preco'].is_finite() or dados['preco'] < 0:
                raise ValueError('Preço deve ser um número positivo.')
            if dados['preco_promocional'] is not None and (not dados['preco_promocional'].is_finite() or not 0 <= dados['preco_promocional'] <= dados['preco']):
                raise ValueError('Preço promocional inválido.')
            _, criado = _upsert_validado(Produto, {'slug':slug}, dados)
            criados += criado
            atualizados += not criado
        except (ValueError, InvalidOperation, TypeError, ValidationError, IntegrityError, DataError) as exc:
            erros.append({"linha": i, "mensagem": str(exc)})
    return {"criados": criados, "atualizados": atualizados, "erros": erros}


def _importar_categorias(linhas):
    from django.utils.text import slugify

    from apps.catalog.services import slug_unico

    criados = atualizados = 0
    erros = []
    for i, linha in enumerate(linhas, start=2):
        try:
            nome = str(linha.get("nome") or "").strip()
            if not nome:
                raise ValueError("'nome' é obrigatório.")
            slug = str(linha.get("slug") or "").strip() or slug_unico(Categoria.objects, slugify(nome))
            nicho_slug = str(linha.get("nicho_slug") or "").strip()
            nicho = Nicho.objects.filter(slug=nicho_slug).first() if nicho_slug else None

            dados = {
                "nome": nome,
                "nicho": nicho,
                "descricao": linha.get("descricao") or "",
                "ativo": _bool(linha.get("ativo"), padrao=True),
                "ordem": int(linha.get("ordem") or 0),
            }
            _, criado = _upsert_validado(Categoria, {'slug':slug}, dados)
            criados += criado
            atualizados += not criado
        except (ValueError, TypeError, ValidationError, IntegrityError, DataError) as exc:
            erros.append({"linha": i, "mensagem": str(exc)})
    return {"criados": criados, "atualizados": atualizados, "erros": erros}


def _importar_clientes(linhas):
    from django.contrib.auth import get_user_model

    from apps.customers.models import Cliente

    User = get_user_model()
    criados = atualizados = 0
    erros = []
    for i, linha in enumerate(linhas, start=2):
        try:
            email = str(linha.get("email") or "").strip().lower()
            nome = str(linha.get("nome") or "").strip()
            if not email or not nome:
                raise ValueError("'email' e 'nome' são obrigatórios.")

            cliente = Cliente.objects.filter(usuario__email__iexact=email).first()
            criado = cliente is None
            with transaction.atomic():
                if criado:
                    usuario = User(username=email, email=email, first_name=nome.split(" ")[0])
                    usuario.set_unusable_password()
                    usuario.full_clean()
                    usuario.save()
                    cliente = Cliente(usuario=usuario)

                cliente.nome = nome
                cliente.telefone = str(linha.get("telefone") or "")
                cliente.bloqueado = _bool(linha.get("bloqueado"))
                cliente.full_clean()
                cliente.save()

            criados += criado
            atualizados += not criado
        except (ValueError, TypeError, ValidationError, IntegrityError, DataError) as exc:
            erros.append({"linha": i, "mensagem": str(exc)})
    return {"criados": criados, "atualizados": atualizados, "erros": erros}


def _importar_configuracoes(linhas):
    if not linhas:
        return {"criados": 0, "atualizados": 0, "erros": [{"linha": 1, "mensagem": "Arquivo vazio."}]}
    try:
        config = ConfiguracaoLoja.carregar()
        for campo in CAMPOS_CONFIGURACOES:
            if linhas[0].get(campo) not in (None, ""):
                setattr(config, campo, linhas[0][campo])
        config.full_clean()
        config.save()
        return {"criados": 0, "atualizados": 1, "erros": []}
    except (ValueError, TypeError, ValidationError, IntegrityError, DataError) as exc:
        return {"criados": 0, "atualizados": 0, "erros": [{"linha": 2, "mensagem": str(exc)}]}


IMPORTADORES = {
    "produtos": _importar_produtos,
    "categorias": _importar_categorias,
    "clientes": _importar_clientes,
    "configuracoes": _importar_configuracoes,
}


def importar(tipo: str, arquivo, formato: str) -> dict:
    if tipo not in TIPOS_IMPORTAVEIS:
        raise ValueError(f"Tipo inválido ou não importável: {tipo}")
    if formato not in FORMATOS:
        raise ValueError(f"Formato inválido: {formato}")

    try:
        linhas = _ler_arquivo(arquivo, formato)
    except (UnicodeError, StopIteration, zipfile.BadZipFile, KeyError, TypeError):
        raise ValueError('Arquivo inválido. Confira o formato e os cabeçalhos.')
    if not isinstance(linhas, list) or len(linhas) > 5000 or any(not isinstance(linha, dict) for linha in linhas):
        raise ValueError('Envie até 5.000 linhas com os campos esperados.')
    return IMPORTADORES[tipo](linhas)


def celula_segura(valor):
    if isinstance(valor, str) and valor.lstrip().startswith(('=', '+', '-', '@', '\t', '\r', '\n')):
        return "'" + valor
    return valor
