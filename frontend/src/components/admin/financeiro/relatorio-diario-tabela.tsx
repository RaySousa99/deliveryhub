"use client";

import { CalendarDays } from "lucide-react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { useRelatorioDiario } from "@/lib/queries/admin-financeiro";
import { cn, formatCurrency } from "@/lib/utils";
import type { PeriodoFinanceiro } from "@/types/admin-financeiro";
import { BotaoExportar } from "@/components/admin/shared/botao-exportar";

const COLUNAS = ["Data", "Qtd. de Pedidos", "Receita", "Lucro Estimado"];

function formatarData(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

interface RelatorioDiarioTabelaProps {
  periodo: PeriodoFinanceiro;
  dataInicio?: string;
  dataFim?: string;
}

export function RelatorioDiarioTabela({ periodo, dataInicio, dataFim }: RelatorioDiarioTabelaProps) {
  const { data: linhas, isLoading } = useRelatorioDiario(periodo, dataInicio, dataFim);

  const linhasExport = (linhas ?? []).map((linha) => [
    formatarData(linha.data),
    linha.quantidade_pedidos,
    formatCurrency(linha.receita),
    formatCurrency(linha.lucro_estimado),
  ]);

  return (
    <DashboardCard interativo={false}>
      <DashboardCardHeader
        titulo="Relatório Diário"
        acao={<BotaoExportar titulo="Relatorio Diario" colunas={COLUNAS} linhas={linhasExport} />}
      />

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <AdminSkeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : !linhas || linhas.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <CalendarDays className="h-8 w-8 text-admin-muted-foreground" />
          <p className="text-sm text-admin-muted-foreground">Nenhum pedido no período selecionado.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-admin-border text-left text-xs text-admin-muted-foreground">
                <th className="pb-2 font-semibold">Data</th>
                <th className="pb-2 text-right font-semibold">Qtd. de Pedidos</th>
                <th className="pb-2 text-right font-semibold">Receita</th>
                <th className="pb-2 text-right font-semibold">Lucro Estimado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-admin-border">
              {linhas.map((linha) => (
                <tr key={linha.data}>
                  <td className="py-2.5 font-medium text-admin-foreground">{formatarData(linha.data)}</td>
                  <td className="py-2.5 text-right text-admin-muted-foreground">{linha.quantidade_pedidos}</td>
                  <td className="py-2.5 text-right font-semibold text-admin-foreground">{formatCurrency(linha.receita)}</td>
                  <td className={cn("py-2.5 text-right font-semibold", linha.lucro_estimado < 0 ? "text-red-500" : "text-green-600 dark:text-green-400")}>
                    {formatCurrency(linha.lucro_estimado)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardCard>
  );
}
