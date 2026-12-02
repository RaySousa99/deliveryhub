"use client";

import { Bike, CheckCircle2, ChefHat, Clock, PackageCheck, PartyPopper, XCircle } from "lucide-react";
import { STATUS_LABEL, passosDoPedido } from "@/lib/pedido-labels";
import { cn } from "@/lib/utils";
import type { Pedido } from "@/types/api";

const ICONES: Record<string, typeof Clock> = {
  recebido: Clock,
  confirmado: CheckCircle2,
  preparando: ChefHat,
  pronto: PackageCheck,
  saiu_entrega: Bike,
  entregue: PartyPopper,
};

export function OrderStatusTimeline({ pedido }: { pedido: Pedido }) {
  if (pedido.status === "cancelado") {
    const cancelamento = [...pedido.historico_status].reverse().find((h) => h.status === "cancelado");
    return (
      <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
        <div>
          <p className="font-semibold text-red-600 dark:text-red-400">Pedido cancelado</p>
          {cancelamento && (
            <p className="mt-0.5 text-xs text-red-600/80 dark:text-red-400/80">
              {new Date(cancelamento.criado_em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
              {cancelamento.observacao && ` — ${cancelamento.observacao}`}
            </p>
          )}
        </div>
      </div>
    );
  }

  const passos = passosDoPedido(pedido.tipo_atendimento);
  const indiceAtual = passos.indexOf(pedido.status as (typeof passos)[number]);

  return (
    <div className="flex flex-col">
      {passos.map((passo, i) => {
        const Icone = ICONES[passo] ?? Clock;
        const historico = pedido.historico_status.find((h) => h.status === passo);
        const alcancado = i <= indiceAtual;
        const atual = i === indiceAtual;
        const ultimo = i === passos.length - 1;

        return (
          <div key={passo} className="flex gap-3">
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors",
                  alcancado ? "bg-primary text-white" : "bg-muted text-muted-foreground"
                )}
              >
                <Icone className="h-4 w-4" />
              </div>
              {!ultimo && <div className={cn("w-0.5 flex-1", alcancado ? "bg-primary" : "bg-muted")} style={{ minHeight: "1.5rem" }} />}
            </div>
            <div className={cn("pb-6", ultimo && "pb-0")}>
              <p className={cn("text-sm font-semibold", atual ? "text-primary" : !alcancado ? "text-muted-foreground" : undefined)}>
                {STATUS_LABEL[passo]}
              </p>
              {historico && (
                <p className="text-xs text-muted-foreground">
                  {new Date(historico.criado_em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
