from rest_framework import serializers

from .models import Banner, ConfiguracaoLoja, HorarioFuncionamento, JanelaHorario


class ConfiguracaoLojaSerializer(serializers.ModelSerializer):
    endereco_completo = serializers.ReadOnlyField()
    aberta_agora = serializers.SerializerMethodField()
    funcionamento = serializers.SerializerMethodField()

    def get_funcionamento(self, obj):
        from .services import estado_funcionamento
        if not hasattr(self, '_funcionamento'):
            self._funcionamento = estado_funcionamento()
        return self._funcionamento

    def get_aberta_agora(self, obj):
        return self.get_funcionamento(obj)['aberta']

    class Meta:
        model = ConfiguracaoLoja
        fields = [
            "funcionamento",
            "aberta_agora",
            "nome_empresa",
            "tipo_pessoa",
            "site",
            "descricao_curta",
            "logo",
            "favicon",
            "banner",
            "logo_tipo",
            "logo_texto_parte1",
            "logo_texto_parte2",
            "logo_texto_cor1",
            "logo_texto_cor2",
            "logo_fonte",
            "logo_tamanho",
            "logo_peso",
            "cor_primaria",
            "cor_secundaria",
            "fonte",
            "tema_padrao",
            "whatsapp",
            "instagram",
            "facebook",
            "tiktok",
            "telefone_contato",
            "email_contato",
            "cep",
            "rua",
            "numero",
            "complemento",
            "bairro",
            "cidade",
            "estado",
            "pais",
            "endereco_completo",
            "tempo_preparo_padrao_minutos",
            "status_manual",
            "seo_titulo",
            "seo_descricao",
            "seo_palavras_chave",
            "seo_autor",
            "seo_idioma",
            "seo_titulo_compartilhamento",
            "seo_descricao_compartilhamento",
            "seo_url_canonica",
            "seo_og_imagem",
            "seo_icone_compartilhamento",
        ]


class JanelaHorarioSerializer(serializers.ModelSerializer):
    class Meta:
        model = JanelaHorario
        fields = ["id", "abre_em", "fecha_em", "ordem"]


class HorarioFuncionamentoSerializer(serializers.ModelSerializer):
    dia_semana_display = serializers.CharField(source="get_dia_semana_display", read_only=True)
    janelas = JanelaHorarioSerializer(many=True, read_only=True)

    class Meta:
        model = HorarioFuncionamento
        fields = ["dia_semana", "dia_semana_display", "fechado", "janelas"]


class BannerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Banner
        fields = [
            "id",
            "imagem",
            "imagem_mobile",
            "titulo",
            "subtitulo",
            "texto_botao",
            "link",
            "cor_texto",
            "overlay_opacidade",
            "preco_original",
            "preco_promocional",
            "ordem",
            "valido_de",
            "valido_ate",
        ]
