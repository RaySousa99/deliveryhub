"use client";

import { LineChart as LineChartIcon } from "lucide-react";
import { useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { useDashboardFaturamento } from "@/lib/queries/admin-dashboard";
import { cn, formatCurrency } from "@/lib/utils";
import type { PeriodoFaturamento } from "@/types/admin-dashboard";
import { CHART_AXIS_STYLE, CHART_TOOLTIP_STYLE } from "./chart-theme";
import { DashboardCard, DashboardCardHeader } from "./dashboard-card";

const ABAS: { valor: PeriodoFaturamento; label: string }[] = [
  { valor: "hoje", label: "Hoje" },
  { valor: "7d", label: "7 dias" },
  { valor: "30d", label: "30 dias" },
  { valor: "12m", label: "12 meses" },
];

const SERIES = [
  { key: "receita_bruta", nome: "Receita Bruta", cor: "#6366f1" },
  { key: "descontos", nome: "Descontos", cor: "#f43f5e" },
  { key: "frete", nome: "Frete", cor: "#f59e0b" },
  { key: "receita_liquida", nome: "Receita Líquida", cor: "#10b981" },
];

function formatarBucket(bucket: string, periodo: PeriodoFaturamento) {
  const data = new Date(bucket);
  if (periodo === "hoje") return data.toLocaleTimeString("pt-BR", { hour: "2-digit" });
  if (periodo === "12m") return data.toLocaleDateString("pt-BR", { month: "short" });
  return data.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

export function RevenueChart() {
  const [periodo, setPeriodo] = useState<PeriodoFaturamento>("hoje");
  const { data: pontos, isLoading } = useDashboardFaturamento(periodo);

  const dados = (pontos ?? []).map((p) => ({ ...p, label: formatarBucket(p.bucket, periodo) }));

  return (
    <DashboardCard interativo={false} className="col-span-1 lg:col-span-2">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-bold text-admin-foreground">Faturamento</h3>
        <div className="flex gap-1 rounded-lg bg-admin-muted p-1">
          {ABAS.map((aba) => (
            <button
              key={aba.valor}
              onClick={() => setPeriodo(aba.valor)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                periodo === aba.valor
                  ? "bg-admin-surface text-admin-foreground shadow-sm"
                  : "text-admin-muted-foreground hover:text-admin-foreground"
              )}
            >
              {aba.label}
            </button>
          ))}
        </div>
      </div>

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
