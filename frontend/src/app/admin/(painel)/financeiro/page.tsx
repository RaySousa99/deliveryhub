"use client";

import { useState } from "react";
import { DespesasLista } from "@/components/admin/financeiro/despesas-lista";
import { FinanceiroHeader, type AbaFinanceiro } from "@/components/admin/financeiro/financeiro-header";
import { FluxoDeCaixaPainel } from "@/components/admin/financeiro/fluxo-de-caixa-painel";
import { FormasPagamentoFinanceiroChart } from "@/components/admin/financeiro/formas-pagamento-financeiro-chart";
import { PedidosPeriodoChart } from "@/components/admin/financeiro/pedidos-periodo-chart";
import { PeriodoFiltro } from "@/components/admin/shared/periodo-filtro";
import { ProdutosMaisVendidosFinanceiro } from "@/components/admin/financeiro/produtos-mais-vendidos-financeiro";
import { ReceitaPeriodoChart } from "@/components/admin/financeiro/receita-periodo-chart";
import { RelatorioDiarioTabela } from "@/components/admin/financeiro/relatorio-diario-tabela";
import { ResumoDoDiaPainel } from "@/components/admin/financeiro/resumo-do-dia-painel";
import { ResumoFinanceiroCards } from "@/components/admin/financeiro/resumo-financeiro-cards";
import { VendasCategoriaChart } from "@/components/admin/financeiro/vendas-categoria-chart";
import { VendasPorCategoriaTabela } from "@/components/admin/financeiro/vendas-por-categoria-tabela";
import { useResumoFinanceiro } from "@/lib/queries/admin-financeiro";
import type { PeriodoFinanceiro } from "@/types/admin-financeiro";

export default function AdminFinanceiroPage() {
  const [abaAtiva, setAbaAtiva] = useState<AbaFinanceiro>("dashboard");
  const [periodo, setPeriodo] = useState<PeriodoFinanceiro>("hoje");
  const [dataInicio, setDataInicio] = useState<string | undefined>();
  const [dataFim, setDataFim] = useState<string | undefined>();

  function onChangePeriodo(novoPeriodo: PeriodoFinanceiro, novoInicio?: string, novoFim?: string) {
    setPeriodo(novoPeriodo);
    setDataInicio(novoInicio);
    setDataFim(novoFim);
  }

  const { data: resumo, isLoading: carregandoResumo } = useResumoFinanceiro(periodo, dataInicio, dataFim);

  const precisaPeriodo = abaAtiva === "dashboard" || abaAtiva === "fluxo-de-caixa" || abaAtiva === "relatorio-diario";

  return (
    <div className="flex flex-col gap-5">
      <FinanceiroHeader abaAtiva={abaAtiva} onChangeAba={setAbaAtiva} />

      {precisaPeriodo && (
        <PeriodoFiltro periodo={periodo} dataInicio={dataInicio} dataFim={dataFim} onChange={onChangePeriodo} />
      )}

      {abaAtiva === "dashboard" && (
        <div className="flex flex-col gap-5">
          <ResumoFinanceiroCards resumo={resumo} carregando={carregandoResumo} />

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <ReceitaPeriodoChart periodo={periodo} dataInicio={dataInicio} dataFim={dataFim} />
            <PedidosPeriodoChart periodo={periodo} dataInicio={dataInicio} dataFim={dataFim} />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <VendasCategoriaChart periodo={periodo} dataInicio={dataInicio} dataFim={dataFim} />
            <FormasPagamentoFinanceiroChart periodo={periodo} dataInicio={dataInicio} dataFim={dataFim} />
            <ProdutosMaisVendidosFinanceiro periodo={periodo} dataInicio={dataInicio} dataFim={dataFim} />
          </div>

          <VendasPorCategoriaTabela periodo={periodo} dataInicio={dataInicio} dataFim={dataFim} />
        </div>
      )}

      {abaAtiva === "fluxo-de-caixa" && (
        <FluxoDeCaixaPainel periodo={periodo} dataInicio={dataInicio} dataFim={dataFim} />
      )}

      {abaAtiva === "despesas" && <DespesasLista />}

      {abaAtiva === "relatorio-diario" && (
        <RelatorioDiarioTabela periodo={periodo} dataInicio={dataInicio} dataFim={dataFim} />
      )}

      {abaAtiva === "resumo-do-dia" && <ResumoDoDiaPainel />}
    </div>
  );
}
