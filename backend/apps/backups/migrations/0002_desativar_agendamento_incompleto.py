from django.db import migrations


def desativar(apps, schema_editor):
    apps.get_model('backups', 'ConfiguracaoBackup').objects.filter(automatico_ativo=True).update(automatico_ativo=False)


class Migration(migrations.Migration):
    dependencies = [('backups', '0001_initial')]
    operations = [migrations.RunPython(desativar, migrations.RunPython.noop)]
