import base64
import hashlib
import secrets
from datetime import timedelta
import pyotp
from cryptography.fernet import Fernet, InvalidToken
from django.conf import settings
from django.contrib.auth.hashers import make_password, check_password
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from .models import Funcionario, SessaoUsuario


def cifra():
    chave = settings.MFA_ENCRYPTION_KEY or base64.urlsafe_b64encode(hashlib.sha256(('totp:' + settings.SECRET_KEY).encode()).digest())
    return Fernet(chave)


def _revogar_sessoes_admin(usuario):
    from django.contrib.sessions.models import Session
    SessaoUsuario.objects.filter(usuario=usuario, escopo='admin', revogada_em__isnull=True).update(revogada_em=timezone.now())
    for sessao in Session.objects.filter(expire_date__gt=timezone.now()).iterator(chunk_size=200):
        if str(sessao.get_decoded().get('_auth_user_id', '')) == str(usuario.pk):
            sessao.delete()


def preparar(usuario):
    funcionario, _ = Funcionario.objects.get_or_create(usuario=usuario)
    if funcionario.dois_fatores_ativo:
        raise ValidationError('O segundo fator já está ativo.')
    segredo = pyotp.random_base32()
    funcionario.totp_pendente = cifra().encrypt(segredo.encode()).decode()
    funcionario.totp_pendente_em = timezone.now()
    funcionario.save(update_fields=['totp_pendente', 'totp_pendente_em'])
    return pyotp.TOTP(segredo).provisioning_uri(name=usuario.email or usuario.username, issuer_name='DeliveryHub')


def _passo_valido(cifrado, codigo, ultimo=-1):
    try:
        segredo = cifra().decrypt(cifrado.encode()).decode()
    except (InvalidToken, ValueError):
        return None
    totp = pyotp.TOTP(segredo)
    passo = int(timezone.now().timestamp()) // 30
    for atual in (passo, passo-1, passo+1):
        if atual > ultimo and secrets.compare_digest(totp.at(atual*30), codigo):
            return atual
    return None


@transaction.atomic
def verificar(usuario, codigo):
    funcionario = Funcionario.objects.select_for_update().filter(usuario=usuario).first()
    if not funcionario or not funcionario.dois_fatores_ativo:
        return True
    codigo = str(codigo or '').strip()
    passo = _passo_valido(funcionario.totp_segredo, codigo, funcionario.totp_ultimo_passo)
    if passo is not None:
        funcionario.totp_ultimo_passo = passo
        funcionario.save(update_fields=['totp_ultimo_passo'])
        return True
    if len(codigo) >= 12:
        for indice, hash_codigo in enumerate(funcionario.codigos_recuperacao):
            if check_password(codigo, hash_codigo):
                funcionario.codigos_recuperacao.pop(indice)
                funcionario.save(update_fields=['codigos_recuperacao'])
                return True
    return False


@transaction.atomic
def ativar(usuario, codigo):
    funcionario = Funcionario.objects.select_for_update().filter(usuario=usuario).first()
    if funcionario is None or funcionario.dois_fatores_ativo or not funcionario.totp_pendente_em or timezone.now()-funcionario.totp_pendente_em > timedelta(minutes=10):
        raise ValidationError('Prepare o segundo fator novamente.')
    passo = _passo_valido(funcionario.totp_pendente, str(codigo).strip())
    if passo is None:
        raise ValidationError('Código do autenticador inválido.')
    codigos = [secrets.token_hex(8) for _ in range(8)]
    funcionario.totp_segredo = funcionario.totp_pendente
    funcionario.totp_pendente = ''
    funcionario.dois_fatores_ativo = True
    funcionario.totp_ultimo_passo = passo
    funcionario.codigos_recuperacao = [make_password(c) for c in codigos]
    funcionario.save()
    _revogar_sessoes_admin(usuario)
    return codigos


@transaction.atomic
def desativar(usuario, codigo):
    if not verificar(usuario, codigo):
        raise ValidationError('Código do autenticador ou recuperação inválido.')
    funcionario = Funcionario.objects.select_for_update().filter(usuario=usuario).first()
    if funcionario:
        funcionario.dois_fatores_ativo = False
        funcionario.totp_segredo = funcionario.totp_pendente = ''
        funcionario.codigos_recuperacao = []
        funcionario.save()
    _revogar_sessoes_admin(usuario)
