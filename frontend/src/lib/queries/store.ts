import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { Banner, ConfiguracaoLoja, HorarioFuncionamento, Paginated } from "@/types/api";

export function useConfiguracaoLoja() {
  return useQuery({
    queryKey: ["configuracao-loja"],
    queryFn: async () => apiClient.get<ConfiguracaoLoja>("/configuracao/"),
    staleTime: 5 * 60 * 1000,
    // status_manual pode mudar a qualquer momento pelo admin — poll curto garante que uma
    // aba do cliente já aberta reflita "loja fechada" em tempo real, sem precisar recarregar.
    refetchInterval: 20_000,
  });
}

export function useBanners() {
  return useQuery({
    queryKey: ["banners"],
    staleTime: 60_000,
    queryFn: async () => (await apiClient.get<Paginated<Banner>>("/banners/?ordering=ordem")).results,
  });
}

export function useHorarios() {
  return useQuery({
    queryKey: ["horarios"],
    queryFn: async () => (await apiClient.get<Paginated<HorarioFuncionamento>>("/horarios/")).results,
    staleTime: 5 * 60 * 1000,
  });
}
