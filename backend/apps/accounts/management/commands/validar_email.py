from django.core.management.base import BaseCommand, CommandError
from django.core.mail import EmailMessage
from django.conf import settings
from django.core.validators import validate_email
from django.core.exceptions import ValidationError
from apps.accounts.emailing import conexao_recuperacao, RecuperacaoEmailIndisponivel


class Command(BaseCommand):
    help = 'Valida a conexão de e-mail. Só envia uma mensagem quando --destinatario é informado.'

    def add_arguments(self, parser):
        parser.add_argument('--destinatario', help='Endereço autorizado a receber o e-mail de teste.')

    def handle(self, *args, **options):
        destino=options.get('destinatario')
        if destino:
            try:
                validate_email(destino)
            except ValidationError:
                raise CommandError('Destinatário inválido.')
        try:
            with conexao_recuperacao() as conexao:
                if destino:
                    from apps.accounts.email_design import identidade_email, remetente_identificado
                    identidade, _ = identidade_email()
                    mensagem=EmailMessage(f"{identidade['empresa']} | Teste de envio",
                        f"Esta é uma mensagem de teste de {identidade['empresa']}. Nenhuma senha foi alterada.",
                        remetente_identificado(conexao.deliveryhub_remetente, identidade['empresa'], 'Teste de envio'),[destino],connection=conexao)
                    if mensagem.send(fail_silently=False)!=1:
                        raise RecuperacaoEmailIndisponivel()
        except RecuperacaoEmailIndisponivel:
            raise CommandError('Envio indisponível. Confira backend, servidor, porta, remetente e credencial no ambiente. Nenhuma senha foi exibida.')
        self.stdout.write(self.style.SUCCESS('Mensagem aceita pelo servidor de envio. Verifique a caixa de entrada e o spam.' if destino else 'Conexão de e-mail validada; nenhuma mensagem enviada.'))
