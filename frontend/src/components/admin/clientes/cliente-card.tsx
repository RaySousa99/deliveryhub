"use client";

import { Package, Wallet } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { mediaUrl } from "@/lib/api-client";
import { formatCurrency } from "@/lib/utils";
import type { ClienteAdminLista } from "@/types/admin-clientes";

function formatarData(iso: string | null) {
  if (!iso) return "Nunca comprou";
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

interface ClienteCardProps {
  cliente: ClienteAdminLista;
  onVerCliente: () => void;
}

export function ClienteCard({ cliente, onVerCliente }: ClienteCardProps) {
  return (
    <div className="flex animate-in flex-col gap-3 rounded-2xl border border-admin-border bg-admin-surface p-4 shadow-soft fade-in transition-shadow hover:shadow-soft-lg">
      <div className="flex items-center gap-3">
        <Avatar className="h-12 w-12">
          {cliente.foto_perfil && <AvatarImage src={mediaUrl(cliente.foto_perfil)!} alt={cliente.nome} />}
          <AvatarFallback className="bg-admin-primary text-base">{cliente.nome.charAt(0).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold text-admin-foreground">{cliente.nome}</p>
          <p className="truncate text-sm text-admin-muted-foreground">{cliente.telefone}</p>
        </div>
        {cliente.bloqueado && (
          <span className="shrink-0 rounded-full bg-red-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-red-500">
            Bloqueado
          </span>
        )}
      </div>

      {cliente.etiquetas.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {cliente.etiquetas.map((etiqueta) => (
            <span
              key={etiqueta.id}
              className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
              style={{
                backgroundColor: `${etiqueta.cor || "#6366F1"}1A`,
                color: etiqueta.cor || "#6366F1",
              }}
            >
              {etiqueta.nome}
            </span>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 rounded-xl bg-admin-muted/50 p-3 text-sm">
        <div className="flex items-center gap-1.5 text-admin-muted-foreground">
          <Package className="h-3.5 w-3.5 shrink-0" />
          {cliente.total_pedidos} {cliente.total_pedidos === 1 ? "pedido" : "pedidos"}
        </div>
        <div className="flex items-center gap-1.5 text-admin-muted-foreground">
          <Wallet className="h-3.5 w-3.5 shrink-0" />
          {formatCurrency(cliente.total_gasto)}
        </div>
      </div>

      <p className="text-xs text-admin-muted-foreground">Última compra: {formatarData(cliente.ultima_compra)}</p>

      <button
        type="button"
        onClick={onVerCliente}
        className="mt-1 flex h-10 items-center justify-center rounded-lg bg-admin-primary text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90"
      >
        Ver Cliente
      </button>
    </div>
  );
}
