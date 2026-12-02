from django.db import migrations


def copiar_horarios(apps, schema_editor):
    HorarioFuncionamento = apps.get_model("store", "HorarioFuncionamento")
    JanelaHorario = apps.get_model("store", "JanelaHorario")

    for horario in HorarioFuncionamento.objects.all():
        if not horario.fechado and horario.abre_em and horario.fecha_em:
            JanelaHorario.objects.create(
                horario=horario, abre_em=horario.abre_em, fecha_em=horario.fecha_em, ordem=0
            )


def reverter(apps, schema_editor):
    JanelaHorario = apps.get_model("store", "JanelaHorario")
    JanelaHorario.objects.all().delete()


class Migration(migrations.Migration):

    dependencies = [
        ('store', '0006_configuracaoloja_novos_campos'),
    ]

    operations = [
        migrations.RunPython(copiar_horarios, reverter),
    ]
