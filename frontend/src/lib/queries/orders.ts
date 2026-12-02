import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { useMe } from "@/lib/queries/auth";
import type { Paginated, Pedido, PedidoEntrada } from "@/types/api";

const STATUS_TERMINAIS = new Set(["entregue", "cancelado"]);

export function useCriarPedido() {
  return useMutation({
    mutationFn: async (data: PedidoEntrada) => {
      const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(data))))).map(b=>b.toString(16).padStart(2,'0')).join('');
      let anterior: {hash:string;chave:string}|null=null;
      try {anterior=JSON.parse(sessionStorage.getItem('checkout-idempotency')??'null');}catch{}
      const chave=anterior?.hash===digest ? anterior.chave : crypto.randomUUID();
      sessionStorage.setItem('checkout-idempotency',JSON.stringify({hash:digest,chave}));
      const pedido=await apiClient.post<Pedido>('/pedidos/',data,{'Idempotency-Key':chave});
      sessionStorage.removeItem('checkout-idempotency');
      return pedido;
    },
  });
}

export function usePedidos(pagina=1) {
  const { data: me } = useMe();
  return useQuery({
    queryKey: ["pedidos", me?.id, pagina],
    queryFn: () => apiClient.get<Paginated<Pedido>>(`/pedidos/?page=${pagina}`),
    enabled: Boolean(me),
  });
}

export function usePedido(numero: string | null) {
  return useQuery({
    queryKey: ["pedido", numero],
    queryFn: async () => apiClient.get<Pedido>(`/pedidos/${numero}/`),
    enabled: Boolean(numero),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status && STATUS_TERMINAIS.has(status) ? false : 15000;
    },
  });
}

export function useCancelarPedido() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ numero, motivo }: { numero: string; motivo?: string }) =>
      apiClient.post<Pedido>(`/pedidos/${numero}/cancelar/`, { motivo }),
    onSuccess: (pedido) => {
      queryClient.setQueryData(["pedido", pedido.numero], pedido);
      queryClient.invalidateQueries({ queryKey: ["pedidos"] });
    },
  });
}
