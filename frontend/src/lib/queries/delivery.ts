import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { EnderecoEntrada } from "@/types/api";

export interface ConfiguracaoEntrega {
  ativa: boolean; disponivel: boolean; taxa_entrega: string; pedido_minimo: string;
  frete_gratis_acima_de: string | null; tempo_estimado_minutos: number;
}

export function useConfiguracaoEntrega() {
  return useQuery({queryKey: ["entrega-configuracao"], queryFn: () => apiClient.get<ConfiguracaoEntrega>("/entrega/configuracao/"), refetchInterval: 15000});
}

export interface AreaEntrega {
  id: number;
  tipo: string;
  nome: string;
  taxa_entrega: string;
  pedido_minimo: string;
  frete_gratis_acima_de: string | null;
  tempo_estimado_minutos: number;
}

export function useAreasEntrega() {
  return useQuery({
    queryKey: ["areas-entrega"],
    queryFn: async () => {
      const config = await apiClient.get<ConfiguracaoEntrega>("/entrega/configuracao/");
      return config.disponivel ? [{...config, id: 0, tipo: "cidade", nome: "Entrega padrão"}] as AreaEntrega[] : [];
    },
    refetchInterval: 15000,
  });
}

export function useCotacaoEntrega(subtotal: number, endereco: EnderecoEntrada, enabled: boolean) {
  // JSON preserva resíduos como 59.699999999999996; a API recebe reais e centavos.
  const subtotalMonetario = subtotal.toFixed(2);
  return useQuery({
    queryKey: ["cotacao-entrega", subtotalMonetario, endereco],
    queryFn: () => apiClient.post<{ taxa_entrega: string }>("/entrega/cotar/", { subtotal: subtotalMonetario, endereco }),
    enabled: enabled && Boolean(endereco.logradouro && endereco.numero && endereco.bairro && (endereco.cep ?? "").replace(/\D/g, "").length === 8),
    retry: false,
  });
}
