import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { FormaPagamento, Paginated } from "@/types/api";

export function useFormasPagamento() {
  return useQuery({
    queryKey: ["formas-pagamento"],
    queryFn: async () => (await apiClient.get<Paginated<FormaPagamento>>("/formas-pagamento/")).results,
    staleTime: 5 * 60 * 1000,
  });
}
