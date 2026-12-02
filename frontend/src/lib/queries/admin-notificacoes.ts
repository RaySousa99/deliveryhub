import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApiClient } from "@/lib/admin-api-client";
import type { NotificacaoFeedItem } from "@/types/admin-dashboard";
import {useAdminMe} from './admin-auth';

export function useAdminNotificacoes() {
  const {data:me}=useAdminMe();
  return useQuery({
    queryKey: ["admin", "notificacoes"],
    enabled:me?.acessos?.includes('pedidos')??false,
    queryFn: () => adminApiClient.get<NotificacaoFeedItem[]>("/admin/notificacoes/"),
    refetchInterval: 20_000,
  });
}

export function useMarcarNotificacoesLidas() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => adminApiClient.post("/admin/notificacoes/marcar-lidas/"),
    onSuccess: () => {
      queryClient.setQueryData<NotificacaoFeedItem[]>(["admin", "notificacoes"], (atual) =>
        atual?.map((n) => ({ ...n, lida: true }))
      );
    },
  });
}
