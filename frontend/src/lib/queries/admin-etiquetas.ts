import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApiClient } from "@/lib/admin-api-client";
import type { Paginated } from "@/types/api";
import type { EtiquetaCliente } from "@/types/admin-clientes";

const BASE = "/admin/customers/etiquetas";

export function useEtiquetasClientes() {
  return useQuery({
    queryKey: ["admin", "etiquetas-clientes"],
    queryFn: async () => (await adminApiClient.get<Paginated<EtiquetaCliente>>(`${BASE}/`)).results,
  });
}

function useInvalidarEtiquetas() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["admin", "etiquetas-clientes"] });
    queryClient.invalidateQueries({ queryKey: ["admin", "clientes"] });
  };
}

export function useCriarEtiquetaCliente() {
  const invalidar = useInvalidarEtiquetas();
  return useMutation({
    mutationFn: (payload: { nome: string; cor?: string }) =>
      adminApiClient.post<EtiquetaCliente>(`${BASE}/`, payload),
    onSuccess: invalidar,
  });
}

export function useAtualizarEtiquetaCliente() {
  const invalidar = useInvalidarEtiquetas();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: { nome: string; cor?: string } }) =>
      adminApiClient.patch<EtiquetaCliente>(`${BASE}/${id}/`, payload),
    onSuccess: invalidar,
  });
}

export function useExcluirEtiquetaCliente() {
  const invalidar = useInvalidarEtiquetas();
  return useMutation({
    mutationFn: (id: number) => adminApiClient.delete(`${BASE}/${id}/`),
    onSuccess: invalidar,
  });
}
