import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApiClient } from "@/lib/admin-api-client";
import type { Paginated } from "@/types/api";
import type { AreaEntrega, AreaEntregaWritePayload } from "@/types/admin-configuracoes";
import type { ConfiguracaoEntrega } from "./delivery";

export interface CidadeEntrega { id: number; codigo_ibge: string; nome: string; estado: string; ativa: boolean }
export interface Municipio { codigo_ibge: string; nome: string; estado: string }
export interface BloqueioEntrega { id: number; nome: string; bairro: string; cidade: number | null; cep_inicial: string; cep_final: string; ativo: boolean }

export function useConfiguracaoEntregaAdmin() {
  return useQuery({ queryKey: ["admin", "delivery", "config"], queryFn: () => adminApiClient.get<ConfiguracaoEntrega>("/admin/delivery/configuracao/") });
}
export function useCidadesEntregaAdmin() {
  return useQuery({ queryKey: ["admin", "delivery", "cidades"], queryFn: () => adminApiClient.get<CidadeEntrega[]>("/admin/delivery/cidades/") });
}
export function useBloqueiosEntregaAdmin() {
  return useQuery({ queryKey: ["admin", "delivery", "bloqueios"], queryFn: () => adminApiClient.get<BloqueioEntrega[]>("/admin/delivery/bloqueios/") });
}
export function useMunicipios(uf: string) {
  return useQuery({ queryKey: ["admin", "municipios", uf], queryFn: () => adminApiClient.get<Municipio[]>(`/admin/delivery/municipios/?uf=${uf}`), enabled: Boolean(uf), staleTime: 86400000, retry: false });
}
export function useSalvarEntrega() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { recurso: "configuracao" | "cidades" | "bloqueios"; id?: number; excluir?: boolean; payload?: unknown }) => {
      const path = `/admin/delivery/${data.recurso}/${data.id ? `${data.id}/` : ""}`;
      if (data.excluir) return adminApiClient.delete(path);
      if (data.recurso === "configuracao" || data.id) return adminApiClient.patch(path, data.payload);
      return adminApiClient.post(path, data.payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "delivery"] });
      queryClient.invalidateQueries({ queryKey: ["entrega-configuracao"] });
      queryClient.invalidateQueries({ queryKey: ["areas-entrega"] });
      queryClient.invalidateQueries({ queryKey: ["cotacao-entrega"] });
    },
  });
}

const BASE = "/admin/delivery/areas-entrega";

export function useAreasEntregaAdmin() {
  return useQuery({
    queryKey: ["admin", "areas-entrega"],
    queryFn: async () => (await adminApiClient.get<Paginated<AreaEntrega>>(`${BASE}/`)).results,
  });
}

function useInvalidarAreasEntrega() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["admin", "areas-entrega"] });
}

export function useCriarAreaEntregaAdmin() {
  const invalidar = useInvalidarAreasEntrega();
  return useMutation({
    mutationFn: (payload: AreaEntregaWritePayload) => adminApiClient.post<AreaEntrega>(`${BASE}/`, payload),
    onSuccess: invalidar,
  });
}

export function useAtualizarAreaEntregaAdmin() {
  const invalidar = useInvalidarAreasEntrega();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: AreaEntregaWritePayload }) =>
      adminApiClient.patch<AreaEntrega>(`${BASE}/${id}/`, payload),
    onSuccess: invalidar,
  });
}

export function useExcluirAreaEntregaAdmin() {
  const invalidar = useInvalidarAreasEntrega();
  return useMutation({
    mutationFn: (id: number) => adminApiClient.delete(`${BASE}/${id}/`),
    onSuccess: invalidar,
  });
}
