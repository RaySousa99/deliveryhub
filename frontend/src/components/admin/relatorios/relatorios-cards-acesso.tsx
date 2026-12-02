"use client";

import { ClipboardList, LayoutGrid, ShoppingBag, Truck, Users, UsersRound, Wallet, type LucideIcon } from "lucide-react";
import { DashboardCard } from "@/components/admin/dashboard/dashboard-card";
import type { AbaRelatorio } from "./relatorios-header";

const CARDS: { aba: AbaRelatorio; titulo: string; descricao: string; icon: LucideIcon }[] = [
  { aba: "pedidos", titulo: "Pedidos", descricao: "Volume, status, tipos de atendimento e tempos médios.", icon: ClipboardList },
  { aba: "produtos", titulo: "Produtos", descricao: "Mais vendidos, menos vendidos, sem vendas e faturamento.", icon: ShoppingBag },
  { aba: "categorias", titulo: "Categorias", descricao: "Vendas e faturamento por categoria do cardápio.", icon: LayoutGrid },
  { aba: "clientes", titulo: "Clientes", descricao: "Novos, recorrentes, inativos, VIP e maior gasto.", icon: Users },
  { aba: "entregas", titulo: "Entregas", descricao: "Entregas, retiradas, consumo local e bairros.", icon: Truck },
  { aba: "financeiro", titulo: "Financeiro", descricao: "Receita, descontos, fretes e lucro estimado.", icon: Wallet },
  { aba: "funcionarios", titulo: "Funcionários", descricao: "Pedidos atendidos, finalizados e cancelados por funcionário.", icon: UsersRound },
];

interface RelatoriosCardsAcessoProps {
  onSelecionar: (aba: AbaRelatorio) => void;
}

export function RelatoriosCardsAcesso({ onSelecionar }: RelatoriosCardsAcessoProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {CARDS.map((card) => (
        <DashboardCard
          key={card.aba}
          role="button"
          tabIndex={0}
          onClick={() => onSelecionar(card.aba)}
          onKeyDown={(e) => e.key === "Enter" && onSelecionar(card.aba)}
          className="flex cursor-pointer flex-col gap-3 text-left"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-admin-primary/10 text-admin-primary">
            <card.icon className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-bold text-admin-foreground">{card.titulo}</h3>
            <p className="mt-1 text-sm text-admin-muted-foreground">{card.descricao}</p>
          </div>
        </DashboardCard>
      ))}
    </div>
  );
}
