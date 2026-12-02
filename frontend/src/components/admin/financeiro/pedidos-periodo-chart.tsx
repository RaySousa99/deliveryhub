"use client";

import { BarChart3 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { CHART_AXIS_STYLE, CHART_TOOLTIP_STYLE } from "@/components/admin/dashboard/chart-theme";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { usePedidosPorPeriodo } from "@/lib/queries/admin-financeiro";
import type { PeriodoFinanceiro } from "@/types/admin-financeiro";

function formatarBucket(bucket: string) {
  const data = new Date(bucket);
  if (bucket.length <= 10) return data.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  return data.toLocaleTimeString("pt-BR", { hour: "2-digit" });
}

interface PedidosPeriodoChartProps {
  periodo: PeriodoFinanceiro;
  dataInicio?: string;
  dataFim?: string;
}

export function PedidosPeriodoChart({ periodo, dataInicio, dataFim }: PedidosPeriodoChartProps) {
  const { data: pontos, isLoading } = usePedidosPorPeriodo(periodo, dataInicio, dataFim);
  const dados = (pontos ?? []).map((p) => ({ ...p, label: formatarBucket(p.bucket) }));

  return (
    <DashboardCard interativo={false}>
      <DashboardCardHeader titulo="Pedidos por Período" />

      {isLoading ? (
        <AdminSkeleton className="h-64 w-full rounded-xl" />
      ) : dados.length === 0 ? (
        <div className="flex h-64 flex-col items-center justify-center gap-2 text-center">
          <BarChart3 className="h-8 w-8 text-admin-muted-foreground" />
          <p className="text-sm text-admin-muted-foreground">Sem pedidos no período selecionado.</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={dados} margin={{ left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--admin-border)" vertical={false} />
            <XAxis dataKey="label" tick={CHART_AXIS_STYLE} axisLine={{ stroke: "var(--admin-border)" }} tickLine={false} />
            <YAxis tick={CHART_AXIS_STYLE} axisLine={false} tickLine={false} width={40} allowDecimals={false} />
            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(value) => [`${value}`, "Pedidos"]} />
            <Bar dataKey="quantidade" fill="#6366f1" radius={[6, 6, 0, 0]} animationDuration={700} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </DashboardCard>
  );
}
