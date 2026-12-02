from rest_framework import serializers


class NotificacaoFeedSerializer(serializers.Serializer):
    id = serializers.CharField()
    tipo = serializers.CharField()
    titulo = serializers.CharField()
    corpo = serializers.CharField(allow_blank=True)
    criado_em = serializers.DateTimeField()
    lida = serializers.BooleanField()
