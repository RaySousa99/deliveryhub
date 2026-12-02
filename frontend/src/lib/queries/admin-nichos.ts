import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApiClient } from "@/lib/admin-api-client";
import type { Paginated } from "@/types/api";
import type { Nicho, NichoWritePayload } from "@/types/admin-configuracoes";

const BASE = "/admin/catalog/nichos";

export function useNichosAdmin() {
  return useQuery({
    queryKey: ["admin", "nichos"],
    queryFn: async () => (await adminApiClient.get<Paginated<Nicho>>(`${BASE}/?ordering=ordem`)).results,
  });
}

function useInvalidarNichos() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["admin", "nichos"] });
}

export function useCriarNichoAdmin() {
  const invalidar = useInvalidarNichos();
  return useMutation({
    mutationFn: (payload: NichoWritePayload) => adminApiClient.post<Nicho>(`${BASE}/`, payload),
    onSuccess: invalidar,
  });
}

export function useAtualizarNichoAdmin() {
  const invalidar = useInvalidarNichos();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<NichoWritePayload> }) =>
      adminApiClient.patch<Nicho>(`${BASE}/${id}/`, payload),
    onSuccess: invalidar,
  });
}

export function useExcluirNichoAdmin() {
  const invalidar = useInvalidarNichos();
  return useMutation({
    mutationFn: (id: number) => adminApiClient.delete(`${BASE}/${id}/`),
    onSuccess: invalidar,
  });
}
