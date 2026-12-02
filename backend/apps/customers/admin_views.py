from decimal import Decimal

from django.db.models import Count, Max, Q, Sum
from django.db.models.functions import Coalesce
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend

from apps.accounts.authentication import AdminCookieJWTAuthentication
from apps.accounts.permissions import IsAdminStaff
from apps.orders.models import Pedido
from apps.orders.serializers import PedidoCriarSerializer, PedidoDetailSerializer
from apps.orders.services import PedidoError
from apps.orders.services import criar_pedido as criar_pedido_service

from .admin_filters import ClienteAdminFilter
from .admin_serializers import (
    ClienteAdminDetailSerializer,
    ClienteAdminListSerializer,
    ClienteAdminWriteSerializer,
    EtiquetaClienteSerializer,
)
from .models import Cliente, EtiquetaCliente

PEDIDOS_VALIDOS = ~Q(pedidos__status=Pedido.Status.CANCELADO)


class AdminClientesPagination(PageNumberPagination):
    page_size = 24


class ClienteAdminViewSet(viewsets.ModelViewSet):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_class = ClienteAdminFilter
    search_fields = ["nome", "telefone", "usuario__email"]
    ordering_fields = ["nome", "criado_em", "total_gasto", "total_pedidos", "ultima_compra"]
    ordering = ["-criado_em"]
    pagination_class = AdminClientesPagination

    def _queryset_base(self):
        return (
            Cliente.objects.filter(excluido_em__isnull=True)
            .select_related("usuario")
            .prefetch_related("etiquetas")
            .annotate(
                total_pedidos=Count("pedidos", filter=PEDIDOS_VALIDOS),
                total_gasto=Coalesce(Sum("pedidos__total", filter=PEDIDOS_VALIDOS), Decimal("0")),
                ultima_compra=Max("pedidos__criado_em", filter=PEDIDOS_VALIDOS),
            )
        )

    def get_queryset(self):
        qs = self._queryset_base()
        if self.action != "list":
            qs = qs.annotate(maior_compra=Max("pedidos__total", filter=PEDIDOS_VALIDOS)).prefetch_related("enderecos")
        return qs

    def get_serializer_class(self):
        if self.action == "list":
            return ClienteAdminListSerializer
        if self.action in ("update", "partial_update"):
            return ClienteAdminWriteSerializer
        return ClienteAdminDetailSerializer

    def _detalhe(self, cliente):
        fresh = (
            self._queryset_base()
            .annotate(maior_compra=Max("pedidos__total", filter=PEDIDOS_VALIDOS))
            .prefetch_related("enderecos")
            .get(pk=cliente.pk)
        )
        return ClienteAdminDetailSerializer(fresh, context=self.get_serializer_context()).data

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        cliente = serializer.save()
        return Response(self._detalhe(cliente))

    def destroy(self, request, *args, **kwargs):
        cliente = self.get_object()
        cliente.excluir()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"])
    def bloquear(self, request, pk=None):
        cliente = self.get_object()
        cliente.bloqueado = True
        cliente.save(update_fields=["bloqueado"])
        return Response(self._detalhe(cliente))

    @action(detail=True, methods=["post"])
    def desbloquear(self, request, pk=None):
        cliente = self.get_object()
        cliente.bloqueado = False
        cliente.save(update_fields=["bloqueado"])
        return Response(self._detalhe(cliente))

    @action(detail=True, methods=["post"])
    def definir_endereco_principal(self, request, pk=None):
        cliente = self.get_object()
        endereco = cliente.enderecos.filter(pk=request.data.get("endereco_id")).first()
        if not endereco:
            return Response({"detail": "Endereço não encontrado."}, status=status.HTTP_404_NOT_FOUND)
        cliente.enderecos.exclude(pk=endereco.pk).update(padrao=False)
        endereco.padrao = True
        endereco.save(update_fields=["padrao"])
        return Response(self._detalhe(cliente))

    @action(detail=True, methods=["post"])
    def gerar_cupom(self, request, pk=None):
        cliente = self.get_object()
        percentual = request.data.get("percentual")
        if not percentual:
            return Response({"detail": "Informe o percentual de desconto."}, status=status.HTTP_400_BAD_REQUEST)
        dias_validade = int(request.data.get("valido_por_dias", 7))

        from apps.promotions.models import Cupom

        base_codigo = "".join(ch for ch in cliente.nome.upper() if ch.isalnum())[:6] or "CLIENTE"
        codigo = f"{base_codigo}{Cupom.objects.count() + 1000}"
        agora = timezone.now()
        cupom = Cupom.objects.create(
            codigo=codigo,
            descricao=f"Cupom gerado para {cliente.nome}",
            tipo_desconto=Cupom.TipoDesconto.PERCENTUAL,
            valor=Decimal(str(percentual)),
            limite_uso_total=1,
            limite_uso_por_cliente=1,
            valido_de=agora,
            valido_ate=agora + timezone.timedelta(days=dias_validade),
            ativo=True,
        )
        return Response(
            {"codigo": cupom.codigo, "valor": cupom.valor, "valido_ate": cupom.valido_ate},
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=["post"])
    def criar_pedido(self, request, pk=None):
        cliente = self.get_object()
        dados_entrada = dict(request.data)
        dados_entrada["nome_contato"] = cliente.nome
        dados_entrada["telefone_contato"] = cliente.telefone

        entrada = PedidoCriarSerializer(data=dados_entrada)
        entrada.is_valid(raise_exception=True)

        try:
            pedido = criar_pedido_service(entrada.validated_data, cliente_override=cliente)
        except PedidoError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(PedidoDetailSerializer(pedido).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["get"])
    def contadores(self, request):
        hoje = timezone.localdate()
        limite_novo = timezone.now() - timezone.timedelta(days=30)

        total = Cliente.objects.filter(excluido_em__isnull=True).count()
        novos_hoje = Cliente.objects.filter(excluido_em__isnull=True, criado_em__date=hoje).count()

        agregados = self._queryset_base()
        frequentes = agregados.filter(total_pedidos__gt=1).count()

        pedidos_hoje = Pedido.objects.filter(criado_em__date=hoje).exclude(status=Pedido.Status.CANCELADO).count()

        receita_total = Pedido.objects.exclude(status=Pedido.Status.CANCELADO).exclude(cliente__isnull=True).aggregate(
            total=Sum("total")
        )["total"] or Decimal("0")
        clientes_pagantes = (
            Pedido.objects.exclude(status=Pedido.Status.CANCELADO)
            .exclude(cliente__isnull=True)
            .values("cliente")
            .distinct()
            .count()
        )
        ticket_medio_geral = round(receita_total / clientes_pagantes, 2) if clientes_pagantes else Decimal("0")

        aniversariantes_hoje = Cliente.objects.filter(
            excluido_em__isnull=True, data_nascimento__month=hoje.month, data_nascimento__day=hoje.day
        ).count()
        dias_semana = [hoje + timezone.timedelta(days=i) for i in range(7)]
        condicao_semana = Q()
        for dia in dias_semana:
            condicao_semana |= Q(data_nascimento__month=dia.month, data_nascimento__day=dia.day)
        aniversariantes_semana = Cliente.objects.filter(excluido_em__isnull=True).filter(condicao_semana).count()
        aniversariantes_mes = Cliente.objects.filter(excluido_em__isnull=True, data_nascimento__month=hoje.month).count()

        cliente_destaque = agregados.filter(total_gasto__gt=0).order_by("-total_gasto").first()

        return Response(
            {
                "total_clientes": total,
                "novos_hoje": novos_hoje,
                "clientes_frequentes": frequentes,
                "pedidos_hoje": pedidos_hoje,
                "ticket_medio": ticket_medio_geral,
                "aniversariantes_hoje": aniversariantes_hoje,
                "aniversariantes_semana": aniversariantes_semana,
                "aniversariantes_mes": aniversariantes_mes,
                "cliente_destaque": (
                    {"id": cliente_destaque.id, "nome": cliente_destaque.nome, "total_gasto": cliente_destaque.total_gasto}
                    if cliente_destaque
                    else None
                ),
            }
        )

    @action(detail=False, methods=["get"])
    def visitantes(self, request):
        agregados = (
            Pedido.objects.filter(cliente__isnull=True)
            .exclude(status=Pedido.Status.CANCELADO)
            .values("telefone_contato")
            .annotate(
                nome=Max("nome_contato"),
                total_pedidos=Count("id"),
                total_gasto=Sum("total"),
                ultima_compra=Max("criado_em"),
            )
            .order_by("-ultima_compra")
        )

        busca = request.query_params.get("search")
        if busca:
            agregados = agregados.filter(Q(telefone_contato__icontains=busca) | Q(nome__icontains=busca))

        pagina = self.paginate_queryset(list(agregados))
        return self.get_paginated_response(pagina)

    @action(detail=False, methods=["get"])
    def exportar(self, request):
        queryset = self.filter_queryset(self.get_queryset())[:5000]
        serializer = ClienteAdminListSerializer(queryset, many=True, context=self.get_serializer_context())
        return Response(serializer.data)


class EtiquetaClienteViewSet(viewsets.ModelViewSet):
    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAdminStaff]
    serializer_class = EtiquetaClienteSerializer
    queryset = EtiquetaCliente.objects.all()
