from rest_framework import serializers

from .models import ConfiguracaoSeguranca, HistoricoLoginAdmin, User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError


class SenhaSeguraMixin:
    def validate_senha(self, value):
        return self._validar_senha(value)

    def validate_nova_senha(self, value):
        return self._validar_senha(value)

    def _validar_senha(self, value):
        user = self.context.get('request').user if self.context.get('request') else None
        try:
            validate_password(value, user=user if getattr(user, 'is_authenticated', False) else None)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.messages)
        return value


class LoginSerializer(serializers.Serializer):
    identificador = serializers.CharField(help_text="E-mail ou WhatsApp")
    senha = serializers.CharField(write_only=True, trim_whitespace=False)
    lembrar_me = serializers.BooleanField(required=False, default=True)


class EsqueciSenhaSerializer(serializers.Serializer):
    identificador = serializers.CharField(help_text="E-mail ou WhatsApp")


class RedefinirSenhaSerializer(SenhaSeguraMixin, serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    nova_senha = serializers.CharField(write_only=True, min_length=8, trim_whitespace=False)


class RegistroSerializer(SenhaSeguraMixin, serializers.Serializer):
    nome = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    telefone = serializers.CharField(max_length=20, required=False, allow_blank=True)
    senha = serializers.CharField(write_only=True, min_length=8, trim_whitespace=False)


class MeSerializer(serializers.ModelSerializer):
    nome = serializers.SerializerMethodField()
    foto_perfil = serializers.SerializerMethodField()
    tema_preferido = serializers.SerializerMethodField()
    boas_vindas_exibido = serializers.SerializerMethodField()
    ultimo_acesso = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "nome",
            "email",
            "telefone",
            "is_staff",
            "foto_perfil",
            "tema_preferido",
            "boas_vindas_exibido",
            "ultimo_acesso",
        ]

    def get_nome(self, obj):
        return obj.get_full_name() or obj.username

    def get_foto_perfil(self, obj):
        cliente = getattr(obj, "cliente", None)
        if cliente and cliente.foto_perfil:
            return cliente.foto_perfil.url
        return None

    def get_tema_preferido(self, obj):
        cliente = getattr(obj, "cliente", None)
        return cliente.tema_preferido if cliente else ""

    def get_boas_vindas_exibido(self, obj):
        cliente = getattr(obj, "cliente", None)
        return cliente.boas_vindas_exibido if cliente else True

    def get_ultimo_acesso(self, obj):
        cliente = getattr(obj, "cliente", None)
        return cliente.ultimo_acesso if cliente else None


class LoginAdminSerializer(serializers.Serializer):
    codigo = serializers.CharField(required=False, allow_blank=True, max_length=32, trim_whitespace=True)
    email = serializers.EmailField()
    senha = serializers.CharField(write_only=True, trim_whitespace=False)
    lembrar_me = serializers.BooleanField(required=False, default=True)


class EsqueciSenhaAdminSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PrimeiroAcessoSerializer(SenhaSeguraMixin, serializers.Serializer):
    nome = serializers.CharField(max_length=150)
    sobrenome = serializers.CharField(max_length=150)
    empresa = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    whatsapp = serializers.CharField(max_length=20, required=False, allow_blank=True)
    senha = serializers.CharField(write_only=True, min_length=8, trim_whitespace=False)


class MeAdminSerializer(MeSerializer):
    acessos = serializers.SerializerMethodField()
    cargo = serializers.SerializerMethodField()
    dois_fatores_ativo = serializers.SerializerMethodField()

    class Meta(MeSerializer.Meta):
        fields = MeSerializer.Meta.fields + ["cargo", "dois_fatores_ativo", "acessos"]

    def get_acessos(self, obj):
        from .access import acessos_usuario
        return acessos_usuario(obj)

    def get_cargo(self, obj):
        funcionario = getattr(obj, "funcionario", None)
        return funcionario.cargo.nome if funcionario and funcionario.cargo else None

    def get_dois_fatores_ativo(self, obj):
        funcionario = getattr(obj, "funcionario", None)
        return funcionario.dois_fatores_ativo if funcionario else False

    def get_ultimo_acesso(self, obj):
        funcionario = getattr(obj, "funcionario", None)
        return funcionario.ultimo_acesso if funcionario else None

    def get_foto_perfil(self, obj):
        funcionario = getattr(obj, "funcionario", None)
        if funcionario and funcionario.foto_perfil:
            return funcionario.foto_perfil.url
        return super().get_foto_perfil(obj)


class AtualizarPerfilAdminSerializer(serializers.Serializer):
    nome = serializers.CharField(max_length=150, required=False)
    sobrenome = serializers.CharField(max_length=150, required=False, allow_blank=True)
    email = serializers.EmailField(required=False)
    whatsapp = serializers.CharField(max_length=20, required=False, allow_blank=True)
    foto = serializers.ImageField(required=False, allow_null=True)

    def validate_email(self, value):
        qs = User.objects.exclude(pk=self.instance.pk) if self.instance else User.objects.all()
        if qs.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Já existe uma conta com este e-mail.")
        return value

    def update(self, instance, validated_data):
        if "nome" in validated_data:
            instance.first_name = validated_data["nome"]
        if "sobrenome" in validated_data:
            instance.last_name = validated_data["sobrenome"]
        if "email" in validated_data:
            instance.email = validated_data["email"]
            instance.username = validated_data["email"]
        if "whatsapp" in validated_data:
            instance.telefone = validated_data["whatsapp"]
        instance.save()

        if "foto" in validated_data:
            funcionario = getattr(instance, "funcionario", None)
            if funcionario is not None:
                funcionario.foto_perfil = validated_data["foto"]
                funcionario.save(update_fields=["foto_perfil"])

        return instance


class AlterarSenhaAdminSerializer(SenhaSeguraMixin, serializers.Serializer):
    senha_atual = serializers.CharField(write_only=True, trim_whitespace=False)
    nova_senha = serializers.CharField(write_only=True, min_length=8, trim_whitespace=False)

    def validate_senha_atual(self, value):
        if not self.context["request"].user.check_password(value):
            raise serializers.ValidationError("Senha atual incorreta.")
        return value


class ConfiguracaoSegurancaSerializer(serializers.ModelSerializer):
    tempo_sessao_minutos = serializers.IntegerField(min_value=5, max_value=1440)
    class Meta:
        model = ConfiguracaoSeguranca
        fields = ["tempo_sessao_minutos", "lembrar_login_padrao"]


class HistoricoLoginAdminSerializer(serializers.ModelSerializer):
    usuario_nome = serializers.SerializerMethodField()

    class Meta:
        model = HistoricoLoginAdmin
        fields = ["id", "usuario_nome", "ip", "user_agent", "criado_em"]

    def get_usuario_nome(self, obj):
        return obj.usuario.get_full_name() or obj.usuario.username


class MeuDoisFatoresSerializer(serializers.Serializer):
    dois_fatores_ativo = serializers.BooleanField()


class ConfirmarMfaSerializer(serializers.Serializer):
    senha_atual = serializers.CharField(write_only=True, trim_whitespace=False)
    codigo = serializers.CharField(required=False, default='', max_length=32)
    dois_fatores_ativo = serializers.BooleanField(default=True)

    def validate_senha_atual(self, value):
        if not self.context['request'].user.check_password(value):
            raise serializers.ValidationError('Senha atual incorreta.')
        return value
