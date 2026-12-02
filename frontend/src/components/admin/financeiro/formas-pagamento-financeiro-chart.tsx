"use client";

import { Wallet } from "lucide-react";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { CHART_AXIS_STYLE, CHART_PALETTE, CHART_TOOLTIP_STYLE } from "@/components/admin/dashboard/chart-theme";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { useFormasPagamentoFinanceiro } from "@/lib/queries/admin-financeiro";
import type { PeriodoFinanceiro } from "@/types/admin-financeiro";

interface FormasPagamentoFinanceiroChartProps {
  periodo: PeriodoFinanceiro;
  dataInicio?: string;
  dataFim?: string;
}

export function FormasPagamentoFinanceiroChart({ periodo, dataInicio, dataFim }: FormasPagamentoFinanceiroChartProps) {
  const { data: formas, isLoading } = useFormasPagamentoFinanceiro(periodo, dataInicio, dataFim);

  const dados = (formas ?? []).map((f) => ({
    nome: f.forma_pagamento__nome_exibicao,
    percentual: f.percentual,
    quantidade: f.quantidade,
  }));

  return (
    <DashboardCard interativo={false}>
      <DashboardCardHeader titulo="Formas de Pagamento" />

      {isLoading ? (
        <AdminSkeleton className="h-64 w-full rounded-xl" />
      ) : dados.length === 0 ? (
        <div className="flex h-64 flex-col items-center justify-center gap-2 text-center">
          <Wallet className="h-8 w-8 text-admin-muted-foreground" />
          <p className="text-sm text-admin-muted-foreground">Sem pagamentos no período selecionado.</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={Math.max(dados.length * 44, 160)}>
          <BarChart data={dados} layout="vertical" margin={{ left: 8, right: 24 }}>
            <XAxis type="number" hide domain={[0, 100]} />
            <YAxis type="category" dataKey="nome" tick={CHART_AXIS_STYLE} axisLine={false} tickLine={false} width={110} />
            <Tooltip
              contentStyle={CHART_TOOLTIP_STYLE}
              formatter={(value, _n, item) => [`${value}% (${item.payload.quantidade} pedidos)`, "Uso"]}
            />
            <Bar dataKey="percentual" radius={[0, 6, 6, 0]} barSize={18} animationDuration={700}>
              {dados.map((_, i) => (
                <Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </DashboardCard>
  );
}
