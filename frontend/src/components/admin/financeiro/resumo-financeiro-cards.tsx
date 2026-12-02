"use client";

import {
  Banknote,
  CreditCard,
  DollarSign,
  Percent,
  Receipt,
  ShoppingBag,
  Ticket,
  TrendingUp,
  Truck,
  Utensils,
  Wallet,
} from "lucide-react";
import { SummaryCard } from "@/components/admin/dashboard/summary-card";
import { formatCurrency } from "@/lib/utils";
import type { ResumoFinanceiro } from "@/types/admin-financeiro";

function metrica(valor: number | undefined) {
  return { valor: valor ?? null, valor_ontem: null, variacao_percentual: null };
}

interface ResumoFinanceiroCardsProps {
  resumo?: ResumoFinanceiro;
  carregando: boolean;
}

export function ResumoFinanceiroCards({ resumo, carregando }: ResumoFinanceiroCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <SummaryCard
        titulo="Receita Bruta"
        icon={DollarSign}
        metrica={metrica(resumo?.receita_bruta)}
        carregando={carregando}
        formatarValor={formatCurrency}
      />
      <SummaryCard
        titulo="Receita Líquida"
        icon={TrendingUp}
        metrica={metrica(resumo?.receita_liquida)}
        carregando={carregando}
        formatarValor={formatCurrency}
      />
      <SummaryCard titulo="Total de Pedidos" icon={ShoppingBag} metrica={metrica(resumo?.total_pedidos)} carregando={carregando} />
      <SummaryCard
        titulo="Ticket Médio"
        icon={Receipt}
        metrica={metrica(resumo?.ticket_medio)}
        carregando={carregando}
        formatarValor={formatCurrency}
      />
      <SummaryCard
        titulo="Total de Fretes"
        icon={Truck}
        metrica={metrica(resumo?.total_fretes)}
        carregando={carregando}
        formatarValor={formatCurrency}
      />
      <SummaryCard
        titulo="Total de Descontos"
        icon={Percent}
        metrica={metrica(resumo?.total_descontos)}
        carregando={carregando}
        formatarValor={formatCurrency}
      />
      <SummaryCard
        titulo="Recebido em PIX"
        icon={Wallet}
        metrica={metrica(resumo?.total_pix)}
        carregando={carregando}
        formatarValor={formatCurrency}
      />
      <SummaryCard
        titulo="Recebido em Dinheiro"
        icon={Banknote}
        metrica={metrica(resumo?.total_dinheiro)}
        carregando={carregando}
        formatarValor={formatCurrency}
      />
      <SummaryCard
        titulo="Cartão de Crédito"
        icon={CreditCard}
        metrica={metrica(resumo?.total_credito)}
        carregando={carregando}
        formatarValor={formatCurrency}
      />
      <SummaryCard
        titulo="Cartão de Débito"
        icon={CreditCard}
        metrica={metrica(resumo?.total_debito)}
        carregando={carregando}
        formatarValor={formatCurrency}
      />
      <SummaryCard
        titulo="Vale Alimentação"
        icon={Utensils}
        metrica={metrica(resumo?.total_vale_alimentacao)}
        carregando={carregando}
        formatarValor={formatCurrency}
      />
      <SummaryCard
        titulo="Vale Refeição"
        icon={Ticket}
        metrica={metrica(resumo?.total_vale_refeicao)}
        carregando={carregando}
        formatarValor={formatCurrency}
      />
    </div>
  );
}
