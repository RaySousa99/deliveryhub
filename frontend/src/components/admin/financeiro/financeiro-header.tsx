"use client";

import { cn } from "@/lib/utils";

export type AbaFinanceiro = "dashboard" | "fluxo-de-caixa" | "despesas" | "relatorio-diario" | "resumo-do-dia";

const ABAS: { valor: AbaFinanceiro; label: string }[] = [
  { valor: "dashboard", label: "Dashboard" },
  { valor: "fluxo-de-caixa", label: "Fluxo de Caixa" },
  { valor: "despesas", label: "Despesas" },
  { valor: "relatorio-diario", label: "Relatório Diário" },
  { valor: "resumo-do-dia", label: "Resumo do Dia" },
];

interface FinanceiroHeaderProps {
  abaAtiva: AbaFinanceiro;
  onChangeAba: (aba: AbaFinanceiro) => void;
}

export function FinanceiroHeader({ abaAtiva, onChangeAba }: FinanceiroHeaderProps) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-admin-foreground">Financeiro</h1>
        <p className="mt-1 text-sm text-admin-muted-foreground">Desempenho financeiro calculado automaticamente a partir dos pedidos.</p>
      </div>

      <div className="flex flex-wrap gap-1 overflow-x-auto border-b border-admin-border">
        {ABAS.map((aba) => (
          <button
            key={aba.valor}
            type="button"
            onClick={() => onChangeAba(aba.valor)}
            className={cn(
              "shrink-0 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
              abaAtiva === aba.valor
                ? "border-admin-primary text-admin-primary"
                : "border-transparent text-admin-muted-foreground hover:text-admin-foreground"
            )}
          >
            {aba.label}
          </button>
        ))}
      </div>
    </div>
  );
}
