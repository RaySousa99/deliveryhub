from django.contrib.auth.models import Permission
from django.core.management.base import BaseCommand
from apps.accounts.models import Cargo


class Command(BaseCommand):
    help = 'Cria cargos iniciais sem substituir permissões personalizadas nem atribuir cargos a usuários.'

    def handle(self, *args, **options):
        todos = Permission.objects.filter(content_type__app_label__in=['accounts','catalog','customers','delivery','financeiro','orders','payments','promotions','store','backups']).select_related('content_type')
        cargos = {
            'Gerente': [p for p in todos if p.content_type.app_label not in ('accounts','backups') or p.codename in ('access_dashboard','access_reports','access_system')],
            'Atendente': [p for p in todos if (p.content_type.app_label, p.codename) in {
                ('orders','view_pedido'),('orders','change_pedido'),('orders','add_pedido'),
                ('orders','advance_pedido'),('orders','cancel_pedido'),
                ('catalog','view_produto'),('customers','view_cliente'),('customers','change_cliente'),
                ('customers','add_cliente'),('customers','view_etiquetacliente'),
            }],
            'Cozinha': [p for p in todos if (p.content_type.app_label,p.codename) in {('orders','view_pedido'),('orders','advance_pedido')}],
        }
        for nome, permissoes in cargos.items():
            cargo, criado = Cargo.objects.get_or_create(nome=nome)
            if criado:
                cargo.permissoes.set(permissoes)
        self.stdout.write('Cargos iniciais disponíveis; permissões existentes preservadas.')
