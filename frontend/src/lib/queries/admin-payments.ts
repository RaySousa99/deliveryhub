import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApiClient } from "@/lib/admin-api-client";
import type { Paginated } from "@/types/api";
import type { FormaPagamentoAdmin, FormaPagamentoWritePayload } from "@/types/admin-configuracoes";

const BASE = "/admin/payments/formas-pagamento";

export function useFormasPagamentoAdmin() {
  return useQuery({
    queryKey: ["admin", "formas-pagamento"],
    queryFn: async () => (await adminApiClient.get<Paginated<FormaPagamentoAdmin>>(`${BASE}/`)).results,
  });
}

export function useAtualizarFormaPagamentoAdmin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: FormaPagamentoWritePayload }) =>
      adminApiClient.patch<FormaPagamentoAdmin>(`${BASE}/${id}/`, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "formas-pagamento"] }),
  });
}
