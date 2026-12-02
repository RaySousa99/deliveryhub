from rest_framework import mixins, status, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from decimal import Decimal

from apps.catalog.models import Produto
from apps.core.permissions import ReadOnlyOrAdmin

from .serializers import CupomValidacaoEntradaSerializer, CupomValidacaoSaidaSerializer, PromocaoSerializer
from .services import CupomInvalidoError, calcular_desconto, promocoes_ativas, validar_cupom


class PromocaoViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    """Só list: `promocoes_ativas()` filtra em Python (horário/dia da semana), então
    não é uma QuerySet passível de `.get()` por pk — não há caso de uso de detail
    endpoint aqui, a Home só precisa do carrossel."""

    serializer_class = PromocaoSerializer
    permission_classes = [ReadOnlyOrAdmin]

    def get_queryset(self):
        return promocoes_ativas()


class CupomValidarView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        entrada = CupomValidacaoEntradaSerializer(data=request.data)
        entrada.is_valid(raise_exception=True)

        cliente = getattr(request.user, "cliente", None) if request.user.is_authenticated else None
        produtos_ids = entrada.validated_data.get("produtos_ids") or []
        produtos = list(Produto.objects.filter(id__in=produtos_ids)) if produtos_ids else []
        itens = []
        for item in entrada.validated_data['itens']:
            produto = item['produto_id']
            adicionais = Decimal('0')
            for adicional in item['adicionais']:
                extra = adicional['item_adicional_id']
                if extra.grupo.produto_id != produto.pk or not extra.disponivel or not extra.grupo.ativo:
                    return Response({'detail': 'Adicional inválido para este produto.'}, status=400)
                adicionais += extra.preco_adicional * adicional['quantidade']
            itens.append({'produto': produto, 'subtotal': (produto.preco_atual + adicionais) * item['quantidade']})
        subtotal = sum((item['subtotal'] for item in itens), Decimal('0')) if itens else entrada.validated_data['subtotal']
        if itens:
            produtos = [item['produto'] for item in itens]

        try:
            cupom = validar_cupom(
                entrada.validated_data["codigo"],
                subtotal,
                cliente=cliente,
                tipo_atendimento=entrada.validated_data.get("tipo_atendimento") or None,
                produtos=produtos,
            )
            cupom.desconto = calcular_desconto(cupom, subtotal, itens=itens or None)
        except CupomInvalidoError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(CupomValidacaoSaidaSerializer(cupom).data)
