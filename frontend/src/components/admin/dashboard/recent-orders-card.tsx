"use client";

import Link from "next/link";
import { Receipt } from "lucide-react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { useDashboardPedidosRecentes } from "@/lib/queries/admin-dashboard";
import { formatCurrency } from "@/lib/utils";
import { DashboardCard, DashboardCardHeader } from "./dashboard-card";
import { StatusBadge, TIPO_ATENDIMENTO_LABEL } from "./status-badge";

function formatarHorario(iso: string) {
  return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export function RecentOrdersCard() {
  const { data: pedidos, isLoading } = useDashboardPedidosRecentes(5);

  return (
    <DashboardCard interativo={false} className="col-span-1 flex flex-col lg:col-span-2">
      <DashboardCardHeader titulo="Últimos Pedidos" />

      {isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <AdminSkeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : !pedidos || pedidos.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <Receipt className="h-8 w-8 text-admin-muted-foreground" />
          <p className="text-sm text-admin-muted-foreground">Nenhum pedido ainda.</p>
        </div>
      ) : (
        <div className="flex flex-1 flex-col divide-y divide-admin-border">
          {pedidos.map((pedido) => (
            <div key={pedido.numero} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-admin-foreground">#{pedido.numero}</span>
                  <StatusBadge status={pedido.status} />
                </div>
                <p className="mt-0.5 truncate text-sm text-admin-muted-foreground">{pedido.nome_contato}</p>
                <p className="mt-0.5 text-xs text-admin-muted-foreground">
                  {TIPO_ATENDIMENTO_LABEL[pedido.tipo_atendimento] ?? pedido.tipo_atendimento} · {formatarHorario(pedido.criado_em)}
                </p>
              </div>

              <span className="font-bold text-admin-foreground">{formatCurrency(pedido.total)}</span>
            </div>
          ))}
        </div>
      )}

      <Link
        href="/admin/pedidos"
        className="mt-4 flex h-10 items-center justify-center rounded-lg border border-admin-border text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
      >
        Ver todos os pedidos
      </Link>
    </DashboardCard>
  );
}
