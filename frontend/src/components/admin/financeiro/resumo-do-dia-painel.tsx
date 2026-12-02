"use client";

import {
  Award,
  Banknote,
  CalendarCheck,
  Percent,
  Receipt,
  ShoppingBag,
  Tag,
  TrendingUp,
  Truck,
  Users,
} from "lucide-react";
import { useState } from "react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard } from "@/components/admin/dashboard/dashboard-card";
import { useResumoDoDia } from "@/lib/queries/admin-financeiro";
import { cn, formatCurrency } from "@/lib/utils";

function hojeISO() {
  return new Date().toISOString().slice(0, 10);
}

function Item({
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
        {carregando ? <AdminSkeleton className="mt-1 h-5 w-20" /> : <p className="truncate font-bold text-admin-foreground">{valor}</p>}
      </div>
    </DashboardCard>
  );
}

export function ResumoDoDiaPainel() {
  const [data, setData] = useState(hojeISO());
  const { data: resumo, isLoading } = useResumoDoDia(data);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <label className="text-sm font-semibold text-admin-muted-foreground" htmlFor="field-resumo-do-dia-painel-1">Data:</label>
        <input id="field-resumo-do-dia-painel-1"
          type="date"
          value={data}
          onChange={(e) => setData(e.target.value)}
          className="h-10 rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary"
        />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-5">
        <Item icon={ShoppingBag} titulo="Total de Pedidos" valor={String(resumo?.total_pedidos ?? 0)} carregando={isLoading} />
        <Item icon={TrendingUp} titulo="Faturamento" valor={formatCurrency(resumo?.faturamento ?? 0)} carregando={isLoading} />
        <Item icon={Truck} titulo="Fretes" valor={formatCurrency(resumo?.fretes ?? 0)} carregando={isLoading} />
        <Item icon={Percent} titulo="Descontos" valor={formatCurrency(resumo?.descontos ?? 0)} carregando={isLoading} />
        <Item icon={Users} titulo="Clientes Atendidos" valor={String(resumo?.clientes_atendidos ?? 0)} carregando={isLoading} />
        <Item icon={Receipt} titulo="Ticket Médio" valor={formatCurrency(resumo?.ticket_medio ?? 0)} carregando={isLoading} />
        <Item icon={Award} titulo="Produto Mais Vendido" valor={resumo?.produto_mais_vendido ?? "—"} carregando={isLoading} />
        <Item icon={Tag} titulo="Categoria Mais Vendida" valor={resumo?.categoria_mais_vendida ?? "—"} carregando={isLoading} />
        <Item
          icon={Banknote}
          titulo="Forma de Pagamento Mais Usada"
          valor={resumo?.forma_pagamento_mais_utilizada ?? "—"}
          carregando={isLoading}
        />
        <Item
          icon={CalendarCheck}
          titulo="Lucro Estimado"
          valor={formatCurrency(resumo?.lucro_estimado ?? 0)}
          carregando={isLoading}
        />
      </div>

      {!isLoading && resumo && resumo.lucro_estimado < 0 && (
        <p className={cn("text-xs text-red-500")}>
          O lucro estimado ficou negativo neste dia — receita líquida menor que as despesas cadastradas.
        </p>
      )}
    </div>
  );
}
