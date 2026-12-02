import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApiClient } from "@/lib/admin-api-client";
import type { Paginated } from "@/types/api";
import type { CuponsFiltrosAdmin, Cupom, CupomWritePayload } from "@/types/admin-promotions";

const BASE = "/admin/promotions/cupons";

function montarQueryString(filtros: CuponsFiltrosAdmin) {
  const params = new URLSearchParams();
  if (filtros.ativo !== undefined) params.set("ativo", String(filtros.ativo));
  if (filtros.search) params.set("search", filtros.search);
  if (filtros.page) params.set("page", String(filtros.page));
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function useCuponsAdmin(filtros: CuponsFiltrosAdmin = {}) {
  return useQuery({
    queryKey: ["admin", "cupons", filtros],
    queryFn: () => adminApiClient.get<Paginated<Cupom>>(`${BASE}/${montarQueryString(filtros)}`),
  });
}

function useInvalidarCupons() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["admin", "cupons"] });
}

export function useCriarCupomAdmin() {
  const invalidar = useInvalidarCupons();
  return useMutation({
    mutationFn: (payload: CupomWritePayload) => adminApiClient.post<Cupom>(`${BASE}/`, payload),
    onSuccess: invalidar,
  });
}

export function useAtualizarCupomAdmin() {
  const invalidar = useInvalidarCupons();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: CupomWritePayload }) =>
      adminApiClient.patch<Cupom>(`${BASE}/${id}/`, payload),
    onSuccess: invalidar,
  });
}

export function useExcluirCupomAdmin() {
  const invalidar = useInvalidarCupons();
  return useMutation({
    mutationFn: (id: number) => adminApiClient.delete(`${BASE}/${id}/`),
    onSuccess: invalidar,
  });
}
