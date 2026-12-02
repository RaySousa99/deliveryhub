"""Limites de conteúdo aplicados antes de decodificar/importar arquivos."""
from pathlib import Path
from rest_framework import serializers

MAX_UPLOAD = 5 * 1024 * 1024


def _pdf_estatico(leitor):
    """Percorre também objetos indiretos: ações podem estar fora do trailer."""
    from pypdf.generic import DictionaryObject, ArrayObject, IndirectObject
    pilha, vistos = [leitor.trailer], set()
    proibidos = {'/JS','/JavaScript','/AA','/OpenAction','/Launch','/EmbeddedFiles','/RichMedia','/XFA'}
    while pilha:
        obj = pilha.pop()
        if isinstance(obj, IndirectObject):
            chave = (obj.idnum, obj.generation)
            if chave in vistos:
                continue
            vistos.add(chave)
            if len(vistos) > 10000:
                return False
            obj = obj.get_object()
        if isinstance(obj, DictionaryObject):
            if proibidos.intersection(obj.keys()) or obj.get('/S') in ('/JavaScript','/Launch','/SubmitForm','/ImportData','/GoToR'):
                return False
            pilha.extend(obj.values())
        elif isinstance(obj, ArrayObject):
            pilha.extend(obj)
    return True


def validar_tamanho(arquivo, limite=MAX_UPLOAD):
    if arquivo.size > limite:
        raise serializers.ValidationError(f'Arquivo excede o limite de {limite // (1024 * 1024)} MB.')
    return arquivo


def validar_documento(arquivo):
    validar_tamanho(arquivo)
    extensao = Path(arquivo.name).suffix.lower()
    if extensao not in ('.pdf', '.png', '.jpg', '.jpeg', '.webp'):
        raise serializers.ValidationError('Envie PDF, PNG, JPEG ou WebP.')
    try:
        if extensao == '.pdf':
            from pypdf import PdfReader
            if arquivo.read(5) != b'%PDF-':
                raise ValueError()
            arquivo.seek(0)
            leitor = PdfReader(arquivo, strict=True)
            if leitor.is_encrypted or not _pdf_estatico(leitor):
                raise ValueError()
            if not leitor.pages:
                raise ValueError()
        else:
            from PIL import Image
            imagem = Image.open(arquivo)
            if imagem.format not in ('PNG', 'JPEG', 'WEBP') or imagem.width * imagem.height > 20_000_000:
                raise ValueError()
            imagem.verify()
    except Exception:
        raise serializers.ValidationError('Arquivo inválido ou não permitido. Gere um PDF estático ou uma imagem.')
    finally:
        arquivo.seek(0)
    return arquivo
