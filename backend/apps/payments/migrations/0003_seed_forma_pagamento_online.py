from django.db import migrations


NOMES_EXIBICAO = {
    "dinheiro": "Dinheiro",
    "pix": "PIX",
    "credito": "Cartão de Crédito",
    "debito": "Cartão de Débito",
    "vale_alimentacao": "Vale Alimentação",
    "vale_refeicao": "Vale Refeição",
}


def criar_forma_online(apps, schema_editor):
    FormaPagamento = apps.get_model("payments", "FormaPagamento")
    # A aba Formas de Pagamento de Configurações só edita/ativa linhas já existentes (não
    # cria tipos novos) — garante que os 6 tipos fixos do sistema existam de fato no banco,
    # não só no enum, antes de acrescentar o 7º (online).
    for tipo, nome in NOMES_EXIBICAO.items():
        FormaPagamento.objects.get_or_create(tipo=tipo, defaults={"nome_exibicao": nome, "ativo": True})

    FormaPagamento.objects.get_or_create(
        tipo="online",
        defaults={"nome_exibicao": "Pagamento Online", "ativo": False, "instrucoes": "Estrutura preparada — nenhum gateway integrado ainda."},
    )


def remover_forma_online(apps, schema_editor):
    FormaPagamento = apps.get_model("payments", "FormaPagamento")
    FormaPagamento.objects.filter(tipo="online").delete()


class Migration(migrations.Migration):

    dependencies = [
        ('payments', '0002_formapagamento_pix_banco_formapagamento_pix_chave_and_more'),
    ]

    operations = [
        migrations.RunPython(criar_forma_online, remover_forma_online),
    ]
