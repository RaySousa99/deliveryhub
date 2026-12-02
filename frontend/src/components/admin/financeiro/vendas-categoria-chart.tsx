"use client";

import { PieChart as PieChartIcon } from "lucide-react";
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { CHART_PALETTE, CHART_TOOLTIP_STYLE } from "@/components/admin/dashboard/chart-theme";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { useVendasPorCategoria } from "@/lib/queries/admin-financeiro";
import { formatCurrency } from "@/lib/utils";
import type { PeriodoFinanceiro } from "@/types/admin-financeiro";

interface VendasCategoriaChartProps {
  periodo: PeriodoFinanceiro;
  dataInicio?: string;
  dataFim?: string;
}

export function VendasCategoriaChart({ periodo, dataInicio, dataFim }: VendasCategoriaChartProps) {
  const { data: categorias, isLoading } = useVendasPorCategoria(periodo, dataInicio, dataFim);

  return (
    <DashboardCard interativo={false}>
      <DashboardCardHeader titulo="Vendas por Categoria" />

      {isLoading ? (
        <AdminSkeleton className="h-64 w-full rounded-xl" />
      ) : !categorias || categorias.length === 0 ? (
        <div className="flex h-64 flex-col items-center justify-center gap-2 text-center">
          <PieChartIcon className="h-8 w-8 text-admin-muted-foreground" />
          <p className="text-sm text-admin-muted-foreground">Sem vendas no período selecionado.</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <PieChart>
            <Pie
              data={categorias}
              dataKey="receita"
              nameKey="nome"
              innerRadius={55}
              outerRadius={90}
              paddingAngle={2}
              animationDuration={700}
            >
              {categorias.map((_, i) => (
                <Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} stroke="none" />
              ))}
            </Pie>
            <Tooltip
              contentStyle={CHART_TOOLTIP_STYLE}
              formatter={(value, _name, item) => [
                `${formatCurrency(Number(value))} (${item.payload.percentual}%)`,
                item.payload.nome,
              ]}
            />
            <Legend iconType="circle" iconSize={8} formatter={(value) => <span className="text-xs text-admin-foreground">{value}</span>} />
          </PieChart>
        </ResponsiveContainer>
      )}
    </DashboardCard>
  );
}
