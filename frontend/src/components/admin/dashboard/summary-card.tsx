"use client";

import { TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { useCountUp } from "@/lib/use-count-up";
import { cn } from "@/lib/utils";
import type { MetricaComparativa } from "@/types/admin-dashboard";
import { DashboardCard } from "./dashboard-card";

interface SummaryCardProps {
  titulo: string;
  icon: LucideIcon;
  metrica?: MetricaComparativa;
  carregando: boolean;
  formatarValor?: (valor: number) => string;
}

export function SummaryCard({ titulo, icon: Icon, metrica, carregando, formatarValor }: SummaryCardProps) {
  const animado = useCountUp(metrica?.valor ?? 0);
  const variacao = metrica?.variacao_percentual ?? null;

  if (carregando) {
    return (
      <DashboardCard interativo={false} className="flex flex-col gap-3">
        <AdminSkeleton className="h-9 w-9 rounded-xl" />
        <AdminSkeleton className="h-4 w-24" />
        <AdminSkeleton className="h-7 w-20" />
      </DashboardCard>
    );
  }

  const valorExibido =
    metrica?.valor == null ? "—" : formatarValor ? formatarValor(animado) : Math.round(animado).toLocaleString("pt-BR");

  return (
    <DashboardCard className="flex flex-col gap-3 animate-in fade-in duration-300">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-admin-primary/10 text-admin-primary">
        <Icon className="h-[18px] w-[18px]" />
      </div>
      <p className="text-sm font-medium text-admin-muted-foreground">{titulo}</p>
      <div className="flex items-end justify-between gap-2">
        <span className="text-2xl font-bold text-admin-foreground">{valorExibido}</span>
        {variacao !== null && (
          <span
            className={cn(
              "flex items-center gap-0.5 text-xs font-semibold",
              variacao >= 0 ? "text-green-600 dark:text-green-400" : "text-red-500"
            )}
          >
            {variacao >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
            {Math.abs(variacao)}%
          </span>
        )}
      </div>
    </DashboardCard>
  );
}
