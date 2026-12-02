import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApiClient } from "@/lib/admin-api-client";
import type { Paginated, Pedido, PedidoEntrada } from "@/types/api";
import type {
  ClienteAdminDetalhe,
  ClienteAdminLista,
  ClienteAdminWritePayload,
  ClienteVisitante,
  ClientesContadores,
  ClientesFiltrosAdmin,
} from "@/types/admin-clientes";

const BASE = "/admin/customers/clientes";

export type PedidoManualPayload = Omit<PedidoEntrada, "nome_contato" | "telefone_contato">;

function montarQueryString(filtros: ClientesFiltrosAdmin) {
  const params = new URLSearchParams();
  if (filtros.cidade) params.set("cidade", filtros.cidade);
  if (filtros.bloqueado !== undefined) params.set("bloqueado", String(filtros.bloqueado));
  if (filtros.cliente_novo !== undefined) params.set("cliente_novo", String(filtros.cliente_novo));
  if (filtros.cliente_frequente !== undefined) params.set("cliente_frequente", String(filtros.cliente_frequente));
  if (filtros.aniversariante) params.set("aniversariante", filtros.aniversariante);
  if (filtros.etiqueta) params.set("etiqueta", filtros.etiqueta);
  if (filtros.busca) params.set("search", filtros.busca);
  if (filtros.ordering) params.set("ordering", filtros.ordering);
  if (filtros.page) params.set("page", String(filtros.page));
  const query = params.toString();
  return query ? `?${query}` : "";
}

function useInvalidarClientesAdmin() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["admin", "clientes"] });
    queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
  };
}

export function useClientesAdmin(filtros: ClientesFiltrosAdmin) {
  return useQuery({
    queryKey: ["admin", "clientes", "lista", filtros],
    queryFn: () => adminApiClient.get<Paginated<ClienteAdminLista>>(`${BASE}/${montarQueryString(filtros)}`),
  });
}

export function buscarPaginaClientesAdmin(filtros: ClientesFiltrosAdmin) {
  return adminApiClient.get<Paginated<ClienteAdminLista>>(`${BASE}/${montarQueryString(filtros)}`);
}

export function useClienteAdminDetalhe(id: number | null) {
  return useQuery({
    queryKey: ["admin", "clientes", "detalhe", id],
    queryFn: () => adminApiClient.get<ClienteAdminDetalhe>(`${BASE}/${id}/`),
    enabled: !!id,
  });
}

export function useAtualizarClienteAdmin() {
  const invalidar = useInvalidarClientesAdmin();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<ClienteAdminWritePayload> }) =>
      adminApiClient.patch<ClienteAdminDetalhe>(`${BASE}/${id}/`, payload),
    onSuccess: invalidar,
  });
}

export function useExcluirClienteAdmin() {
  const invalidar = useInvalidarClientesAdmin();
  return useMutation({
    mutationFn: (id: number) => adminApiClient.delete(`${BASE}/${id}/`),
    onSuccess: invalidar,
  });
}

export function useBloquearClienteAdmin() {
  const invalidar = useInvalidarClientesAdmin();
  return useMutation({
    mutationFn: (id: number) => adminApiClient.post<ClienteAdminDetalhe>(`${BASE}/${id}/bloquear/`),
    onSuccess: invalidar,
  });
}

export function useDesbloquearClienteAdmin() {
  const invalidar = useInvalidarClientesAdmin();
  return useMutation({
    mutationFn: (id: number) => adminApiClient.post<ClienteAdminDetalhe>(`${BASE}/${id}/desbloquear/`),
    onSuccess: invalidar,
  });
}

export function useDefinirEnderecoPrincipal() {
  const invalidar = useInvalidarClientesAdmin();
  return useMutation({
    mutationFn: ({ id, enderecoId }: { id: number; enderecoId: number }) =>
      adminApiClient.post<ClienteAdminDetalhe>(`${BASE}/${id}/definir_endereco_principal/`, { endereco_id: enderecoId }),
    onSuccess: invalidar,
  });
}

export function useGerarCupomCliente() {
  return useMutation({
    mutationFn: ({ id, percentual, validoPorDias }: { id: number; percentual: number; validoPorDias: number }) =>
      adminApiClient.post<{ codigo: string; valor: string; valido_ate: string }>(`${BASE}/${id}/gerar_cupom/`, {
        percentual,
        valido_por_dias: validoPorDias,
      }),
  });
}

export function useCriarPedidoManual() {
  const queryClient = useQueryClient();
  const invalidar = useInvalidarClientesAdmin();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: PedidoManualPayload }) =>
      adminApiClient.post<Pedido>(`${BASE}/${id}/criar_pedido/`, payload),
    onSuccess: () => {
      invalidar();
      queryClient.invalidateQueries({ queryKey: ["admin", "pedidos"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "notificacoes"] });
    },
  });
}

export function useClientesContadores() {
  return useQuery({
    queryKey: ["admin", "clientes", "contadores"],
    queryFn: () => adminApiClient.get<ClientesContadores>(`${BASE}/contadores/`),
  });
}

export function useVisitantes(busca?: string) {
  return useQuery({
    queryKey: ["admin", "clientes", "visitantes", busca],
    queryFn: () =>
      adminApiClient.get<Paginated<ClienteVisitante>>(`${BASE}/visitantes/${busca ? `?search=${encodeURIComponent(busca)}` : ""}`),
  });
}

export function buscarExportacaoClientes(filtros: ClientesFiltrosAdmin) {
  return adminApiClient.get<ClienteAdminLista[]>(`${BASE}/exportar/${montarQueryString(filtros)}`);
}
