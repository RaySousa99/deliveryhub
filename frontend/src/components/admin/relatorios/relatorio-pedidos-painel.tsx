"use client";

import { Bike, CheckCircle2, Clock, Home, ShoppingBag, Store, Timer, XCircle } from "lucide-react";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { SummaryCard } from "@/components/admin/dashboard/summary-card";
import { PedidosPeriodoChart } from "@/components/admin/financeiro/pedidos-periodo-chart";
import { ReceitaPeriodoChart } from "@/components/admin/financeiro/receita-periodo-chart";
import { BotaoExportar } from "@/components/admin/shared/botao-exportar";
import { BotaoImprimir } from "@/components/admin/shared/botao-imprimir";
import { useRelatorioPedidos } from "@/lib/queries/admin-relatorios";
import { formatCurrency } from "@/lib/utils";
import type { Periodo } from "@/types/admin-shared";

function metrica(valor: number | undefined) {
  return { valor: valor ?? null, valor_ontem: null, variacao_percentual: null };
}

function formatarMinutos(valor: number | null | undefined) {
  if (valor == null) return "—";
  if (valor < 60) return `${valor.toLocaleString("pt-BR")} min`;
  return `${(valor / 60).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} h`;
}

interface RelatorioPedidosPainelProps {
  periodo: Periodo;
  dataInicio?: string;
  dataFim?: string;
}

export function RelatorioPedidosPainel({ periodo, dataInicio, dataFim }: RelatorioPedidosPainelProps) {
  const { data: relatorio, isLoading } = useRelatorioPedidos(periodo, dataInicio, dataFim);

  const linhasExport: (string | number)[][] = relatorio
    ? [
        ["Total de pedidos", relatorio.total_pedidos],
        ["Finalizados", relatorio.finalizados],
        ["Cancelados", relatorio.cancelados],
        ["Em preparo", relatorio.em_preparo],
        ["Delivery", relatorio.por_tipo.delivery],
        ["Retirada", relatorio.por_tipo.retirada],
        ["Consumo local", relatorio.por_tipo.local],
        ["Tempo médio de preparo (min)", relatorio.tempo_medio_preparo_minutos ?? "—"],
        ["Tempo médio até a entrega (min)", relatorio.tempo_medio_entrega_minutos ?? "—"],
        ["Ticket médio", formatCurrency(relatorio.ticket_medio)],
      ]
    : [];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-end gap-2">
        <BotaoExportar titulo="Relatorio de Pedidos" colunas={["Métrica", "Valor"]} linhas={linhasExport} />
        <BotaoImprimir />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <SummaryCard titulo="Total de Pedidos" icon={ShoppingBag} metrica={metrica(relatorio?.total_pedidos)} carregando={isLoading} />
        <SummaryCard titulo="Finalizados" icon={CheckCircle2} metrica={metrica(relatorio?.finalizados)} carregando={isLoading} />
        <SummaryCard titulo="Cancelados" icon={XCircle} metrica={metrica(relatorio?.cancelados)} carregando={isLoading} />
        <SummaryCard titulo="Em Preparo" icon={Clock} metrica={metrica(relatorio?.em_preparo)} carregando={isLoading} />
        <SummaryCard titulo="Delivery" icon={Bike} metrica={metrica(relatorio?.por_tipo.delivery)} carregando={isLoading} />
        <SummaryCard titulo="Retirada" icon={Store} metrica={metrica(relatorio?.por_tipo.retirada)} carregando={isLoading} />
        <SummaryCard titulo="Consumo Local" icon={Home} metrica={metrica(relatorio?.por_tipo.local)} carregando={isLoading} />
        <SummaryCard
          titulo="Ticket Médio"
          icon={Timer}
          metrica={metrica(relatorio?.ticket_medio)}
          carregando={isLoading}
          formatarValor={formatCurrency}
        />
      </div>

      <DashboardCard interativo={false}>
        <DashboardCardHeader titulo="Tempos Médios" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <span className="text-sm text-admin-muted-foreground">Tempo médio de preparo</span>
            <span className="text-xl font-bold text-admin-foreground">
              {isLoading ? "—" : formatarMinutos(relatorio?.tempo_medio_preparo_minutos)}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-sm text-admin-muted-foreground">Tempo médio até a entrega</span>
            <span className="text-xl font-bold text-admin-foreground">
              {isLoading ? "—" : formatarMinutos(relatorio?.tempo_medio_entrega_minutos)}
            </span>
          </div>
        </div>
      </DashboardCard>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <ReceitaPeriodoChart periodo={periodo} dataInicio={dataInicio} dataFim={dataFim} />
        <PedidosPeriodoChart periodo={periodo} dataInicio={dataInicio} dataFim={dataFim} />
      </div>
    </div>
  );
}
