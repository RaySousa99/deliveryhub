"use client";

import { useState } from "react";
import { ComparativosPainel } from "@/components/admin/relatorios/comparativos-painel";
import { InsightsPainel } from "@/components/admin/relatorios/insights-painel";
import { RankingsPainel } from "@/components/admin/relatorios/rankings-painel";
import { RelatorioCategoriasPainel } from "@/components/admin/relatorios/relatorio-categorias-painel";
import { RelatorioClientesPainel } from "@/components/admin/relatorios/relatorio-clientes-painel";
import { RelatorioEntregasPainel } from "@/components/admin/relatorios/relatorio-entregas-painel";
import { RelatorioFinanceiroPainel } from "@/components/admin/relatorios/relatorio-financeiro-painel";
import { RelatorioFuncionariosPainel } from "@/components/admin/relatorios/relatorio-funcionarios-painel";
import { RelatorioPedidosPainel } from "@/components/admin/relatorios/relatorio-pedidos-painel";
import { RelatorioProdutosPainel } from "@/components/admin/relatorios/relatorio-produtos-painel";
import { RelatoriosCardsAcesso } from "@/components/admin/relatorios/relatorios-cards-acesso";
import { RelatoriosHeader, type AbaRelatorio } from "@/components/admin/relatorios/relatorios-header";
import { PeriodoFiltro } from "@/components/admin/shared/periodo-filtro";
import type { Periodo } from "@/types/admin-shared";

export default function AdminRelatoriosPage() {
  const [abaAtiva, setAbaAtiva] = useState<AbaRelatorio>("visao-geral");
  const [periodo, setPeriodo] = useState<Periodo>("30d");
  const [dataInicio, setDataInicio] = useState<string | undefined>();
  const [dataFim, setDataFim] = useState<string | undefined>();

  function onChangePeriodo(novoPeriodo: Periodo, novoInicio?: string, novoFim?: string) {
    setPeriodo(novoPeriodo);
    setDataInicio(novoInicio);
    setDataFim(novoFim);
  }

  const precisaPeriodo = abaAtiva !== "visao-geral" && abaAtiva !== "comparativos";

  return (
    <div className="flex flex-col gap-5">
      <RelatoriosHeader abaAtiva={abaAtiva} onChangeAba={setAbaAtiva} />

      {precisaPeriodo && (
        <PeriodoFiltro periodo={periodo} dataInicio={dataInicio} dataFim={dataFim} onChange={onChangePeriodo} />
      )}

      {abaAtiva === "visao-geral" && <RelatoriosCardsAcesso onSelecionar={setAbaAtiva} />}

      {abaAtiva === "pedidos" && <RelatorioPedidosPainel periodo={periodo} dataInicio={dataInicio} dataFim={dataFim} />}

      {abaAtiva === "produtos" && <RelatorioProdutosPainel periodo={periodo} dataInicio={dataInicio} dataFim={dataFim} />}

      {abaAtiva === "categorias" && <RelatorioCategoriasPainel periodo={periodo} dataInicio={dataInicio} dataFim={dataFim} />}

      {abaAtiva === "clientes" && <RelatorioClientesPainel periodo={periodo} dataInicio={dataInicio} dataFim={dataFim} />}

      {abaAtiva === "entregas" && <RelatorioEntregasPainel periodo={periodo} dataInicio={dataInicio} dataFim={dataFim} />}

      {abaAtiva === "financeiro" && <RelatorioFinanceiroPainel periodo={periodo} dataInicio={dataInicio} dataFim={dataFim} />}

      {abaAtiva === "funcionarios" && <RelatorioFuncionariosPainel periodo={periodo} dataInicio={dataInicio} dataFim={dataFim} />}

      {abaAtiva === "comparativos" && <ComparativosPainel />}

      {abaAtiva === "rankings" && <RankingsPainel periodo={periodo} dataInicio={dataInicio} dataFim={dataFim} />}

      {abaAtiva === "insights" && <InsightsPainel periodo={periodo} dataInicio={dataInicio} dataFim={dataFim} />}
    </div>
  );
}
