"use client";

import { Package, User, Wallet } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import type { ClienteVisitante } from "@/types/admin-clientes";

function formatarData(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function VisitanteCard({ visitante }: { visitante: ClienteVisitante }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-admin-border bg-admin-surface p-4 shadow-soft">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-admin-muted text-admin-muted-foreground">
          <User className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold text-admin-foreground">{visitante.nome}</p>
          <p className="truncate text-sm text-admin-muted-foreground">{visitante.telefone_contato}</p>
        </div>
        <span className="shrink-0 rounded-full bg-admin-muted px-2 py-0.5 text-[10px] font-bold uppercase text-admin-muted-foreground">
          Visitante
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 rounded-xl bg-admin-muted/50 p-3 text-sm">
        <div className="flex items-center gap-1.5 text-admin-muted-foreground">
          <Package className="h-3.5 w-3.5 shrink-0" />
          {visitante.total_pedidos} {visitante.total_pedidos === 1 ? "pedido" : "pedidos"}
        </div>
        <div className="flex items-center gap-1.5 text-admin-muted-foreground">
          <Wallet className="h-3.5 w-3.5 shrink-0" />
          {formatCurrency(visitante.total_gasto)}
        </div>
      </div>

      <p className="text-xs text-admin-muted-foreground">Última compra: {formatarData(visitante.ultima_compra)}</p>
    </div>
  );
}
