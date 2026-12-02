"use client";

import { Bike, CheckCircle2, ChefHat, Clock, PackageCheck, PartyPopper, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Pedido } from "@/types/api";
import { PASSOS_POR_TIPO, rotuloStatus } from "./status-labels-por-tipo";

const ICONES: Record<string, typeof Clock> = {
  recebido: Clock,
  confirmado: CheckCircle2,
  preparando: ChefHat,
  pronto: PackageCheck,
  saiu_entrega: Bike,
  entregue: PartyPopper,
};

export function PedidoStatusTimeline({ pedido }: { pedido: Pedido }) {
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

  const passos = PASSOS_POR_TIPO[pedido.tipo_atendimento] ?? PASSOS_POR_TIPO.local;
  const indiceAtual = passos.indexOf(pedido.status);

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
                  alcancado ? "bg-admin-primary text-white" : "bg-admin-muted text-admin-muted-foreground"
                )}
              >
                <Icone className="h-4 w-4" />
              </div>
              {!ultimo && (
                <div
                  className={cn("w-0.5 flex-1", alcancado ? "bg-admin-primary" : "bg-admin-muted")}
                  style={{ minHeight: "1.5rem" }}
                />
              )}
            </div>
            <div className={cn("pb-6", ultimo && "pb-0")}>
              <p
                className={cn(
                  "text-sm font-semibold",
                  atual ? "text-admin-primary" : !alcancado ? "text-admin-muted-foreground" : "text-admin-foreground"
                )}
              >
                {rotuloStatus(passo, pedido.tipo_atendimento)}
              </p>
              {historico && (
                <p className="text-xs text-admin-muted-foreground">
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
