"use client";

import { Clock, Package } from "lucide-react";
import { StatusBadge, TIPO_ATENDIMENTO_LABEL } from "@/components/admin/dashboard/status-badge";
import { formatCurrency, cn } from "@/lib/utils";
import type { PedidoListaAdmin } from "@/types/admin-pedidos";
import { TIPO_ATENDIMENTO_COR } from "./status-labels-por-tipo";

function formatarHorario(iso: string) {
  return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

interface PedidoCardProps {
  pedido: PedidoListaAdmin;
  onVerPedido: (numero: string) => void;
}

export function PedidoCard({ pedido, onVerPedido }: PedidoCardProps) {
  const novo = pedido.status === "recebido";

  return (
    <div className="flex animate-in flex-col gap-3 rounded-2xl border border-admin-border bg-admin-surface p-4 shadow-soft fade-in transition-shadow hover:shadow-soft-lg">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-bold text-admin-foreground">#{pedido.numero}</span>
          {novo && (
            <span className="animate-pulse rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              Novo
            </span>
          )}
        </div>
        <StatusBadge status={pedido.status} />
      </div>

      <div>
        <p className="truncate text-sm font-medium text-admin-foreground">{pedido.nome_contato}</p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-xs font-semibold",
              TIPO_ATENDIMENTO_COR[pedido.tipo_atendimento]
            )}
          >
            {TIPO_ATENDIMENTO_LABEL[pedido.tipo_atendimento] ?? pedido.tipo_atendimento}
          </span>
          <span className="text-xs text-admin-muted-foreground">{pedido.forma_pagamento_nome}</span>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-admin-muted-foreground">
        <span className="flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" />
          {formatarHorario(pedido.criado_em)}
        </span>
        <span className="flex items-center gap-1">
          <Package className="h-3.5 w-3.5" />
          {pedido.quantidade_itens} {pedido.quantidade_itens === 1 ? "item" : "itens"}
        </span>
      </div>

      <div className="flex items-center justify-between border-t border-admin-border pt-3">
        <span className="text-lg font-bold text-admin-foreground">{formatCurrency(pedido.total)}</span>
        <button
          type="button"
          onClick={() => onVerPedido(pedido.numero)}
          className="rounded-lg bg-admin-primary px-3.5 py-2 text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90"
        >
          Ver Pedido
        </button>
      </div>
    </div>
  );
}
