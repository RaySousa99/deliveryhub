from rest_framework import serializers

from .models import AreaEntrega, CidadeEntrega, ConfiguracaoEntrega, BloqueioEntrega
from .localidades import listar_municipios, consultar_cep, LocalidadeError
from .services import entrega_disponivel
from decimal import Decimal
import re


class ConfiguracaoEntregaSerializer(serializers.ModelSerializer):
    disponivel = serializers.SerializerMethodField()

    class Meta:
        model = ConfiguracaoEntrega
        fields = ['ativa','disponivel','taxa_entrega','pedido_minimo','frete_gratis_acima_de','tempo_estimado_minutos']
        extra_kwargs = {campo: {'min_value': Decimal('0')} for campo in ('taxa_entrega','pedido_minimo','frete_gratis_acima_de')}

    def get_disponivel(self, obj):
        return entrega_disponivel()


class CidadeEntregaSerializer(serializers.ModelSerializer):
    codigo_ibge = serializers.RegexField(r'^[0-9]{7}$', required=False)
    cep = serializers.CharField(write_only=True, required=False)

    class Meta:
        model = CidadeEntrega
        fields = ['id','codigo_ibge','nome','estado','ativa','cep']
        read_only_fields = ['nome']
        extra_kwargs = {'estado': {'required': False}}

    def validate(self, attrs):
        if attrs.get('cep'):
            try:
                dados = consultar_cep(attrs.pop('cep'))
            except LocalidadeError as exc:
                raise serializers.ValidationError(str(exc))
            if CidadeEntrega.objects.filter(codigo_ibge=str(dados['ibge'])).exclude(pk=getattr(self.instance, 'pk', None)).exists():
                raise serializers.ValidationError('Esta cidade já está cadastrada. Marque-a na lista.')
            attrs.update(codigo_ibge=str(dados['ibge']), nome=dados['localidade'], estado=dados['uf'])
            return attrs
        if self.instance and not any(campo in attrs for campo in ('codigo_ibge','estado')):
            return attrs
        codigo = attrs.get('codigo_ibge', getattr(self.instance, 'codigo_ibge', ''))
        uf = attrs.get('estado', getattr(self.instance, 'estado', '')).upper()
        if CidadeEntrega.objects.filter(codigo_ibge=codigo).exclude(pk=getattr(self.instance, 'pk', None)).exists():
            raise serializers.ValidationError('Esta cidade já está cadastrada. Marque-a como atendida na lista.')
        try:
            cidade = next((item for item in listar_municipios(uf) if item['codigo_ibge'] == codigo), None)
        except LocalidadeError as exc:
            raise serializers.ValidationError(str(exc))
        if cidade is None:
            raise serializers.ValidationError('Selecione uma cidade válida do estado informado.')
        attrs.update(nome=cidade['nome'], estado=uf)
        return attrs


class BloqueioEntregaSerializer(serializers.ModelSerializer):
    cep_inicial = serializers.CharField(max_length=9)
    cep_final = serializers.CharField(max_length=9)
    class Meta:
        model = BloqueioEntrega
        fields = ['id','nome','bairro','cidade','cep_inicial','cep_final','ativo']

    def validate(self, attrs):
        for campo in ('cep_inicial','cep_final'):
            valor = attrs.get(campo, getattr(self.instance, campo, ''))
            if not re.fullmatch(r'[0-9]{5}-?[0-9]{3}', valor):
                raise serializers.ValidationError({campo: 'Informe um CEP com 8 dígitos.'})
            attrs[campo] = valor.replace('-', '')
        if attrs['cep_final'] < attrs['cep_inicial']:
            raise serializers.ValidationError({'cep_final': 'O CEP final precisa ser igual ou posterior ao inicial.'})
        return attrs


class AreaEntregaAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = AreaEntrega
        fields = [
            "id",
            "tipo",
            "nome",
            "bairro",
            "cep_inicial",
            "cep_final",
            "raio_km",
            "taxa_entrega",
            "pedido_minimo",
            "frete_gratis_acima_de",
            "tempo_estimado_minutos",
            "valor_por_km",
            "principal",
            "ativo",
        ]
