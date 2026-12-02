"use client";

import { Clock } from "lucide-react";
import { useAreasEntrega } from "@/lib/queries/delivery";
import { useLojaAberta } from "@/lib/store-hours";

export function StoreStatusBar() {
  const { carregando, aberta, proximaAbertura, fechaEm } = useLojaAberta();
  const { data: areas } = useAreasEntrega();
  const area = areas?.[0];

  if (carregando) return <div className="mx-auto min-h-[88px] max-w-6xl px-4 py-3" aria-label="Consultando horário da loja" />;

  if (!aberta) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-3">
        <div className="flex flex-col gap-1 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-center dark:border-red-900/50 dark:bg-red-950/30 sm:text-left">
          <p className="flex items-center justify-center gap-2 font-bold text-red-600 dark:text-red-400 sm:justify-start">
            <span className="h-2 w-2 rounded-full bg-red-500" />
            Estamos fechados no momento.
          </p>
          {proximaAbertura && (
            <p className="text-sm text-red-600/80 dark:text-red-400/80">
              Voltaremos {proximaAbertura.hoje ? "hoje" : proximaAbertura.diaLabel.toLowerCase()} às {proximaAbertura.hora}.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-2xl border bg-surface px-5 py-3 text-sm shadow-soft">
        <div className="flex items-center gap-2 font-medium">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Aberto agora
          {fechaEm && <span className="font-normal text-muted-foreground">· Fecha às {fechaEm}</span>}
        </div>

        {area && (
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Clock className="h-4 w-4" />
            Tempo médio de entrega: <span className="font-medium text-foreground">{area.tempo_estimado_minutos} min</span>
          </div>
        )}
      </div>
    </div>
  );
}
