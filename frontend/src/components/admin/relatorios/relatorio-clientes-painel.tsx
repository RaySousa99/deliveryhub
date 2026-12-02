"use client";

import { Crown, Receipt, UserMinus, UserPlus, Users } from "lucide-react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { SummaryCard } from "@/components/admin/dashboard/summary-card";
import { BotaoExportar } from "@/components/admin/shared/botao-exportar";
import { BotaoImprimir } from "@/components/admin/shared/botao-imprimir";
import { useRelatorioClientes } from "@/lib/queries/admin-relatorios";
import { formatCurrency } from "@/lib/utils";
import type { Periodo } from "@/types/admin-shared";

function metrica(valor: number | undefined) {
  return { valor: valor ?? null, valor_ontem: null, variacao_percentual: null };
}

interface RelatorioClientesPainelProps {
  periodo: Periodo;
  dataInicio?: string;
  dataFim?: string;
}

export function RelatorioClientesPainel({ periodo, dataInicio, dataFim }: RelatorioClientesPainelProps) {
  const { data: relatorio, isLoading } = useRelatorioClientes(periodo, dataInicio, dataFim);

  const linhasExport: (string | number)[][] = (relatorio?.maior_gasto ?? []).map((c) => [
    c.nome,
    c.total_pedidos,
    formatCurrency(c.total_gasto),
  ]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-end gap-2">
        <BotaoExportar
          titulo="Relatorio de Clientes - Maior Gasto"
          colunas={["Cliente", "Pedidos", "Total Gasto"]}
          linhas={linhasExport}
        />
        <BotaoImprimir />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <SummaryCard titulo="Clientes Novos" icon={UserPlus} metrica={metrica(relatorio?.novos)} carregando={isLoading} />
        <SummaryCard titulo="Recorrentes" icon={Users} metrica={metrica(relatorio?.recorrentes)} carregando={isLoading} />
        <SummaryCard titulo="Inativos (60 dias)" icon={UserMinus} metrica={metrica(relatorio?.inativos)} carregando={isLoading} />
        <SummaryCard titulo="Clientes VIP" icon={Crown} metrica={metrica(relatorio?.vip)} carregando={isLoading} />
        <SummaryCard
          titulo="Ticket Médio / Cliente"
          icon={Receipt}
          metrica={metrica(relatorio?.ticket_medio_por_cliente)}
          carregando={isLoading}
          formatarValor={formatCurrency}
        />
      </div>

      <DashboardCard interativo={false}>
        <DashboardCardHeader titulo="Clientes com Maior Gasto" />
        {isLoading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <AdminSkeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : !relatorio || relatorio.maior_gasto.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <Crown className="h-8 w-8 text-admin-muted-foreground" />
            <p className="text-sm text-admin-muted-foreground">Nenhum cliente com compras no período selecionado.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-admin-border text-left text-xs text-admin-muted-foreground">
                  <th className="pb-2 font-semibold">#</th>
                  <th className="pb-2 font-semibold">Cliente</th>
                  <th className="pb-2 text-right font-semibold">Pedidos</th>
                  <th className="pb-2 text-right font-semibold">Total Gasto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-admin-border">
                {relatorio.maior_gasto.map((cliente, i) => (
                  <tr key={cliente.cliente_id}>
                    <td className="py-2.5 text-admin-muted-foreground">{i + 1}</td>
                    <td className="py-2.5 font-medium text-admin-foreground">{cliente.nome}</td>
                    <td className="py-2.5 text-right text-admin-muted-foreground">{cliente.total_pedidos}</td>
                    <td className="py-2.5 text-right font-semibold text-admin-foreground">{formatCurrency(cliente.total_gasto)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DashboardCard>
    </div>
  );
}
