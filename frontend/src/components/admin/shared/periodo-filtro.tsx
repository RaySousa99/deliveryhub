"use client";

import { cn } from "@/lib/utils";
import type { Periodo } from "@/types/admin-shared";

const OPCOES: { valor: Periodo; label: string }[] = [
  { valor: "hoje", label: "Hoje" },
  { valor: "ontem", label: "Ontem" },
  { valor: "7d", label: "7 dias" },
  { valor: "30d", label: "30 dias" },
  { valor: "este_mes", label: "Este Mês" },
  { valor: "este_ano", label: "Este Ano" },
  { valor: "personalizado", label: "Personalizado" },
];

const inputClass =
  "h-10 rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";

interface PeriodoFiltroProps {
  periodo: Periodo;
  dataInicio?: string;
  dataFim?: string;
  onChange: (periodo: Periodo, dataInicio?: string, dataFim?: string) => void;
}

export function PeriodoFiltro({ periodo, dataInicio, dataFim, onChange }: PeriodoFiltroProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-wrap gap-1 rounded-lg bg-admin-muted p-1">
        {OPCOES.map((opcao) => (
          <button
            key={opcao.valor}
            type="button"
            onClick={() => onChange(opcao.valor, dataInicio, dataFim)}
            className={cn(
              "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
              periodo === opcao.valor
                ? "bg-admin-surface text-admin-foreground shadow-sm"
                : "text-admin-muted-foreground hover:text-admin-foreground"
            )}
          >
            {opcao.label}
          </button>
        ))}
      </div>

      {periodo === "personalizado" && (
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={dataInicio ?? ""}
            onChange={(e) => onChange("personalizado", e.target.value, dataFim)}
            className={inputClass}
            aria-label="Data inicial"
          />
          <span className="text-sm text-admin-muted-foreground">até</span>
          <input
            type="date"
            value={dataFim ?? ""}
            onChange={(e) => onChange("personalizado", dataInicio, e.target.value)}
            className={inputClass}
            aria-label="Data final"
          />
        </div>
      )}
    </div>
  );
}
