"use client";

import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils";

const OPCOES_RAPIDAS = [50, 100, 200];

interface CashChangePickerProps {
  precisaTroco: boolean | null;
  onPrecisaTrocoChange: (value: boolean) => void;
  trocoPara: string;
  onTrocoParaChange: (value: string) => void;
}

export function CashChangePicker({
  precisaTroco,
  onPrecisaTrocoChange,
  trocoPara,
  onTrocoParaChange,
}: CashChangePickerProps) {
  return (
    <div className="rounded-2xl border p-4">
      <p className="mb-3 text-sm font-semibold">Precisa de troco?</p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => onPrecisaTrocoChange(true)}
          className={cn(
            "flex-1 rounded-full border py-2 text-sm font-medium transition-colors",
            precisaTroco === true ? "border-primary bg-primary/5 text-primary" : "hover:bg-muted"
          )}
        >
          Sim
        </button>
        <button
          type="button"
          onClick={() => {
            onPrecisaTrocoChange(false);
            onTrocoParaChange("");
          }}
          className={cn(
            "flex-1 rounded-full border py-2 text-sm font-medium transition-colors",
            precisaTroco === false ? "border-primary bg-primary/5 text-primary" : "hover:bg-muted"
          )}
        >
          Não
        </button>
      </div>

      {precisaTroco && (
        <div className="mt-4">
          <p className="mb-2 text-xs text-muted-foreground">Troco para:</p>
          <div className="flex flex-wrap gap-2">
            {OPCOES_RAPIDAS.map((valor) => (
              <button
                key={valor}
                type="button"
                onClick={() => onTrocoParaChange(String(valor))}
                className={cn(
                  "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                  trocoPara === String(valor) ? "border-primary bg-primary/5 text-primary" : "hover:bg-muted"
                )}
              >
                {formatCurrency(valor)}
              </button>
            ))}
            <input
              type="number"
              min={0}
              step="0.01"
              placeholder="Outro valor"
              value={OPCOES_RAPIDAS.includes(Number(trocoPara)) ? "" : trocoPara}
              onChange={(e) => onTrocoParaChange(e.target.value)}
              className="w-32 rounded-full border bg-muted/40 px-4 py-1.5 text-sm outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
        </div>
      )}
    </div>
  );
}
