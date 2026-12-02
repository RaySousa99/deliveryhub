import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApiClient } from "@/lib/admin-api-client";
import type { Paginated } from "@/types/api";
import type {
  ImagemProdutoAdmin,
  ProdutoAdminDetalhe,
  ProdutoAdminLista,
  ProdutoAdminWritePayload,
  ProdutosFiltrosAdmin,
} from "@/types/admin-produtos";

const BASE = "/admin/catalog/produtos";
const BASE_GALERIA = "/admin/catalog/imagens-produto";

function montarQueryString(filtros: ProdutosFiltrosAdmin) {
  const params = new URLSearchParams();
  if (filtros.categoria) params.set("categoria", filtros.categoria);
  if (filtros.disponivel !== undefined) params.set("disponivel", String(filtros.disponivel));
  if (filtros.destaque !== undefined) params.set("destaque", String(filtros.destaque));
  if (filtros.promocao !== undefined) params.set("promocao", String(filtros.promocao));
  if (filtros.status) params.set("status", filtros.status);
  if (filtros.busca) params.set("search", filtros.busca);
  if (filtros.ordering) params.set("ordering", filtros.ordering);
  if (filtros.page) params.set("page", String(filtros.page));
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function useInvalidarCatalogoAdmin() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["admin", "produtos"] });
    queryClient.invalidateQueries({ queryKey: ["admin", "categorias"] });
  };
}

export function useProdutosAdmin(filtros: ProdutosFiltrosAdmin) {
  return useQuery({
    queryKey: ["admin", "produtos", "lista", filtros],
    queryFn: () => adminApiClient.get<Paginated<ProdutoAdminLista>>(`${BASE}/${montarQueryString(filtros)}`),
  });
}

/** Busca avulsa pro "carregar mais" — mesma lógica de admin-pedidos.ts: a primeira página
 * fica com o useQuery, páginas extras são carregadas uma vez só e acumuladas à parte. */
export function buscarPaginaProdutosAdmin(filtros: ProdutosFiltrosAdmin) {
  return adminApiClient.get<Paginated<ProdutoAdminLista>>(`${BASE}/${montarQueryString(filtros)}`);
}

export function useProdutoAdminDetalhe(slug: string | null) {
  return useQuery({
    queryKey: ["admin", "produtos", "detalhe", slug],
    queryFn: () => adminApiClient.get<ProdutoAdminDetalhe>(`${BASE}/${slug}/`),
    enabled: !!slug,
  });
}

export function useCriarProdutoAdmin() {
  const invalidar = useInvalidarCatalogoAdmin();
  return useMutation({
    mutationFn: (payload: ProdutoAdminWritePayload) => adminApiClient.post<ProdutoAdminDetalhe>(`${BASE}/`, payload),
    onSuccess: invalidar,
  });
}

export function useAtualizarProdutoAdmin() {
  const invalidar = useInvalidarCatalogoAdmin();
  return useMutation({
    mutationFn: ({ slug, payload }: { slug: string; payload: Partial<ProdutoAdminWritePayload> }) =>
      adminApiClient.patch<ProdutoAdminDetalhe>(`${BASE}/${slug}/`, payload),
    onSuccess: invalidar,
  });
}

export function useExcluirProdutoAdmin() {
  const invalidar = useInvalidarCatalogoAdmin();
  return useMutation({
    mutationFn: (slug: string) => adminApiClient.delete(`${BASE}/${slug}/`),
    onSuccess: invalidar,
  });
}

export function useDuplicarProdutoAdmin() {
  const invalidar = useInvalidarCatalogoAdmin();
  return useMutation({
    mutationFn: (slug: string) => adminApiClient.post<ProdutoAdminDetalhe>(`${BASE}/${slug}/duplicar/`),
    onSuccess: invalidar,
  });
}

export function useUploadImagemPrincipal() {
  const invalidar = useInvalidarCatalogoAdmin();
  return useMutation({
    mutationFn: ({ slug, arquivo }: { slug: string; arquivo: File }) => {
      const form = new FormData();
      form.append("imagem", arquivo);
      return adminApiClient.patch<ProdutoAdminDetalhe>(`${BASE}/${slug}/imagem_principal/`, form);
    },
    onSuccess: invalidar,
  });
}

export function useImagensGaleria(produtoId: number | null) {
  return useQuery({
    queryKey: ["admin", "produtos", "galeria", produtoId],
    queryFn: () => adminApiClient.get<Paginated<ImagemProdutoAdmin>>(`${BASE_GALERIA}/?produto=${produtoId}`),
    enabled: !!produtoId,
  });
}

export function useUploadImagemGaleria() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ produtoId, arquivo, ordem }: { produtoId: number; arquivo: File; ordem: number }) => {
      const form = new FormData();
      form.append("produto", String(produtoId));
      form.append("imagem", arquivo);
      form.append("ordem", String(ordem));
      return adminApiClient.post<ImagemProdutoAdmin>(`${BASE_GALERIA}/`, form);
    },
    onSuccess: (_dado, variaveis) =>
      queryClient.invalidateQueries({ queryKey: ["admin", "produtos", "galeria", variaveis.produtoId] }),
  });
}

export function useExcluirImagemGaleria() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id }: { id: number; produtoId: number }) => adminApiClient.delete(`${BASE_GALERIA}/${id}/`),
    onSuccess: (_dado, variaveis) =>
      queryClient.invalidateQueries({ queryKey: ["admin", "produtos", "galeria", variaveis.produtoId] }),
  });
}
