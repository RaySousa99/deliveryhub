"use client";

import { Award, CalendarHeart, Plus, Receipt, ShoppingBag, Star, Tags, Users } from "lucide-react";
import { useState } from "react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard } from "@/components/admin/dashboard/dashboard-card";
import { useClientesContadores } from "@/lib/queries/admin-clientes";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { EtiquetaModal } from "./etiqueta-modal";

export type AbaClientes = "todos" | "visitantes" | "aniversariantes" | "ranking";

const ABAS: { valor: AbaClientes; label: string }[] = [
  { valor: "todos", label: "Todos os Clientes" },
  { valor: "visitantes", label: "Visitantes" },
  { valor: "aniversariantes", label: "Aniversariantes" },
  { valor: "ranking", label: "Top Clientes" },
];

function StatCard({
  icon: Icon,
  titulo,
  valor,
  carregando,
}: {
  icon: typeof Users;
  titulo: string;
  valor: string;
  carregando: boolean;
}) {
  return (
    <DashboardCard interativo={false} className="flex items-center gap-3 p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-admin-primary/10 text-admin-primary">
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs text-admin-muted-foreground">{titulo}</p>
        {carregando ? <AdminSkeleton className="mt-1 h-5 w-16" /> : <p className="truncate font-bold text-admin-foreground">{valor}</p>}
      </div>
    </DashboardCard>
  );
}

interface ClientesHeaderProps {
  abaAtiva: AbaClientes;
  onChangeAba: (aba: AbaClientes) => void;
}

export function ClientesHeader({ abaAtiva, onChangeAba }: ClientesHeaderProps) {
  const { data: contadores, isLoading } = useClientesContadores();
  const [etiquetaModalAberta, setEtiquetaModalAberta] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-admin-foreground">Clientes</h1>
        <button
          type="button"
          onClick={() => setEtiquetaModalAberta(true)}
          className="flex h-10 items-center gap-2 rounded-lg border border-admin-border bg-admin-surface px-3.5 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
        >
          <Tags className="h-4 w-4" />
          <Plus className="h-3.5 w-3.5" />
          Etiqueta
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard icon={Users} titulo="Total de Clientes" valor={String(contadores?.total_clientes ?? 0)} carregando={isLoading} />
        <StatCard icon={Plus} titulo="Novos Hoje" valor={String(contadores?.novos_hoje ?? 0)} carregando={isLoading} />
        <StatCard icon={Star} titulo="Clientes Frequentes" valor={String(contadores?.clientes_frequentes ?? 0)} carregando={isLoading} />
        <StatCard
          icon={Award}
          titulo="Maior Gasto"
          valor={contadores?.cliente_destaque ? contadores.cliente_destaque.nome.split(" ")[0] : "—"}
          carregando={isLoading}
        />
        <StatCard icon={ShoppingBag} titulo="Pedidos Hoje" valor={String(contadores?.pedidos_hoje ?? 0)} carregando={isLoading} />
        <StatCard
          icon={Receipt}
          titulo="Ticket Médio"
          valor={formatCurrency(contadores?.ticket_medio ?? 0)}
          carregando={isLoading}
        />
      </div>

      <div className="flex flex-wrap gap-1 overflow-x-auto border-b border-admin-border">
        {ABAS.map((aba) => {
          const ativa = abaAtiva === aba.valor;
          const contagem =
            aba.valor === "aniversariantes" ? contadores?.aniversariantes_hoje : undefined;
          return (
            <button
              key={aba.valor}
              type="button"
              onClick={() => onChangeAba(aba.valor)}
              className={cn(
                "flex shrink-0 items-center gap-1.5 px-4 py-2.5 text-sm font-medium transition-colors",
                ativa
                  ? "border-b-2 border-admin-primary text-admin-primary"
                  : "border-b-2 border-transparent text-admin-muted-foreground hover:text-admin-foreground"
              )}
            >
              {aba.valor === "aniversariantes" && <CalendarHeart className="h-4 w-4" />}
              {aba.label}
              {!!contagem && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold leading-none text-white">
                  {contagem}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <EtiquetaModal aberto={etiquetaModalAberta} onClose={() => setEtiquetaModalAberta(false)} />
    </div>
  );
}
