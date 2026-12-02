from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import EmailMultiAlternatives
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from django.utils import timezone
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode

from .models import User
from .emailing import conexao_recuperacao, RecuperacaoEmailIndisponivel


class EmailJaCadastradoError(Exception):
    pass


class AdministradorJaExisteError(Exception):
    pass


@transaction.atomic
def registrar_cliente(*, nome: str, email: str, telefone: str, senha: str) -> User:
    from apps.customers.models import Cliente
    from apps.notifications.models import NotificacaoAdmin
    from apps.notifications.services import registrar_notificacao

    if User.objects.filter(email__iexact=email).exists():
        raise EmailJaCadastradoError("Já existe uma conta com este e-mail.")

    nomes = nome.strip().split(" ", 1)
    user = User.objects.create_user(
        username=email,
        email=email,
        password=senha,
        first_name=nomes[0],
        last_name=nomes[1] if len(nomes) > 1 else "",
        telefone=telefone,
    )
    Cliente.objects.create(usuario=user, nome=nome, telefone=telefone)
    registrar_notificacao(
        tipo=NotificacaoAdmin.Tipo.NOVO_CLIENTE,
        titulo="Novo cliente cadastrado",
        corpo=f"{nome} acabou de se cadastrar.",
    )
    return user


def existe_administrador() -> bool:
    return User.objects.filter(is_staff=True).exists()


@transaction.atomic
def criar_primeiro_administrador(
    *, nome: str, sobrenome: str, empresa: str, email: str, whatsapp: str, senha: str
) -> User:
    """Cria o primeiro administrador do sistema. Reverifica no servidor que nenhum
    administrador existe ainda — nunca confia na decisão do frontend de exibir esta
    tela (protege contra condição de corrida: duas abas completando o formulário ao
    mesmo tempo)."""
    from apps.store.models import ConfiguracaoLoja

    from .models import Cargo, Funcionario

    config = ConfiguracaoLoja.carregar()
    ConfiguracaoLoja.objects.select_for_update().get(pk=config.pk)
    if existe_administrador():
        raise AdministradorJaExisteError("Já existe um administrador cadastrado.")
    if User.objects.filter(email__iexact=email).exists():
        raise EmailJaCadastradoError("Já existe uma conta com este e-mail.")

    user = User.objects.create_user(
        username=email,
        email=email,
        password=senha,
        first_name=nome,
        last_name=sobrenome,
        telefone=whatsapp,
        is_staff=True,
        is_superuser=True,
    )
    cargo, _ = Cargo.objects.get_or_create(
        nome="Proprietário",
        defaults={
            "descricao": "Acesso completo ao painel administrativo. Atribuído automaticamente ao primeiro administrador do sistema."
        },
    )
    Funcionario.objects.create(usuario=user, cargo=cargo, ativo=True, data_admissao=timezone.now().date())

    config = ConfiguracaoLoja.carregar()
    config.nome_empresa = empresa
    config.save(update_fields=["nome_empresa"])

    return user


def buscar_usuario_por_identificador(identificador: str) -> User | None:
    """E-mail ou WhatsApp — tenta e-mail primeiro (é o username real), depois telefone."""
    try:
        return User.objects.get(email__iexact=identificador)
    except User.DoesNotExist:
        digitos = "".join(filter(str.isdigit, identificador))
        if not digitos:
            return None
        return User.objects.filter(telefone=digitos).first()


def autenticar_por_identificador(*, identificador: str, senha: str) -> User | None:
    user = buscar_usuario_por_identificador(identificador)
    if user is None:
        return None
    return authenticate(username=user.username, password=senha)


def solicitar_redefinicao_senha(identificador: str, *, apenas_staff: bool = False) -> None:
    """Sempre silenciosa (mesmo se o usuário não existir, ou não for staff quando
    ``apenas_staff=True``) para não vazar quais contas existem."""
    with conexao_recuperacao() as conexao:
        user = buscar_usuario_por_identificador(identificador)
        if user is None or not user.email or not user.is_active or not user.has_usable_password():
            return
        funcionario = getattr(user, 'funcionario', None)
        if apenas_staff and (not user.is_staff or (funcionario is not None and not funcionario.ativo)):
            return

        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = default_token_generator.make_token(user)
        base_path = "admin/redefinir-senha" if apenas_staff else "redefinir-senha"
        link = f"{settings.FRONTEND_URL.rstrip('/')}/{base_path}/{uid}/{token}"
        from django.template.loader import render_to_string
        from .email_design import identidade_email, incorporar_logo, remetente_identificado
        identidade, logo = identidade_email()
        contexto = {**identidade, 'nome': user.get_full_name() or user.email, 'link': link,
                    'administrador': apenas_staff, 'minutos': max(1, settings.PASSWORD_RESET_TIMEOUT // 60)}
        email = EmailMultiAlternatives(
            subject=f"{identidade['empresa']} | Recuperar senha" + (' do administrador' if apenas_staff else ''),
            body=render_to_string('accounts/email_redefinir_senha.txt', contexto),
            from_email=remetente_identificado(conexao.deliveryhub_remetente, identidade['empresa']),
            to=[user.email], connection=conexao, reply_to=[identidade['contato']] if identidade['contato'] else None,
        )
        email.attach_alternative(render_to_string('accounts/email_redefinir_senha.html', contexto), 'text/html')
        incorporar_logo(email, logo)
        if email.send(fail_silently=False) != 1:
            raise RecuperacaoEmailIndisponivel()


@transaction.atomic
def redefinir_senha(*, uid: str, token: str, nova_senha: str) -> bool:
    try:
        user_pk = force_str(urlsafe_base64_decode(uid))
        user = User.objects.select_for_update().get(pk=user_pk, is_active=True)
    except (User.DoesNotExist, ValueError, TypeError, OverflowError):
        return False

    if not default_token_generator.check_token(user, token):
        return False

    validate_password(nova_senha, user=user)
    user.set_password(nova_senha)
    user.save(update_fields=["password"])
    return True
