import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApiClient } from "@/lib/admin-api-client";
import type { Paginated } from "@/types/api";
import type {
  Despesa,
  DespesasFiltrosAdmin,
  DespesaWritePayload,
  FechamentoCaixa,
  FechamentoPreview,
  FluxoDeCaixa,
  FormaPagamentoFinanceiro,
  LinhaRelatorioDiario,
  MovimentoCaixa,
  PeriodoFinanceiro,
  PontoPedidos,
  PontoReceita,
  ProdutoMaisVendidoFinanceiro,
  ResumoDoDia,
  ResumoFinanceiro,
  TipoMovimentoCaixa,
  VendaCategoria,
} from "@/types/admin-financeiro";

const BASE = "/admin/financeiro";

function queryPeriodo(periodo: PeriodoFinanceiro, dataInicio?: string, dataFim?: string) {
  const params = new URLSearchParams({ periodo });
  if (dataInicio) params.set("data_inicio", dataInicio);
  if (dataFim) params.set("data_fim", dataFim);
  return `?${params.toString()}`;
}

export function useResumoFinanceiro(periodo: PeriodoFinanceiro, dataInicio?: string, dataFim?: string) {
  return useQuery({
    queryKey: ["admin", "financeiro", "resumo", periodo, dataInicio, dataFim],
    queryFn: () => adminApiClient.get<ResumoFinanceiro>(`${BASE}/resumo/${queryPeriodo(periodo, dataInicio, dataFim)}`),
  });
}

export function useReceitaPorPeriodo(periodo: PeriodoFinanceiro, dataInicio?: string, dataFim?: string) {
  return useQuery({
    queryKey: ["admin", "financeiro", "receita-por-periodo", periodo, dataInicio, dataFim],
    queryFn: () =>
      adminApiClient.get<PontoReceita[]>(`${BASE}/receita-por-periodo/${queryPeriodo(periodo, dataInicio, dataFim)}`),
  });
}

export function usePedidosPorPeriodo(periodo: PeriodoFinanceiro, dataInicio?: string, dataFim?: string) {
  return useQuery({
    queryKey: ["admin", "financeiro", "pedidos-por-periodo", periodo, dataInicio, dataFim],
    queryFn: () =>
      adminApiClient.get<PontoPedidos[]>(`${BASE}/pedidos-por-periodo/${queryPeriodo(periodo, dataInicio, dataFim)}`),
  });
}

export function useVendasPorCategoria(periodo: PeriodoFinanceiro, dataInicio?: string, dataFim?: string) {
  return useQuery({
    queryKey: ["admin", "financeiro", "vendas-por-categoria", periodo, dataInicio, dataFim],
    queryFn: () =>
      adminApiClient.get<VendaCategoria[]>(`${BASE}/vendas-por-categoria/${queryPeriodo(periodo, dataInicio, dataFim)}`),
  });
}

export function useProdutosMaisVendidosFinanceiro(periodo: PeriodoFinanceiro, dataInicio?: string, dataFim?: string) {
  return useQuery({
    queryKey: ["admin", "financeiro", "produtos-mais-vendidos", periodo, dataInicio, dataFim],
    queryFn: () =>
      adminApiClient.get<ProdutoMaisVendidoFinanceiro[]>(
        `${BASE}/produtos-mais-vendidos/${queryPeriodo(periodo, dataInicio, dataFim)}`
      ),
  });
}

export function useFormasPagamentoFinanceiro(periodo: PeriodoFinanceiro, dataInicio?: string, dataFim?: string) {
  return useQuery({
    queryKey: ["admin", "financeiro", "formas-pagamento", periodo, dataInicio, dataFim],
    queryFn: () =>
      adminApiClient.get<FormaPagamentoFinanceiro[]>(`${BASE}/formas-pagamento/${queryPeriodo(periodo, dataInicio, dataFim)}`),
  });
}

export function useRelatorioDiario(periodo: PeriodoFinanceiro, dataInicio?: string, dataFim?: string) {
  return useQuery({
    queryKey: ["admin", "financeiro", "relatorio-diario", periodo, dataInicio, dataFim],
    queryFn: () =>
      adminApiClient.get<LinhaRelatorioDiario[]>(`${BASE}/relatorio-diario/${queryPeriodo(periodo, dataInicio, dataFim)}`),
  });
}

export function useFluxoDeCaixa(periodo: PeriodoFinanceiro, dataInicio?: string, dataFim?: string) {
  return useQuery({
    queryKey: ["admin", "financeiro", "fluxo-de-caixa", periodo, dataInicio, dataFim],
    queryFn: () => adminApiClient.get<FluxoDeCaixa>(`${BASE}/fluxo-de-caixa/${queryPeriodo(periodo, dataInicio, dataFim)}`),
  });
}

export function useResumoDoDia(data?: string) {
  return useQuery({
    queryKey: ["admin", "financeiro", "resumo-do-dia", data],
    queryFn: () => adminApiClient.get<ResumoDoDia>(`${BASE}/resumo-do-dia/${data ? `?data=${data}` : ""}`),
  });
}

function montarQueryDespesas(filtros: DespesasFiltrosAdmin) {
  const params = new URLSearchParams();
  if (filtros.categoria) params.set("categoria", filtros.categoria);
  if (filtros.forma_pagamento) params.set("forma_pagamento", filtros.forma_pagamento);
  if (filtros.data_inicio) params.set("data_inicio", filtros.data_inicio);
  if (filtros.data_fim) params.set("data_fim", filtros.data_fim);
  if (filtros.busca) params.set("search", filtros.busca);
  if (filtros.page) params.set("page", String(filtros.page));
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function useDespesas(filtros: DespesasFiltrosAdmin) {
  return useQuery({
    queryKey: ["admin", "financeiro", "despesas", filtros],
    queryFn: () => adminApiClient.get<Paginated<Despesa>>(`${BASE}/despesas/${montarQueryDespesas(filtros)}`),
  });
}

function useInvalidarFinanceiro() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["admin", "financeiro"] });
}

function despesaParaFormData(payload: Partial<DespesaWritePayload>) {
  const form = new FormData();
  if (payload.nome !== undefined) form.append("nome", payload.nome);
  if (payload.categoria !== undefined) form.append("categoria", payload.categoria);
  if (payload.descricao !== undefined) form.append("descricao", payload.descricao);
  if (payload.valor !== undefined) form.append("valor", payload.valor);
  if (payload.data !== undefined) form.append("data", payload.data);
  if (payload.forma_pagamento !== undefined) form.append("forma_pagamento", String(payload.forma_pagamento));
  if (payload.anexo) form.append("anexo", payload.anexo);
  return form;
}

export function useCriarDespesa() {
  const invalidar = useInvalidarFinanceiro();
  return useMutation({
    mutationFn: (payload: DespesaWritePayload) => adminApiClient.post<Despesa>(`${BASE}/despesas/`, despesaParaFormData(payload)),
    onSuccess: invalidar,
  });
}

export function useAtualizarDespesa() {
  const invalidar = useInvalidarFinanceiro();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<DespesaWritePayload> }) =>
      adminApiClient.patch<Despesa>(`${BASE}/despesas/${id}/`, despesaParaFormData(payload)),
    onSuccess: invalidar,
  });
}

export function useExcluirDespesa() {
  const invalidar = useInvalidarFinanceiro();
  return useMutation({
    mutationFn: (id: number) => adminApiClient.delete(`${BASE}/despesas/${id}/`),
    onSuccess: invalidar,
  });
}

export function useMovimentosCaixa(filtros: { tipo?: TipoMovimentoCaixa; data_inicio?: string; data_fim?: string } = {}) {
  const params = new URLSearchParams();
  if (filtros.tipo) params.set("tipo", filtros.tipo);
  if (filtros.data_inicio) params.set("data_inicio", filtros.data_inicio);
  if (filtros.data_fim) params.set("data_fim", filtros.data_fim);
  const query = params.toString();

  return useQuery({
    queryKey: ["admin", "financeiro", "movimentos-caixa", filtros],
    queryFn: () => adminApiClient.get<Paginated<MovimentoCaixa>>(`${BASE}/movimentos-caixa/${query ? `?${query}` : ""}`),
  });
}

export function useRegistrarMovimentoCaixa() {
  const invalidar = useInvalidarFinanceiro();
  return useMutation({
    mutationFn: (payload: { tipo: TipoMovimentoCaixa; valor: string; motivo: string }) =>
      adminApiClient.post<MovimentoCaixa>(`${BASE}/movimentos-caixa/`, payload),
    onSuccess: invalidar,
  });
}

export function useFechamentosCaixa() {
  return useQuery({
    queryKey: ["admin", "financeiro", "fechamentos-caixa"],
    queryFn: () => adminApiClient.get<Paginated<FechamentoCaixa>>(`${BASE}/fechamentos-caixa/`),
  });
}

export function useFechamentoPreview(data: string | null) {
  return useQuery({
    queryKey: ["admin", "financeiro", "fechamento-preview", data],
    queryFn: () => adminApiClient.get<FechamentoPreview>(`${BASE}/fechamentos-caixa/preview/?data=${data}`),
    enabled: !!data,
  });
}

export function useFecharCaixa() {
  const invalidar = useInvalidarFinanceiro();
  return useMutation({
    mutationFn: (payload: { data: string; saldo_inicial: string; saldo_final_informado: string }) =>
      adminApiClient.post<FechamentoCaixa>(`${BASE}/fechamentos-caixa/`, payload),
    onSuccess: invalidar,
  });
}
