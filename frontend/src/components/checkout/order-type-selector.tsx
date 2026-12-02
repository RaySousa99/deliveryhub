"use client";

import { Bike, Store, UtensilsCrossed } from "lucide-react";
import { cn } from "@/lib/utils";

const OPCOES = [
  { value: "delivery" as const, label: "Entrega", icone: Bike },
  { value: "retirada" as const, label: "Retirar no Local", icone: Store },
  { value: "local" as const, label: "Consumir no Local", icone: UtensilsCrossed },
];

interface OrderTypeSelectorProps {
  value: "delivery" | "retirada" | "local";
  onChange: (value: "delivery" | "retirada" | "local") => void;
  entregaDisponivel?: boolean;
}

export function OrderTypeSelector({ value, onChange, entregaDisponivel = true }: OrderTypeSelectorProps) {
  return (
    <div className="grid grid-cols-3 gap-3">
      {OPCOES.map((opcao) => {
        const Icone = opcao.icone;
        const selecionado = value === opcao.value;
        return (
          <button
            key={opcao.value}
            type="button"
            disabled={opcao.value === "delivery" && !entregaDisponivel}
            onClick={() => onChange(opcao.value)}
            className={cn(
              "flex flex-col items-center gap-2 rounded-2xl border p-4 text-center transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40",
              selecionado ? "border-primary bg-primary/5 shadow-soft" : "hover:bg-muted"
            )}
          >
            <Icone className={cn("h-7 w-7", selecionado ? "text-primary" : "text-muted-foreground")} />
            <span className={cn("text-sm font-semibold", selecionado && "text-primary")}>{opcao.label}</span>
            {opcao.value === "delivery" && !entregaDisponivel && <span className="text-xs text-muted-foreground">Indisponível</span>}
          </button>
        );
      })}
    </div>
  );
}
