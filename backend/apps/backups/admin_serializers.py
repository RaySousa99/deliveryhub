from rest_framework import serializers

from .models import Backup, ConfiguracaoBackup
from django.conf import settings
from django.utils import timezone
from datetime import timedelta
from .agendamento import proximo_horario


class BackupAdminSerializer(serializers.ModelSerializer):
    criado_por_nome = serializers.SerializerMethodField()
    arquivo = serializers.SerializerMethodField()

    class Meta:
        model = Backup
        fields = ["id", "arquivo", "tamanho_bytes", "tipo", "criado_por_nome", "criado_em", "sha256", "expirado_em"]

    def get_arquivo(self, obj):
        return f'/api/v1/admin/backups/backups/{obj.pk}/download/' if obj.expirado_em is None else None

    def get_criado_por_nome(self, obj):
        if not obj.criado_por:
            return None
        return obj.criado_por.get_full_name() or obj.criado_por.username


class ConfiguracaoBackupAdminSerializer(serializers.ModelSerializer):
    agendador_online = serializers.SerializerMethodField()
    fuso_horario = serializers.SerializerMethodField()

    class Meta:
        model = ConfiguracaoBackup
        fields = ["automatico_ativo", "automatico_frequencia", "automatico_horario", "automatico_dia_semana", "retencao_quantidade", "proxima_execucao", "ultima_tentativa", "ultimo_sucesso", "ultimo_erro", "ultima_verificacao", "agendador_online", "fuso_horario"]
        read_only_fields = ["proxima_execucao", "ultima_tentativa", "ultimo_sucesso", "ultimo_erro", "ultima_verificacao"]

    def get_agendador_online(self, obj):
        return obj.ultima_verificacao is not None and timezone.now() - obj.ultima_verificacao < timedelta(seconds=90)

    def get_fuso_horario(self, obj):
        return settings.TIME_ZONE

    def validate_automatico_horario(self, value):
        if value.second or value.microsecond:
            raise serializers.ValidationError('Use horas e minutos, sem segundos.')
        return value

    def update(self, instance, validated_data):
        alterou_agenda = any(campo in validated_data and validated_data[campo] != getattr(instance, campo) for campo in ('automatico_ativo', 'automatico_frequencia', 'automatico_horario', 'automatico_dia_semana'))
        for campo, valor in validated_data.items():
            setattr(instance, campo, valor)
        if alterou_agenda or (instance.automatico_ativo and not instance.proxima_execucao):
            instance.proxima_execucao = proximo_horario(instance) if instance.automatico_ativo else None
        # Não sobrescrever o heartbeat/resultados atualizados pelo worker.
        instance.save(update_fields=[*validated_data, 'proxima_execucao', 'atualizado_em'])
        instance.refresh_from_db()
        return instance


class RestaurarBackupSerializer(serializers.Serializer):
    FRASE_CONFIRMACAO = "RESTAURAR BACKUP"

    arquivo = serializers.FileField()
    confirmacao = serializers.CharField()

    def validate_arquivo(self, value):
        if value.size > 250*1024*1024:
            raise serializers.ValidationError('O backup deve ter até 250 MB.')
        return value

    def validate_confirmacao(self, value):
        if value != self.FRASE_CONFIRMACAO:
            raise serializers.ValidationError(f'Digite exatamente "{self.FRASE_CONFIRMACAO}" para confirmar.')
        return value
