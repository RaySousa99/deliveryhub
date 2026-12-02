"""Entrada privada do instalador Linux; dados sensíveis somente por stdin."""
import json
import sys
from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import transaction
from apps.accounts.models import User
from apps.accounts.serializers import PrimeiroAcessoSerializer
from apps.accounts.services import criar_primeiro_administrador
from apps.backups.models import ConfiguracaoBackup
from apps.backups.admin_serializers import ConfiguracaoBackupAdminSerializer


class Command(BaseCommand):
    help = 'Configura o primeiro administrador pelo instalador, recebendo JSON privado no stdin.'

    def handle(self, *args, **options):
        try:
            dados = json.loads(sys.stdin.read(16385))
            serializer = PrimeiroAcessoSerializer(data={
                campo: dados.get(campo, '') for campo in ('nome', 'sobrenome', 'empresa', 'email', 'whatsapp', 'senha')
            })
            serializer.is_valid(raise_exception=True)
            entrada = serializer.validated_data
            if len(entrada['senha']) < 12:
                raise CommandError('A senha do administrador deve ter pelo menos 12 caracteres.')
            candidato = User(username=entrada['email'], email=entrada['email'], first_name=entrada['nome'], last_name=entrada['sobrenome'])
            validate_password(entrada['senha'], user=candidato)
            agenda = ConfiguracaoBackupAdminSerializer(ConfiguracaoBackup.carregar(), data={
                'automatico_ativo': True, 'automatico_frequencia': 'diario',
                'automatico_horario': dados.get('backup_horario', '03:00'),
                'retencao_quantidade': dados.get('backup_retencao', 14),
            }, partial=True)
            agenda.is_valid(raise_exception=True)
            with transaction.atomic():
                existentes = User.objects.filter(is_staff=True)
                if existentes.exists():
                    # Retomada nunca troca a senha nem assume uma loja de outra pessoa.
                    usuario = existentes.filter(email__iexact=entrada['email'], is_superuser=True, is_active=True).first()
                    if not usuario or not usuario.check_password(entrada['senha']):
                        raise CommandError('Já existe um administrador. Use os mesmos dados da primeira tentativa ou procure o técnico.')
                else:
                    usuario = criar_primeiro_administrador(**entrada)
                agenda.save()
        except CommandError:
            raise
        except (ValueError, TypeError, ValidationError):
            raise CommandError('Confira os dados e use uma senha forte, diferente do nome e do e-mail.') from None
        except Exception:
            raise CommandError('Não foi possível configurar o administrador e a agenda. Confira os dados e o banco.') from None
        email_configurado = False
        if dados.get('senha_aplicativo'):
            try:
                from apps.accounts.email_configuration import ConfiguracaoEmailEntrada, salvar_configuracao
                entrada_email = ConfiguracaoEmailEntrada(data={
                    'remetente': dados.get('remetente') or usuario.email,
                    'senha_aplicativo': dados['senha_aplicativo'],
                })
                entrada_email.is_valid(raise_exception=True)
                salvar_configuracao(entrada_email.validated_data)
                email_configurado = True
            except Exception:
                # A loja pode iniciar; o proprietário pode corrigir a autorização pelo painel.
                pass
        self.stdout.write(json.dumps({'administrador_configurado': True, 'email_configurado': email_configurado}))
