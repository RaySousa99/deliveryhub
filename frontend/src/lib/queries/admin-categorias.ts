import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApiClient } from "@/lib/admin-api-client";
import type { Paginated } from "@/types/api";
import type { CategoriaAdmin, CategoriaAdminWritePayload } from "@/types/admin-produtos";

const BASE = "/admin/catalog/categorias";

export function useCategoriasAdmin() {
  return useQuery({
    queryKey: ["admin", "categorias"],
    queryFn: async () => (await adminApiClient.get<Paginated<CategoriaAdmin>>(`${BASE}/?ordering=ordem`)).results,
  });
}

function useInvalidarCategorias() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["admin", "categorias"] });
}

export function useCriarCategoriaAdmin() {
  const invalidar = useInvalidarCategorias();
  return useMutation({
    mutationFn: (payload: CategoriaAdminWritePayload) => adminApiClient.post<CategoriaAdmin>(`${BASE}/`, payload),
    onSuccess: invalidar,
  });
}

export function useAtualizarCategoriaAdmin() {
  const invalidar = useInvalidarCategorias();
  return useMutation({
    mutationFn: ({ slug, payload }: { slug: string; payload: Partial<CategoriaAdminWritePayload> }) =>
      adminApiClient.patch<CategoriaAdmin>(`${BASE}/${slug}/`, payload),
    onSuccess: invalidar,
  });
}

export function useExcluirCategoriaAdmin() {
  const invalidar = useInvalidarCategorias();
  return useMutation({
    mutationFn: (slug: string) => adminApiClient.delete(`${BASE}/${slug}/`),
    onSuccess: invalidar,
  });
}
