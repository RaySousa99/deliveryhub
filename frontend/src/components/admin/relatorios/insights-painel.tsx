"use client";

import { Award, Calendar, Clock, CreditCard, MapPin, ShoppingBag, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { useInsights } from "@/lib/queries/admin-relatorios";
import { cn } from "@/lib/utils";
import type { Periodo } from "@/types/admin-shared";

interface InsightsPainelProps {
  periodo: Periodo;
  dataInicio?: string;
  dataFim?: string;
}

function CardInsight({ icon: Icon, titulo, valor }: { icon: LucideIcon; titulo: string; valor: string }) {
  return (
    <DashboardCard className="flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-admin-primary/10 text-admin-primary">
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-admin-muted-foreground">{titulo}</p>
        <p className="mt-0.5 truncate text-lg font-bold text-admin-foreground">{valor}</p>
      </div>
    </DashboardCard>
  );
}

export function InsightsPainel({ periodo, dataInicio, dataFim }: InsightsPainelProps) {
  const { data: insights, isLoading } = useInsights(periodo, dataInicio, dataFim);

  if (isLoading || !insights) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 7 }).map((_, i) => (
          <AdminSkeleton key={i} className="h-24 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  const crescimento = insights.crescimento_receita_percentual;

  return (
    <div className="flex flex-col gap-4">
      <DashboardCardHeader titulo="Insights do Negócio" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <CardInsight icon={ShoppingBag} titulo="Produto Mais Vendido" valor={insights.produto_mais_vendido ?? "Sem dados"} />
        <CardInsight icon={Award} titulo="Categoria que Mais Faturou" valor={insights.categoria_que_mais_faturou ?? "Sem dados"} />
        <CardInsight icon={CreditCard} titulo="Forma de Pagamento Mais Utilizada" valor={insights.forma_pagamento_mais_utilizada ?? "Sem dados"} />
        <CardInsight icon={Calendar} titulo="Melhor Dia da Semana" valor={insights.melhor_dia_semana ?? "Sem dados"} />
        <CardInsight icon={Clock} titulo="Melhor Horário de Vendas" valor={insights.melhor_horario ?? "Sem dados"} />
        <CardInsight icon={MapPin} titulo="Bairro com Mais Pedidos" valor={insights.bairro_maior_numero_pedidos ?? "Sem dados"} />

        <DashboardCard className="flex items-start gap-3">
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
              crescimento === null
                ? "bg-admin-muted text-admin-muted-foreground"
                : crescimento >= 0
                  ? "bg-green-500/10 text-green-600 dark:text-green-400"
                  : "bg-red-500/10 text-red-500"
            )}
          >
            {crescimento !== null && crescimento < 0 ? <TrendingDown className="h-5 w-5" /> : <TrendingUp className="h-5 w-5" />}
          </div>
          <div className="min-w-0">
            <p className="text-sm text-admin-muted-foreground">Crescimento vs Período Anterior</p>
            <p className="mt-0.5 text-lg font-bold text-admin-foreground">
              {crescimento === null ? "Sem período anterior para comparar" : `${crescimento >= 0 ? "+" : ""}${crescimento}%`}
            </p>
          </div>
        </DashboardCard>
      </div>
    </div>
  );
}
