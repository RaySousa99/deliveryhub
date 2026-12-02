from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.payments.models import TransacaoPix
from apps.payments.providers.manual import ManualPixProvider


class Command(BaseCommand):
    help = 'Substitui somente PIX simulados pendentes de pedidos ainda em andamento pela chave cadastrada na loja.'

    @transaction.atomic
    def handle(self, *args, **options):
        transacoes = TransacaoPix.objects.select_for_update().select_related('pedido').filter(
            identificador__startswith='MOCK-', status='pendente',
        ).exclude(pedido__status__in=['entregue', 'cancelado'])
        total = 0
        provider = ManualPixProvider()
        for transacao in transacoes:
            try:
                cobranca = provider.criar_cobranca(pedido_numero=transacao.pedido.numero, valor=transacao.valor)
            except ValueError as exc:
                raise CommandError(str(exc))
            for campo in ('identificador', 'qr_code_base64', 'copia_e_cola', 'expira_em', 'chave_pix', 'nome_beneficiario', 'banco'):
                setattr(transacao, campo, getattr(cobranca, campo))
            transacao.save()
            total += 1
        self.stdout.write(f'PIX simulados pendentes atualizados: {total}.')
