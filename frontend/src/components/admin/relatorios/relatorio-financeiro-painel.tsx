"use client";

import { DollarSign, Percent, TrendingUp, Truck, Wallet } from "lucide-react";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { SummaryCard } from "@/components/admin/dashboard/summary-card";
import { BotaoExportar } from "@/components/admin/shared/botao-exportar";
import { BotaoImprimir } from "@/components/admin/shared/botao-imprimir";
import { useFluxoDeCaixa, useResumoFinanceiro } from "@/lib/queries/admin-financeiro";
import { cn, formatCurrency } from "@/lib/utils";
import type { Periodo } from "@/types/admin-shared";

function metrica(valor: number | undefined) {
  return { valor: valor ?? null, valor_ontem: null, variacao_percentual: null };
}

interface RelatorioFinanceiroPainelProps {
  periodo: Periodo;
  dataInicio?: string;
  dataFim?: string;
}

/** Integração literal com o módulo Financeiro — usa os hooks/endpoints já existentes
 * de apps/financeiro em vez de recalcular os mesmos números num endpoint novo. */
export function RelatorioFinanceiroPainel({ periodo, dataInicio, dataFim }: RelatorioFinanceiroPainelProps) {
  const { data: resumo, isLoading } = useResumoFinanceiro(periodo, dataInicio, dataFim);
  const { data: fluxo, isLoading: carregandoFluxo } = useFluxoDeCaixa(periodo, dataInicio, dataFim);

  const linhasExport: (string | number)[][] = resumo
    ? [
        ["Receita Bruta", formatCurrency(resumo.receita_bruta)],
        ["Receita Líquida", formatCurrency(resumo.receita_liquida)],
        ["Descontos", formatCurrency(resumo.total_descontos)],
        ["Fretes", formatCurrency(resumo.total_fretes)],
        ["Lucro Estimado", formatCurrency(resumo.lucro_estimado)],
      ]
    : [];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-end gap-2">
        <BotaoExportar titulo="Relatorio Financeiro" colunas={["Métrica", "Valor"]} linhas={linhasExport} />
        <BotaoImprimir />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <SummaryCard
          titulo="Receita Bruta"
          icon={DollarSign}
          metrica={metrica(resumo?.receita_bruta)}
          carregando={isLoading}
          formatarValor={formatCurrency}
        />
        <SummaryCard
          titulo="Receita Líquida"
          icon={TrendingUp}
          metrica={metrica(resumo?.receita_liquida)}
          carregando={isLoading}
          formatarValor={formatCurrency}
        />
        <SummaryCard
          titulo="Descontos"
          icon={Percent}
          metrica={metrica(resumo?.total_descontos)}
          carregando={isLoading}
          formatarValor={formatCurrency}
        />
        <SummaryCard
          titulo="Fretes"
          icon={Truck}
          metrica={metrica(resumo?.total_fretes)}
          carregando={isLoading}
          formatarValor={formatCurrency}
        />
        <SummaryCard
          titulo="Lucro Estimado"
          icon={Wallet}
          metrica={metrica(resumo?.lucro_estimado)}
          carregando={isLoading}
          formatarValor={formatCurrency}
        />
      </div>

      <DashboardCard interativo={false}>
        <DashboardCardHeader titulo="Fluxo de Caixa do Período" />
        {carregandoFluxo ? (
          <p className="text-sm text-admin-muted-foreground">Carregando...</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1">
              <span className="text-sm text-admin-muted-foreground">Entradas</span>
              <span className="text-lg font-bold text-green-600 dark:text-green-400">{formatCurrency(fluxo?.entradas.total ?? 0)}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-sm text-admin-muted-foreground">Saídas</span>
              <span className="text-lg font-bold text-red-500">{formatCurrency(fluxo?.saidas.total ?? 0)}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-sm text-admin-muted-foreground">Saldo</span>
              <span className={cn("text-lg font-bold", (fluxo?.saldo ?? 0) < 0 ? "text-red-500" : "text-admin-foreground")}>
                {formatCurrency(fluxo?.saldo ?? 0)}
              </span>
            </div>
          </div>
        )}
        <p className="mt-4 text-xs text-admin-muted-foreground">
          Dados sincronizados com o módulo Financeiro. Para despesas, sangria/suprimento e fechamento de caixa, acesse{" "}
          <span className="font-semibold">Financeiro → Fluxo de Caixa</span>.
        </p>
      </DashboardCard>
    </div>
  );
}
