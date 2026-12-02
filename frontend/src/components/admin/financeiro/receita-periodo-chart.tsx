"use client";

import { LineChart as LineChartIcon } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { CHART_AXIS_STYLE, CHART_TOOLTIP_STYLE } from "@/components/admin/dashboard/chart-theme";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { useReceitaPorPeriodo } from "@/lib/queries/admin-financeiro";
import { formatCurrency } from "@/lib/utils";
import type { PeriodoFinanceiro } from "@/types/admin-financeiro";

const SERIES = [
  { key: "receita_bruta", nome: "Receita Bruta", cor: "#6366f1" },
  { key: "descontos", nome: "Descontos", cor: "#f43f5e" },
  { key: "frete", nome: "Frete", cor: "#f59e0b" },
  { key: "receita_liquida", nome: "Receita Líquida", cor: "#10b981" },
];

function formatarBucket(bucket: string) {
  const data = new Date(bucket);
  if (bucket.length <= 10) return data.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  return data.toLocaleTimeString("pt-BR", { hour: "2-digit" });
}

interface ReceitaPeriodoChartProps {
  periodo: PeriodoFinanceiro;
  dataInicio?: string;
  dataFim?: string;
}

export function ReceitaPeriodoChart({ periodo, dataInicio, dataFim }: ReceitaPeriodoChartProps) {
  const { data: pontos, isLoading } = useReceitaPorPeriodo(periodo, dataInicio, dataFim);
  const dados = (pontos ?? []).map((p) => ({ ...p, label: formatarBucket(p.bucket) }));

  return (
    <DashboardCard interativo={false} className="col-span-1 lg:col-span-2">
      <DashboardCardHeader titulo="Receita por Período" />

      {isLoading ? (
        <AdminSkeleton className="h-72 w-full rounded-xl" />
      ) : dados.length === 0 ? (
        <div className="flex h-72 flex-col items-center justify-center gap-2 text-center">
          <LineChartIcon className="h-8 w-8 text-admin-muted-foreground" />
          <p className="text-sm text-admin-muted-foreground">Sem faturamento no período selecionado.</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={290}>
          <LineChart data={dados} margin={{ left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--admin-border)" vertical={false} />
            <XAxis dataKey="label" tick={CHART_AXIS_STYLE} axisLine={{ stroke: "var(--admin-border)" }} tickLine={false} />
            <YAxis tick={CHART_AXIS_STYLE} axisLine={false} tickLine={false} width={70} />
            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(value) => formatCurrency(Number(value))} />
            {SERIES.map((serie) => (
              <Line
                key={serie.key}
                type="monotone"
                dataKey={serie.key}
                name={serie.nome}
                stroke={serie.cor}
                strokeWidth={2}
                dot={false}
                animationDuration={700}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      )}

      <div className="mt-3 flex flex-wrap gap-4">
        {SERIES.map((serie) => (
          <span key={serie.key} className="flex items-center gap-1.5 text-xs text-admin-muted-foreground">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: serie.cor }} />
            {serie.nome}
          </span>
        ))}
      </div>
    </DashboardCard>
  );
}
