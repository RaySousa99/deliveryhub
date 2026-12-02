"use client";

import { ArrowDownCircle, ArrowUpCircle, Lock, Wallet } from "lucide-react";
import { useState } from "react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { useFechamentosCaixa, useFluxoDeCaixa, useMovimentosCaixa } from "@/lib/queries/admin-financeiro";
import { cn, formatCurrency } from "@/lib/utils";
import type { PeriodoFinanceiro, TipoMovimentoCaixa } from "@/types/admin-financeiro";
import { FechamentoCaixaModal } from "./fechamento-caixa-modal";
import { MovimentoCaixaModal } from "./movimento-caixa-modal";

function formatarDataHora(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

function formatarData(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

interface FluxoDeCaixaPainelProps {
  periodo: PeriodoFinanceiro;
  dataInicio?: string;
  dataFim?: string;
}

export function FluxoDeCaixaPainel({ periodo, dataInicio, dataFim }: FluxoDeCaixaPainelProps) {
  const { data: fluxo, isLoading } = useFluxoDeCaixa(periodo, dataInicio, dataFim);
  const { data: movimentos, isLoading: carregandoMovimentos } = useMovimentosCaixa({ data_inicio: dataInicio, data_fim: dataFim });
  const { data: fechamentos } = useFechamentosCaixa();

  const [movimentoModal, setMovimentoModal] = useState<TipoMovimentoCaixa | null>(null);
  const [fechamentoModalAberto, setFechamentoModalAberto] = useState(false);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setMovimentoModal("sangria")}
          className="flex h-10 items-center gap-2 rounded-lg border border-admin-border bg-admin-surface px-3.5 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
        >
          <ArrowDownCircle className="h-4 w-4 text-red-500" />
          Registrar Sangria
        </button>
        <button
          type="button"
          onClick={() => setMovimentoModal("suprimento")}
          className="flex h-10 items-center gap-2 rounded-lg border border-admin-border bg-admin-surface px-3.5 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
        >
          <ArrowUpCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
          Registrar Suprimento
        </button>
        <button
          type="button"
          onClick={() => setFechamentoModalAberto(true)}
          className="flex h-10 items-center gap-2 rounded-lg bg-admin-primary px-3.5 text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90"
        >
          <Lock className="h-4 w-4" />
          Fechar Caixa
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <DashboardCard interativo={false}>
          <DashboardCardHeader titulo="Entradas" />
          {isLoading ? (
            <AdminSkeleton className="h-24 w-full rounded-xl" />
          ) : (
            <div className="flex flex-col gap-1.5 text-sm">
              <div className="flex justify-between text-admin-muted-foreground">
                <span>Pedidos</span>
                <span className="font-semibold text-admin-foreground">{formatCurrency(fluxo?.entradas.pedidos ?? 0)}</span>
              </div>
              <div className="flex justify-between text-admin-muted-foreground">
                <span>Suprimentos</span>
                <span className="font-semibold text-admin-foreground">{formatCurrency(fluxo?.entradas.suprimentos ?? 0)}</span>
              </div>
              <div className="mt-1 flex justify-between border-t border-admin-border pt-1.5 text-base font-bold text-green-600 dark:text-green-400">
                <span>Total</span>
                <span>{formatCurrency(fluxo?.entradas.total ?? 0)}</span>
              </div>
            </div>
          )}
        </DashboardCard>

        <DashboardCard interativo={false}>
          <DashboardCardHeader titulo="Saídas" />
          {isLoading ? (
            <AdminSkeleton className="h-24 w-full rounded-xl" />
          ) : (
            <div className="flex flex-col gap-1.5 text-sm">
              <div className="flex justify-between text-admin-muted-foreground">
                <span>Despesas</span>
                <span className="font-semibold text-admin-foreground">{formatCurrency(fluxo?.saidas.despesas ?? 0)}</span>
              </div>
              <div className="flex justify-between text-admin-muted-foreground">
                <span>Sangrias</span>
                <span className="font-semibold text-admin-foreground">{formatCurrency(fluxo?.saidas.sangrias ?? 0)}</span>
              </div>
              <div className="mt-1 flex justify-between border-t border-admin-border pt-1.5 text-base font-bold text-red-500">
                <span>Total</span>
                <span>{formatCurrency(fluxo?.saidas.total ?? 0)}</span>
              </div>
            </div>
          )}
        </DashboardCard>
      </div>

      <DashboardCard interativo={false} className="flex items-center justify-between">
        <span className="font-bold text-admin-foreground">Saldo do Período</span>
        <span className={cn("text-xl font-bold", (fluxo?.saldo ?? 0) < 0 ? "text-red-500" : "text-green-600 dark:text-green-400")}>
          {formatCurrency(fluxo?.saldo ?? 0)}
        </span>
      </DashboardCard>

      <DashboardCard interativo={false}>
        <DashboardCardHeader titulo="Movimentos de Caixa (Sangria/Suprimento)" />
        {carregandoMovimentos ? (
          <AdminSkeleton className="h-24 w-full rounded-xl" />
        ) : !movimentos || movimentos.results.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <Wallet className="h-7 w-7 text-admin-muted-foreground" />
            <p className="text-sm text-admin-muted-foreground">Nenhum movimento registrado no período.</p>
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-admin-border">
            {movimentos.results.map((movimento) => (
              <div key={movimento.id} className="flex items-center justify-between gap-3 py-2.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                        movimento.tipo === "sangria" ? "bg-red-500/10 text-red-500" : "bg-green-500/10 text-green-600 dark:text-green-400"
                      )}
                    >
                      {movimento.tipo}
                    </span>
                    <span className="text-sm font-medium text-admin-foreground">{movimento.motivo}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-admin-muted-foreground">
                    {formatarDataHora(movimento.criado_em)} · {movimento.funcionario_nome ?? "—"}
                  </p>
                </div>
                <span className={cn("font-bold", movimento.tipo === "sangria" ? "text-red-500" : "text-green-600 dark:text-green-400")}>
                  {movimento.tipo === "sangria" ? "-" : "+"} {formatCurrency(movimento.valor)}
                </span>
              </div>
            ))}
          </div>
        )}
      </DashboardCard>

      <DashboardCard interativo={false}>
        <DashboardCardHeader titulo="Histórico de Fechamentos" />
        {!fechamentos || fechamentos.results.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <Lock className="h-7 w-7 text-admin-muted-foreground" />
            <p className="text-sm text-admin-muted-foreground">Nenhum fechamento registrado ainda.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-admin-border text-left text-xs text-admin-muted-foreground">
                  <th className="pb-2 font-semibold">Data</th>
                  <th className="pb-2 text-right font-semibold">Saldo Inicial</th>
                  <th className="pb-2 text-right font-semibold">Entradas</th>
                  <th className="pb-2 text-right font-semibold">Saídas</th>
                  <th className="pb-2 text-right font-semibold">Saldo Final</th>
                  <th className="pb-2 text-right font-semibold">Diferença</th>
                  <th className="pb-2 font-semibold">Responsável</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-admin-border">
                {fechamentos.results.map((fechamento) => (
                  <tr key={fechamento.id}>
                    <td className="py-2.5 font-medium text-admin-foreground">{formatarData(fechamento.data)}</td>
                    <td className="py-2.5 text-right text-admin-muted-foreground">{formatCurrency(fechamento.saldo_inicial)}</td>
                    <td className="py-2.5 text-right text-admin-muted-foreground">{formatCurrency(fechamento.entradas)}</td>
                    <td className="py-2.5 text-right text-admin-muted-foreground">{formatCurrency(fechamento.saidas)}</td>
                    <td className="py-2.5 text-right font-semibold text-admin-foreground">
                      {formatCurrency(fechamento.saldo_final_informado)}
                    </td>
                    <td
                      className={cn(
                        "py-2.5 text-right font-semibold",
                        Number(fechamento.diferenca) === 0 ? "text-admin-muted-foreground" : "text-red-500"
                      )}
                    >
                      {formatCurrency(fechamento.diferenca)}
                    </td>
                    <td className="py-2.5 text-admin-muted-foreground">{fechamento.funcionario_responsavel_nome ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DashboardCard>

      <MovimentoCaixaModal tipo={movimentoModal} onClose={() => setMovimentoModal(null)} />
      <FechamentoCaixaModal aberto={fechamentoModalAberto} onClose={() => setFechamentoModalAberto(false)} />
    </div>
  );
}
