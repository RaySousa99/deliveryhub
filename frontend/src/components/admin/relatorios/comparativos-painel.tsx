"use client";

import { TrendingDown, TrendingUp } from "lucide-react";
import { useState } from "react";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { useComparativo } from "@/lib/queries/admin-relatorios";
import { cn, formatCurrency } from "@/lib/utils";
import type { TipoComparativo } from "@/types/admin-relatorios";

const TIPOS: { valor: TipoComparativo; label: string }[] = [
  { valor: "hoje_ontem", label: "Hoje × Ontem" },
  { valor: "semana_atual_semana_anterior", label: "Esta Semana × Semana Passada" },
  { valor: "mes_atual_mes_anterior", label: "Este Mês × Mês Anterior" },
  { valor: "ano_atual_ano_anterior", label: "Este Ano × Ano Anterior" },
];

function Variacao({ valor }: { valor: number | null }) {
  if (valor === null) return <span className="text-xs text-admin-muted-foreground">—</span>;
  return (
    <span
      className={cn(
        "flex items-center gap-0.5 text-xs font-semibold",
        valor >= 0 ? "text-green-600 dark:text-green-400" : "text-red-500"
      )}
    >
      {valor >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
      {Math.abs(valor)}%
    </span>
  );
}

function LinhaComparativo({
  titulo,
  atual,
  anterior,
  variacao,
  formatar,
}: {
  titulo: string;
  atual: number;
  anterior: number;
  variacao: number | null;
  formatar?: (v: number) => string;
}) {
  const fmt = formatar ?? ((v: number) => v.toLocaleString("pt-BR"));
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-admin-border p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-admin-foreground">{titulo}</span>
        <Variacao valor={variacao} />
      </div>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs text-admin-muted-foreground">Período atual</p>
          <p className="text-xl font-bold text-admin-foreground">{fmt(atual)}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-admin-muted-foreground">Período anterior</p>
          <p className="text-lg font-semibold text-admin-muted-foreground">{fmt(anterior)}</p>
        </div>
      </div>
    </div>
  );
}

export function ComparativosPainel() {
  const [tipo, setTipo] = useState<TipoComparativo>("hoje_ontem");
  const { data: comparativo, isLoading } = useComparativo(tipo);

  return (
    <DashboardCard interativo={false}>
      <DashboardCardHeader titulo="Comparativos" />

      <div className="mb-4 flex flex-wrap gap-1 rounded-lg bg-admin-muted p-1">
        {TIPOS.map((t) => (
          <button
            key={t.valor}
            type="button"
            onClick={() => setTipo(t.valor)}
            className={cn(
              "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
              tipo === t.valor ? "bg-admin-surface text-admin-foreground shadow-sm" : "text-admin-muted-foreground hover:text-admin-foreground"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {isLoading || !comparativo ? (
        <p className="text-sm text-admin-muted-foreground">Carregando...</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <LinhaComparativo
            titulo="Total de Pedidos"
            atual={comparativo.atual.total_pedidos}
            anterior={comparativo.anterior.total_pedidos}
            variacao={comparativo.variacao_percentual.total_pedidos}
          />
          <LinhaComparativo
            titulo="Receita Líquida"
            atual={comparativo.atual.receita_liquida}
            anterior={comparativo.anterior.receita_liquida}
            variacao={comparativo.variacao_percentual.receita_liquida}
            formatar={formatCurrency}
          />
          <LinhaComparativo
            titulo="Ticket Médio"
            atual={comparativo.atual.ticket_medio}
            anterior={comparativo.anterior.ticket_medio}
            variacao={comparativo.variacao_percentual.ticket_medio}
            formatar={formatCurrency}
          />
        </div>
      )}
    </DashboardCard>
  );
}
