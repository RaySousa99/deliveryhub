import { useQuery } from "@tanstack/react-query";
import { adminApiClient } from "@/lib/admin-api-client";
import type {
  Comparativo,
  InsightsPayload,
  RankingsPayload,
  RelatorioClientes,
  RelatorioEntregas,
  RelatorioFuncionarios,
  RelatorioPedidos,
  RelatorioProdutos,
  TipoComparativo,
} from "@/types/admin-relatorios";
import type { Periodo } from "@/types/admin-shared";

const BASE = "/admin/relatorios";

function queryPeriodo(periodo: Periodo, dataInicio?: string, dataFim?: string, extra?: Record<string, string>) {
  const params = new URLSearchParams({ periodo, ...extra });
  if (dataInicio) params.set("data_inicio", dataInicio);
  if (dataFim) params.set("data_fim", dataFim);
  return `?${params.toString()}`;
}

export function useRelatorioPedidos(periodo: Periodo, dataInicio?: string, dataFim?: string) {
  return useQuery({
    queryKey: ["admin", "relatorios", "pedidos", periodo, dataInicio, dataFim],
    queryFn: () => adminApiClient.get<RelatorioPedidos>(`${BASE}/pedidos/${queryPeriodo(periodo, dataInicio, dataFim)}`),
  });
}

export function useRelatorioProdutos(periodo: Periodo, dataInicio?: string, dataFim?: string, limite = 20) {
  return useQuery({
    queryKey: ["admin", "relatorios", "produtos", periodo, dataInicio, dataFim, limite],
    queryFn: () =>
      adminApiClient.get<RelatorioProdutos>(
        `${BASE}/produtos/${queryPeriodo(periodo, dataInicio, dataFim, { limite: String(limite) })}`
      ),
  });
}

export function useRelatorioClientes(periodo: Periodo, dataInicio?: string, dataFim?: string) {
  return useQuery({
    queryKey: ["admin", "relatorios", "clientes", periodo, dataInicio, dataFim],
    queryFn: () => adminApiClient.get<RelatorioClientes>(`${BASE}/clientes/${queryPeriodo(periodo, dataInicio, dataFim)}`),
  });
}

export function useRelatorioEntregas(periodo: Periodo, dataInicio?: string, dataFim?: string) {
  return useQuery({
    queryKey: ["admin", "relatorios", "entregas", periodo, dataInicio, dataFim],
    queryFn: () => adminApiClient.get<RelatorioEntregas>(`${BASE}/entregas/${queryPeriodo(periodo, dataInicio, dataFim)}`),
  });
}

export function useRelatorioFuncionarios(periodo: Periodo, dataInicio?: string, dataFim?: string) {
  return useQuery({
    queryKey: ["admin", "relatorios", "funcionarios", periodo, dataInicio, dataFim],
    queryFn: () =>
      adminApiClient.get<RelatorioFuncionarios>(`${BASE}/funcionarios/${queryPeriodo(periodo, dataInicio, dataFim)}`),
  });
}

export function useComparativo(tipo: TipoComparativo) {
  return useQuery({
    queryKey: ["admin", "relatorios", "comparativo", tipo],
    queryFn: () => adminApiClient.get<Comparativo>(`${BASE}/comparativo/?tipo=${tipo}`),
  });
}

export function useRankings(periodo: Periodo, dataInicio?: string, dataFim?: string, limite = 10) {
  return useQuery({
    queryKey: ["admin", "relatorios", "rankings", periodo, dataInicio, dataFim, limite],
    queryFn: () =>
      adminApiClient.get<RankingsPayload>(
        `${BASE}/rankings/${queryPeriodo(periodo, dataInicio, dataFim, { limite: String(limite) })}`
      ),
  });
}

export function useInsights(periodo: Periodo, dataInicio?: string, dataFim?: string) {
  return useQuery({
    queryKey: ["admin", "relatorios", "insights", periodo, dataInicio, dataFim],
    queryFn: () => adminApiClient.get<InsightsPayload>(`${BASE}/insights/${queryPeriodo(periodo, dataInicio, dataFim)}`),
  });
}
