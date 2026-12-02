"use client";

import { CheckCircle2, ChefHat, DollarSign, Receipt, ShoppingBag, Timer, Users, XCircle } from "lucide-react";
import { useDashboardResumo } from "@/lib/queries/admin-dashboard";
import { formatCurrency } from "@/lib/utils";
import { SummaryCard } from "./summary-card";

export function SummaryCards() {
  const { data, isLoading } = useDashboardResumo();

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <SummaryCard titulo="Pedidos Hoje" icon={ShoppingBag} metrica={data?.pedidos} carregando={isLoading} />
      <SummaryCard
        titulo="Faturamento Hoje"
        icon={DollarSign}
        metrica={data?.faturamento}
        carregando={isLoading}
        formatarValor={formatCurrency}
      />
      <SummaryCard titulo="Pedidos em Preparação" icon={ChefHat} metrica={data?.em_preparacao} carregando={isLoading} />
      <SummaryCard titulo="Pedidos Finalizados" icon={CheckCircle2} metrica={data?.finalizados} carregando={isLoading} />
      <SummaryCard titulo="Pedidos Cancelados" icon={XCircle} metrica={data?.cancelados} carregando={isLoading} />
      <SummaryCard titulo="Clientes Atendidos Hoje" icon={Users} metrica={data?.clientes_atendidos} carregando={isLoading} />
      <SummaryCard
        titulo="Ticket Médio"
        icon={Receipt}
        metrica={data?.ticket_medio}
        carregando={isLoading}
        formatarValor={formatCurrency}
      />
      <SummaryCard
        titulo="Tempo Médio de Preparo"
        icon={Timer}
        metrica={data?.tempo_medio_preparo_minutos}
        carregando={isLoading}
        formatarValor={(v) => `${Math.round(v)} min`}
      />
    </div>
  );
}
