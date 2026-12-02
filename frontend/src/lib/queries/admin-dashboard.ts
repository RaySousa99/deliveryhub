import { useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApiClient } from "@/lib/admin-api-client";
import type {
  CategoriaMaisVendida,
  ClientesResumo,
  EstatisticasEmpresa,
  FormaPagamentoResumo,
  InfoSistema,
  MovimentoHora,
  PedidoResumo,
  PeriodoFaturamento,
  PontoFaturamento,
  ProdutoMaisVendido,
  ResumoHoje,
} from "@/types/admin-dashboard";

const BASE = "/admin/dashboard";
const ATUALIZACAO_AUTOMATICA_MS = 20_000;

export function useDashboardResumo() {
  return useQuery({
    queryKey: ["admin", "dashboard", "resumo"],
    queryFn: () => adminApiClient.get<ResumoHoje>(`${BASE}/resumo/`),
  });
}

export function useDashboardPedidosRecentes(limite = 10) {
  return useQuery({
    queryKey: ["admin", "dashboard", "pedidos-recentes", limite],
    queryFn: () => adminApiClient.get<PedidoResumo[]>(`${BASE}/pedidos-recentes/?limite=${limite}`),
  });
}

export function useDashboardPedidosAndamento(limite?: number) {
  return useQuery({
    queryKey: ["admin", "dashboard", "pedidos-andamento", limite],
    queryFn: () =>
      adminApiClient.get<PedidoResumo[]>(`${BASE}/pedidos-andamento/${limite ? `?limite=${limite}` : ""}`),
    refetchInterval: ATUALIZACAO_AUTOMATICA_MS,
  });
}

export function useDashboardProdutosMaisVendidos(limite = 5) {
  return useQuery({
    queryKey: ["admin", "dashboard", "produtos-mais-vendidos", limite],
    queryFn: () => adminApiClient.get<ProdutoMaisVendido[]>(`${BASE}/produtos-mais-vendidos/?limite=${limite}`),
  });
}

export function useDashboardCategoriasMaisVendidas() {
  return useQuery({
    queryKey: ["admin", "dashboard", "categorias-mais-vendidas"],
    queryFn: () => adminApiClient.get<CategoriaMaisVendida[]>(`${BASE}/categorias-mais-vendidas/`),
    refetchInterval: ATUALIZACAO_AUTOMATICA_MS,
  });
}

export function useDashboardFaturamento(periodo: PeriodoFaturamento) {
  return useQuery({
    queryKey: ["admin", "dashboard", "faturamento", periodo],
    queryFn: () => adminApiClient.get<PontoFaturamento[]>(`${BASE}/faturamento/?periodo=${periodo}`),
  });
}

export function useDashboardFormasPagamento() {
  return useQuery({
    queryKey: ["admin", "dashboard", "formas-pagamento"],
    queryFn: () => adminApiClient.get<FormaPagamentoResumo[]>(`${BASE}/formas-pagamento/`),
  });
}

export function useDashboardMovimento() {
  return useQuery({
    queryKey: ["admin", "dashboard", "movimento"],
    queryFn: () => adminApiClient.get<MovimentoHora[]>(`${BASE}/movimento/`),
  });
}

export function useDashboardClientes() {
  return useQuery({
    queryKey: ["admin", "dashboard", "clientes"],
    queryFn: () => adminApiClient.get<ClientesResumo>(`${BASE}/clientes/`),
  });
}

export function useDashboardEstatisticas() {
  return useQuery({
    queryKey: ["admin", "dashboard", "estatisticas"],
    queryFn: () => adminApiClient.get<EstatisticasEmpresa>(`${BASE}/estatisticas/`),
  });
}

export function useDashboardSistema() {
  return useQuery({
    queryKey: ["admin", "dashboard", "sistema"],
    queryFn: () => adminApiClient.get<InfoSistema>(`${BASE}/sistema/`),
    refetchInterval: 30_000,
  });
}

export function useAtualizarDashboard() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
}
