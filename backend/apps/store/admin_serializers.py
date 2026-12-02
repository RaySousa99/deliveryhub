from rest_framework import serializers

from .models import Banner, ConfiguracaoLoja, HorarioFuncionamento, JanelaHorario


class ConfiguracaoLojaAdminSerializer(serializers.ModelSerializer):
    endereco_completo = serializers.ReadOnlyField()
    funcionamento = serializers.SerializerMethodField()
    aberta_agora = serializers.SerializerMethodField()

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
            "funcionamento", "aberta_agora",
            "nome_empresa",
            "tipo_pessoa",
            "cpf",
            "cnpj",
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
            "mensagem_pedido_recebido",
            "mensagem_pedido_confirmado",
            "mensagem_pedido_pronto",
            "mensagem_pedido_saiu_entrega",
            "mensagem_pedido_entregue",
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


class JanelaHorarioAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = JanelaHorario
        fields = ["abre_em", "fecha_em", "ordem"]


class SemanaHorarioSerializer(serializers.ListSerializer):
    def validate(self, dias):
        if sorted(item['dia_semana'] for item in dias) != list(range(7)):
            raise serializers.ValidationError('Envie os sete dias da semana, sem repetir dias.')
        segmentos = []
        semana = 7 * 24 * 60
        for dia in dias:
            if dia['fechado']:
                continue
            for janela in dia['janelas']:
                inicio = dia['dia_semana'] * 1440 + janela['abre_em'].hour * 60 + janela['abre_em'].minute
                fim = dia['dia_semana'] * 1440 + janela['fecha_em'].hour * 60 + janela['fecha_em'].minute
                if fim <= inicio:
                    fim += 1440
                segmentos.append((inicio, min(fim, semana)))
                if fim > semana:
                    segmentos.append((0, fim - semana))
        segmentos.sort()
        if any(atual[0] < anterior[1] for anterior, atual in zip(segmentos, segmentos[1:])):
            raise serializers.ValidationError('Existem horários sobrepostos. Confira os intervalos e a virada do dia.')
        return dias


class HorarioFuncionamentoAdminSerializer(serializers.ModelSerializer):
    """Usado tanto para leitura quanto como validador de entrada do PUT em massa de
    HorarioFuncionamentoAdminView — a view faz update_or_create manualmente, então o
    validador automático de unicidade do `dia_semana` (que assume criação) é desligado."""

    dia_semana_display = serializers.CharField(source="get_dia_semana_display", read_only=True)
    janelas = JanelaHorarioAdminSerializer(many=True)

    class Meta:
        model = HorarioFuncionamento
        fields = ["dia_semana", "dia_semana_display", "fechado", "janelas"]
        extra_kwargs = {"dia_semana": {"validators": []}}
        list_serializer_class = SemanaHorarioSerializer

    def validate(self, attrs):
        janelas = attrs['janelas']
        if not attrs['fechado'] and not janelas:
            raise serializers.ValidationError({'janelas': 'Adicione pelo menos um horário para este dia.'})
        if len(janelas) > 8:
            raise serializers.ValidationError({'janelas': 'Use no máximo oito intervalos por dia.'})
        for janela in janelas:
            if janela['abre_em'] == janela['fecha_em'] or janela['abre_em'].second or janela['fecha_em'].second or janela['abre_em'].microsecond or janela['fecha_em'].microsecond:
                raise serializers.ValidationError({'janelas': 'Informe horários diferentes de abertura e fechamento, em horas e minutos.'})
        return attrs


class BannerAdminSerializer(serializers.ModelSerializer):
    def validate_link(self, value):
        from urllib.parse import urlsplit
        if value and not ((value.startswith('/') and not value.startswith('//')) or value.startswith('#') or urlsplit(value).scheme in ('https','http')):
            raise serializers.ValidationError('Use um link HTTP/HTTPS ou um caminho do site.')
        return value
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
            "ativo",
            "valido_de",
            "valido_ate",
        ]
