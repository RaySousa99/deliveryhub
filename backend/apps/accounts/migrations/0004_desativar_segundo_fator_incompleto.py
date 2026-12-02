from django.db import migrations


def desativar(apps, schema_editor):
    # O campo antigo só salvava uma preferência, sem verificar um segundo fator.
    apps.get_model('accounts', 'Funcionario').objects.filter(dois_fatores_ativo=True).update(dois_fatores_ativo=False)


class Migration(migrations.Migration):
    dependencies = [('accounts', '0003_configuracaoseguranca_funcionario_foto_perfil')]
    operations = [migrations.RunPython(desativar, migrations.RunPython.noop)]
