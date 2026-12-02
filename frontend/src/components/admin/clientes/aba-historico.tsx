"use client";

import { Receipt } from "lucide-react";
import { useState } from "react";
import { StatusBadge } from "@/components/admin/dashboard/status-badge";
import { PedidoDetailModal } from "@/components/admin/pedidos/pedido-detail-modal";
import { formatCurrency } from "@/lib/utils";
import type { ClienteAdminDetalhe } from "@/types/admin-clientes";

function formatarData(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

export function AbaHistorico({ cliente }: { cliente: ClienteAdminDetalhe }) {
  const [pedidoSelecionado, setPedidoSelecionado] = useState<string | null>(null);

  if (cliente.historico_pedidos.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-10 text-center">
        <Receipt className="h-8 w-8 text-admin-muted-foreground" />
        <p className="text-sm text-admin-muted-foreground">Nenhum pedido realizado ainda.</p>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col divide-y divide-admin-border">
        {cliente.historico_pedidos.map((pedido) => (
          <div key={pedido.numero} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-admin-foreground">#{pedido.numero}</span>
                <StatusBadge status={pedido.status} />
              </div>
              <p className="mt-0.5 text-xs text-admin-muted-foreground">
                {formatarData(pedido.criado_em)} · {pedido.forma_pagamento_nome}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-bold text-admin-foreground">{formatCurrency(pedido.total)}</span>
              <button
                type="button"
                onClick={() => setPedidoSelecionado(pedido.numero)}
                className="rounded-lg border border-admin-border px-3 py-1.5 text-xs font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
              >
                Ver Pedido
              </button>
            </div>
          </div>
        ))}
      </div>

      <PedidoDetailModal numero={pedidoSelecionado} onClose={() => setPedidoSelecionado(null)} />
    </>
  );
}
