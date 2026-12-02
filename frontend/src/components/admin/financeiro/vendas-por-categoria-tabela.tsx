"use client";

import { PieChart } from "lucide-react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { useVendasPorCategoria } from "@/lib/queries/admin-financeiro";
import { formatCurrency } from "@/lib/utils";
import type { PeriodoFinanceiro } from "@/types/admin-financeiro";

interface VendasPorCategoriaTabelaProps {
  periodo: PeriodoFinanceiro;
  dataInicio?: string;
  dataFim?: string;
}

export function VendasPorCategoriaTabela({ periodo, dataInicio, dataFim }: VendasPorCategoriaTabelaProps) {
  const { data: categorias, isLoading } = useVendasPorCategoria(periodo, dataInicio, dataFim);

  return (
    <DashboardCard interativo={false}>
      <DashboardCardHeader titulo="Ranking de Categorias" />

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <AdminSkeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : !categorias || categorias.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <PieChart className="h-8 w-8 text-admin-muted-foreground" />
          <p className="text-sm text-admin-muted-foreground">Sem vendas no período selecionado.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-admin-border text-left text-xs text-admin-muted-foreground">
                <th className="pb-2 font-semibold">Categoria</th>
                <th className="pb-2 text-right font-semibold">Qtd. Vendida</th>
                <th className="pb-2 text-right font-semibold">Valor Arrecadado</th>
                <th className="pb-2 text-right font-semibold">% do Faturamento</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-admin-border">
              {categorias.map((categoria) => (
                <tr key={categoria.categoria_id}>
                  <td className="py-2.5 font-medium text-admin-foreground">{categoria.nome}</td>
                  <td className="py-2.5 text-right text-admin-muted-foreground">{categoria.quantidade_vendida}</td>
                  <td className="py-2.5 text-right font-semibold text-admin-foreground">{formatCurrency(categoria.receita)}</td>
                  <td className="py-2.5 text-right text-admin-muted-foreground">{categoria.percentual}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardCard>
  );
}
