"use client";

import Link from "next/link";
import { Timer } from "lucide-react";
import { useEffect, useState } from "react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { useDashboardPedidosAndamento } from "@/lib/queries/admin-dashboard";
import { formatCurrency } from "@/lib/utils";
import { DashboardCard, DashboardCardHeader } from "./dashboard-card";
import { StatusBadge } from "./status-badge";

const LIMITE_EXIBIDO = 5;

function tempoDecorrido(iso: string, agora: Date) {
  const minutos = Math.max(0, Math.round((agora.getTime() - new Date(iso).getTime()) / 60_000));
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  return `${horas}h ${minutos % 60}min`;
}

export function OrdersInProgressPanel() {
  const { data: pedidos, isLoading } = useDashboardPedidosAndamento();
  const [agora, setAgora] = useState(() => new Date());

  useEffect(() => {
    const intervalo = setInterval(() => setAgora(new Date()), 30_000);
    return () => clearInterval(intervalo);
  }, []);

  const exibidos = pedidos?.slice(0, LIMITE_EXIBIDO);

  return (
    <DashboardCard interativo={false} className="flex flex-col">
      <DashboardCardHeader
        titulo="Pedidos em Andamento"
        acao={
          !isLoading &&
          pedidos && <span className="text-xs font-semibold text-admin-primary">{pedidos.length} ativos</span>
        }
      />

      {isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <AdminSkeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : !exibidos || exibidos.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <Timer className="h-8 w-8 text-admin-muted-foreground" />
          <p className="text-sm text-admin-muted-foreground">Nenhum pedido em andamento.</p>
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-2">
          {exibidos.map((pedido) => (
            <div
              key={pedido.numero}
              className="flex items-center justify-between gap-3 rounded-xl bg-admin-muted/50 px-3 py-2.5"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-admin-foreground">#{pedido.numero}</span>
                  <StatusBadge status={pedido.status} />
                </div>
                <p className="truncate text-xs text-admin-muted-foreground">{pedido.nome_contato}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-bold text-admin-foreground">{formatCurrency(pedido.total)}</p>
                <p className="text-xs text-admin-muted-foreground">{tempoDecorrido(pedido.criado_em, agora)}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <Link
        href="/admin/pedidos"
        className="mt-4 flex h-10 items-center justify-center rounded-lg border border-admin-border text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
      >
        Ver todos
      </Link>
    </DashboardCard>
  );
}
