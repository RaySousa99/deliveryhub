"use client";

import { UsersRound } from "lucide-react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { BotaoExportar } from "@/components/admin/shared/botao-exportar";
import { BotaoImprimir } from "@/components/admin/shared/botao-imprimir";
import { useRelatorioFuncionarios } from "@/lib/queries/admin-relatorios";
import type { Periodo } from "@/types/admin-shared";

function formatarMinutos(valor: number | null) {
  if (valor == null) return "—";
  if (valor < 60) return `${valor.toLocaleString("pt-BR")} min`;
  return `${(valor / 60).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} h`;
}

interface RelatorioFuncionariosPainelProps {
  periodo: Periodo;
  dataInicio?: string;
  dataFim?: string;
}

export function RelatorioFuncionariosPainel({ periodo, dataInicio, dataFim }: RelatorioFuncionariosPainelProps) {
  const { data: funcionarios, isLoading } = useRelatorioFuncionarios(periodo, dataInicio, dataFim);

  const linhasExport: (string | number)[][] = (funcionarios ?? []).map((f) => [
    f.nome,
    f.pedidos_atendidos,
    f.finalizados,
    f.cancelados,
    f.tempo_medio_atendimento_minutos ?? "—",
  ]);

  return (
    <DashboardCard interativo={false}>
      <DashboardCardHeader
        titulo="Funcionários"
        acao={
          <div className="flex gap-2">
            <BotaoExportar
              titulo="Relatorio de Funcionarios"
              colunas={["Funcionário", "Atendidos", "Finalizados", "Cancelados", "Tempo Médio (min)"]}
              linhas={linhasExport}
            />
            <BotaoImprimir />
          </div>
        }
      />
      <p className="mb-4 text-xs text-admin-muted-foreground">
        Estrutura inicial calculada a partir do histórico de mudança de status dos pedidos — cada linha representa um
        usuário do painel que já alterou o status de ao menos um pedido no período.
      </p>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <AdminSkeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : !funcionarios || funcionarios.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <UsersRound className="h-8 w-8 text-admin-muted-foreground" />
          <p className="text-sm text-admin-muted-foreground">Nenhuma movimentação de pedidos por funcionários no período.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-admin-border text-left text-xs text-admin-muted-foreground">
                <th className="pb-2 font-semibold">Funcionário</th>
                <th className="pb-2 text-right font-semibold">Atendidos</th>
                <th className="pb-2 text-right font-semibold">Finalizados</th>
                <th className="pb-2 text-right font-semibold">Cancelados</th>
                <th className="pb-2 text-right font-semibold">Tempo Médio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-admin-border">
              {funcionarios.map((funcionario) => (
                <tr key={funcionario.usuario_id}>
                  <td className="py-2.5 font-medium text-admin-foreground">{funcionario.nome}</td>
                  <td className="py-2.5 text-right text-admin-muted-foreground">{funcionario.pedidos_atendidos}</td>
                  <td className="py-2.5 text-right text-green-600 dark:text-green-400">{funcionario.finalizados}</td>
                  <td className="py-2.5 text-right text-red-500">{funcionario.cancelados}</td>
                  <td className="py-2.5 text-right text-admin-muted-foreground">
                    {formatarMinutos(funcionario.tempo_medio_atendimento_minutos)}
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
