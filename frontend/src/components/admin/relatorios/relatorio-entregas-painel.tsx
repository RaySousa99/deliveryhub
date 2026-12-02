"use client";

import { Bike, Home, MapPin, Store, Timer, Truck } from "lucide-react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { SummaryCard } from "@/components/admin/dashboard/summary-card";
import { BotaoExportar } from "@/components/admin/shared/botao-exportar";
import { BotaoImprimir } from "@/components/admin/shared/botao-imprimir";
import { useRelatorioEntregas } from "@/lib/queries/admin-relatorios";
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

interface RelatorioEntregasPainelProps {
  periodo: Periodo;
  dataInicio?: string;
  dataFim?: string;
}

export function RelatorioEntregasPainel({ periodo, dataInicio, dataFim }: RelatorioEntregasPainelProps) {
  const { data: relatorio, isLoading } = useRelatorioEntregas(periodo, dataInicio, dataFim);

  const linhasExport: (string | number)[][] = (relatorio?.bairros_ranking ?? []).map((b) => [b.bairro, b.quantidade]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-end gap-2">
        <BotaoExportar titulo="Relatorio de Entregas - Bairros" colunas={["Bairro", "Quantidade de Pedidos"]} linhas={linhasExport} />
        <BotaoImprimir />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <SummaryCard titulo="Entregas" icon={Bike} metrica={metrica(relatorio?.quantidade_entregas)} carregando={isLoading} />
        <SummaryCard titulo="Retiradas" icon={Store} metrica={metrica(relatorio?.quantidade_retiradas)} carregando={isLoading} />
        <SummaryCard titulo="Consumo Local" icon={Home} metrica={metrica(relatorio?.quantidade_local)} carregando={isLoading} />
        <SummaryCard
          titulo="Valor em Fretes"
          icon={Truck}
          metrica={metrica(relatorio?.valor_fretes)}
          carregando={isLoading}
          formatarValor={formatCurrency}
        />
        <DashboardCard interativo={false} className="flex flex-col gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-admin-primary/10 text-admin-primary">
            <Timer className="h-[18px] w-[18px]" />
          </div>
          <p className="text-sm font-medium text-admin-muted-foreground">Tempo Médio de Entrega</p>
          <span className="text-2xl font-bold text-admin-foreground">
            {isLoading ? "—" : formatarMinutos(relatorio?.tempo_medio_entrega_minutos)}
          </span>
        </DashboardCard>
      </div>

      <DashboardCard interativo={false}>
        <DashboardCardHeader titulo="Bairros com Mais Pedidos" />
        {isLoading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <AdminSkeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : !relatorio || relatorio.bairros_ranking.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <MapPin className="h-8 w-8 text-admin-muted-foreground" />
            <p className="text-sm text-admin-muted-foreground">Nenhuma entrega no período selecionado.</p>
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-admin-border">
            {relatorio.bairros_ranking.map((bairro, i) => (
              <div key={bairro.bairro} className="flex items-center justify-between gap-3 py-2.5">
                <div className="flex items-center gap-3">
                  <span className="w-4 shrink-0 text-sm font-bold text-admin-muted-foreground">{i + 1}</span>
                  <span className="text-sm font-medium text-admin-foreground">{bairro.bairro}</span>
                </div>
                <span className="text-sm font-bold text-admin-foreground">{bairro.quantidade} pedidos</span>
              </div>
            ))}
          </div>
        )}
      </DashboardCard>
    </div>
  );
}
