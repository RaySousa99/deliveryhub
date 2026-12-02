import { useMutation, useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { CupomValidado, Paginated, Promocao, PedidoEntrada } from "@/types/api";

export function usePromocoesAtivas() {
  return useQuery({
    queryKey: ["promocoes-ativas"],
    queryFn: async () => (await apiClient.get<Paginated<Promocao>>("/promocoes/")).results,
  });
}

export function useValidarCupom() {
  return useMutation({
    mutationFn: (data: { codigo: string; subtotal: number; tipo_atendimento: string; itens: PedidoEntrada["itens"] }) =>
      apiClient.post<CupomValidado>("/cupons/validar/", {...data, subtotal: data.subtotal.toFixed(2)}),
  });
}
