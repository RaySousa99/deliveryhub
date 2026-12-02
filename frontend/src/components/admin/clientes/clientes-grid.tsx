"use client";

import { UserSearch } from "lucide-react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import type { ClienteAdminLista } from "@/types/admin-clientes";
import { ClienteCard } from "./cliente-card";

interface ClientesGridProps {
  clientes: ClienteAdminLista[];
  carregando: boolean;
  onVerCliente: (cliente: ClienteAdminLista) => void;
}

export function ClientesGrid({ clientes, carregando, onVerCliente }: ClientesGridProps) {
  if (carregando && clientes.length === 0) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <AdminSkeleton key={i} className="h-64 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  if (clientes.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-admin-border py-16 text-center">
        <UserSearch className="h-10 w-10 text-admin-muted-foreground" />
        <p className="text-sm text-admin-muted-foreground">Nenhum cliente encontrado.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {clientes.map((cliente) => (
        <ClienteCard key={cliente.id} cliente={cliente} onVerCliente={() => onVerCliente(cliente)} />
      ))}
    </div>
  );
}
