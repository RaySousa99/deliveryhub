"use client";

import { cn } from "@/lib/utils";
import { resolveFormaPagamentoIcon } from "@/lib/payment-icons";
import type { FormaPagamento } from "@/types/api";

interface PaymentMethodCardsProps {
  formas: FormaPagamento[];
  value: number | null;
  onChange: (id: number) => void;
}

export function PaymentMethodCards({ formas, value, onChange }: PaymentMethodCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {formas.map((forma) => {
        const Icone = resolveFormaPagamentoIcon(forma.tipo);
        const selecionado = value === forma.id;
        return (
          <button
            key={forma.id}
            type="button"
            onClick={() => onChange(forma.id)}
            className={cn(
              "flex flex-col items-center gap-2 rounded-2xl border p-4 text-center transition-all duration-200",
              selecionado ? "border-primary bg-primary/5 shadow-soft" : "hover:bg-muted"
            )}
          >
            <Icone className={cn("h-7 w-7", selecionado ? "text-primary" : "text-muted-foreground")} />
            <span className={cn("text-sm font-semibold", selecionado && "text-primary")}>{forma.nome_exibicao}</span>
          </button>
        );
      })}
    </div>
  );
}
