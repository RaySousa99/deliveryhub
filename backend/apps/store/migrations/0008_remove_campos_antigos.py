from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('store', '0007_copiar_horarios_para_janelas'),
    ]

    operations = [
        migrations.RemoveField(
            model_name='configuracaoloja',
            name='endereco',
        ),
        migrations.RemoveField(
            model_name='historicalconfiguracaoloja',
            name='endereco',
        ),
        migrations.RemoveField(
            model_name='horariofuncionamento',
            name='abre_em',
        ),
        migrations.RemoveField(
            model_name='horariofuncionamento',
            name='fecha_em',
        ),
    ]
