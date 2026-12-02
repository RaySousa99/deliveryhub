from rest_framework import serializers

from apps.catalog.serializers import ProdutoListSerializer

from .models import Cliente, Endereco, Favorito


class EnderecoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Endereco
        fields = [
            "id",
            "apelido",
            "cep",
            "logradouro",
            "numero",
            "complemento",
            "bairro",
            "cidade",
            "estado",
            "referencia",
            "padrao",
        ]


class PerfilSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source="usuario.email", required=False)

    class Meta:
        model = Cliente
        fields = ["nome", "telefone", "email", "foto_perfil", "tema_preferido", "boas_vindas_exibido", "ultimo_acesso"]
        read_only_fields = ["boas_vindas_exibido", "ultimo_acesso"]

    def update(self, instance, validated_data):
        usuario_data = validated_data.pop("usuario", None)
        usuario_fields = []

        if usuario_data and usuario_data.get("email"):
            instance.usuario.email = usuario_data["email"]
            usuario_fields.append("email")

        novo_nome = validated_data.get("nome")
        if novo_nome:
            partes = novo_nome.strip().split(" ", 1)
            instance.usuario.first_name = partes[0]
            instance.usuario.last_name = partes[1] if len(partes) > 1 else ""
            usuario_fields += ["first_name", "last_name"]

        novo_telefone = validated_data.get("telefone")
        if novo_telefone:
            instance.usuario.telefone = novo_telefone
            usuario_fields.append("telefone")

        if usuario_fields:
            instance.usuario.save(update_fields=usuario_fields)

        return super().update(instance, validated_data)


class TrocarSenhaSerializer(serializers.Serializer):
    def validate_nova_senha(self, value):
        from django.contrib.auth.password_validation import validate_password
        from django.core.exceptions import ValidationError
        try:
            validate_password(value)
        except ValidationError as exc:
            raise serializers.ValidationError(exc.messages)
        return value
    senha_atual = serializers.CharField(write_only=True)
    nova_senha = serializers.CharField(write_only=True, min_length=8)


class FavoritoSerializer(serializers.ModelSerializer):
    produto = ProdutoListSerializer(read_only=True)

    class Meta:
        model = Favorito
        fields = ["id", "produto", "criado_em"]
