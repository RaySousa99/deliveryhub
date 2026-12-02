import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { Categoria, Nicho, Paginated, Produto, ProdutoDetail } from "@/types/api";

export type CategoriaVitrine = Categoria & {produtos_preview: Produto[]};

export async function todasPaginas<T>(caminho: string): Promise<T[]> {
  const itens: T[] = [];
  for (let pagina=1; ; pagina++) {
    const dados = await apiClient.get<Paginated<T>>(`${caminho}${caminho.includes('?') ? '&' : '?'}page=${pagina}`);
    itens.push(...dados.results);
    if (!dados.next) return itens;
  }
}

export function useVitrine() {
  return useQuery({queryKey:['vitrine'], queryFn:() => todasPaginas<CategoriaVitrine>('/vitrine/'), staleTime:60_000});
}

export function useCategorias() {
  return useQuery({
    queryKey: ['vitrine'],
    queryFn: () => todasPaginas<CategoriaVitrine>('/vitrine/'),
    select: (dados) => dados as Categoria[],
    staleTime: 60_000,
  });
}

export function useNichos() {
  return useQuery({
    queryKey: ["nichos"],
    queryFn: () => todasPaginas<Nicho>('/nichos/'),
    staleTime: 60_000,
  });
}

export function useProdutos(
  params: { categoriaSlug?: string; destaque?: boolean; emPromocao?: boolean; search?: string } = {}, enabled = true
) {
  const query = new URLSearchParams();
  if (params.categoriaSlug) query.set("categoria__slug", params.categoriaSlug);
  if (params.destaque) query.set("destaque", "true");
  if (params.emPromocao) query.set("em_promocao", "true");
  if (params.search) query.set("search", params.search);

  return useQuery({
    queryKey: ["produtos", params],
    queryFn: () => todasPaginas<Produto>(`/produtos/?${query.toString()}`),
    enabled,
    staleTime: 60_000,
  });
}

export function useProdutoDetail(slug: string | null) {
  return useQuery({
    queryKey: ["produto", slug],
    queryFn: async () => apiClient.get<ProdutoDetail>(`/produtos/${slug}/`),
    enabled: Boolean(slug),
  });
}
