import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApiClient } from "@/lib/admin-api-client";
import type { Paginated, Pedido } from "@/types/api";
import type { PedidoListaAdmin, PedidosContadores, PedidosFiltrosAdmin } from "@/types/admin-pedidos";

const BASE = "/admin/pedidos";
const ATUALIZACAO_AUTOMATICA_MS = 15_000;

function montarQueryString(filtros: PedidosFiltrosAdmin) {
  const params = new URLSearchParams();
  if (filtros.tipo_atendimento) params.set("tipo_atendimento", filtros.tipo_atendimento);
  if (filtros.status) params.set("status", filtros.status);
  if (filtros.forma_pagamento) params.set("forma_pagamento", filtros.forma_pagamento);
  if (filtros.data_inicio) params.set("data_inicio", filtros.data_inicio);
  if (filtros.data_fim) params.set("data_fim", filtros.data_fim);
  if (filtros.busca) params.set("search", filtros.busca);
  if (filtros.ordering) params.set("ordering", filtros.ordering);
  if (filtros.page) params.set("page", String(filtros.page));
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function usePedidosAdmin(filtros: PedidosFiltrosAdmin) {
  return useQuery({
    queryKey: ["admin", "pedidos", "lista", filtros],
    queryFn: () => adminApiClient.get<Paginated<PedidoListaAdmin>>(`${BASE}/${montarQueryString(filtros)}`),
    refetchInterval: ATUALIZACAO_AUTOMATICA_MS,
    placeholderData: (dadosAnteriores) => dadosAnteriores,
  });
}

/** Busca avulsa (fora do polling do React Query) usada pelo "carregar mais" — a primeira
 * página continua se atualizando sozinha via usePedidosAdmin; páginas extras são carregadas
 * uma única vez e mantidas à parte para não entrarem no ciclo de refetch automático. */
export function buscarPaginaPedidosAdmin(filtros: PedidosFiltrosAdmin) {
  return adminApiClient.get<Paginated<PedidoListaAdmin>>(`${BASE}/${montarQueryString(filtros)}`);
}

export function usePedidoAdminDetalhe(numero: string | null) {
  return useQuery({
    queryKey: ["admin", "pedidos", "detalhe", numero],
    queryFn: () => adminApiClient.get<Pedido>(`${BASE}/${numero}/`),
    enabled: !!numero,
  });
}

export function usePedidosContadores() {
  return useQuery({
    queryKey: ["admin", "pedidos", "contadores"],
    queryFn: () => adminApiClient.get<PedidosContadores>(`${BASE}/contadores/`),
    refetchInterval: ATUALIZACAO_AUTOMATICA_MS,
  });
}

function useInvalidarPedidos() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["admin", "pedidos"] });
    queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    queryClient.invalidateQueries({ queryKey: ["admin", "notificacoes"] });
  };
}

export function useAvancarStatusPedido() {
  const queryClient = useQueryClient();
  const invalidar = useInvalidarPedidos();
  return useMutation({
    mutationFn: (numero: string) => adminApiClient.post<Pedido>(`${BASE}/${numero}/avancar_status/`),
    onSuccess: (pedido) => {
      queryClient.setQueryData(["admin", "pedidos", "detalhe", pedido.numero], pedido);
      invalidar();
    },
  });
}

export function useCancelarPedidoAdmin() {
  const queryClient = useQueryClient();
  const invalidar = useInvalidarPedidos();
  return useMutation({
    mutationFn: ({ numero, motivo }: { numero: string; motivo?: string }) =>
      adminApiClient.post<Pedido>(`${BASE}/${numero}/cancelar/`, { motivo }),
    onSuccess: (pedido) => {
      queryClient.setQueryData(["admin", "pedidos", "detalhe", pedido.numero], pedido);
      invalidar();
    },
  });
}
