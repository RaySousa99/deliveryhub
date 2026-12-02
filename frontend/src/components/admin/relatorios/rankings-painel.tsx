"use client";

import { CreditCard, LayoutGrid, MapPin, ShoppingBag, Users } from "lucide-react";
import type { ReactNode } from "react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { useRankings } from "@/lib/queries/admin-relatorios";
import { formatCurrency } from "@/lib/utils";
import type { Periodo } from "@/types/admin-shared";

interface RankingsPainelProps {
  periodo: Periodo;
  dataInicio?: string;
  dataFim?: string;
}

function ListaRanking<T>({
  itens,
  chave,
  render,
  vazio,
}: {
  itens: T[];
  chave: (item: T) => string | number;
  render: (item: T, posicao: number) => ReactNode;
  vazio: string;
}) {
  if (itens.length === 0) {
    return <p className="py-6 text-center text-sm text-admin-muted-foreground">{vazio}</p>;
  }
  return (
    <div className="flex flex-col divide-y divide-admin-border">
      {itens.map((item, i) => (
        <div key={chave(item)} className="flex items-center justify-between gap-3 py-2.5">
          {render(item, i + 1)}
        </div>
      ))}
    </div>
  );
}

export function RankingsPainel({ periodo, dataInicio, dataFim }: RankingsPainelProps) {
  const { data: rankings, isLoading } = useRankings(periodo, dataInicio, dataFim, 10);

  if (isLoading || !rankings) {
    return (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <DashboardCard key={i} interativo={false}>
            <AdminSkeleton className="h-48 w-full rounded-xl" />
          </DashboardCard>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <DashboardCard interativo={false}>
        <DashboardCardHeader titulo="Produtos" acao={<ShoppingBag className="h-4 w-4 text-admin-muted-foreground" />} />
        <ListaRanking
          itens={rankings.produtos}
          chave={(p) => p.produto_id}
          vazio="Sem vendas no período."
          render={(produto, pos) => (
            <>
              <div className="flex items-center gap-2">
                <span className="w-4 text-sm font-bold text-admin-muted-foreground">{pos}</span>
                <span className="text-sm font-medium text-admin-foreground">{produto.nome}</span>
              </div>
              <span className="text-sm font-semibold text-admin-foreground">{formatCurrency(produto.receita)}</span>
            </>
          )}
        />
      </DashboardCard>

      <DashboardCard interativo={false}>
        <DashboardCardHeader titulo="Categorias" acao={<LayoutGrid className="h-4 w-4 text-admin-muted-foreground" />} />
        <ListaRanking
          itens={rankings.categorias}
          chave={(c) => c.categoria_id}
          vazio="Sem vendas no período."
          render={(categoria, pos) => (
            <>
              <div className="flex items-center gap-2">
                <span className="w-4 text-sm font-bold text-admin-muted-foreground">{pos}</span>
                <span className="text-sm font-medium text-admin-foreground">{categoria.nome}</span>
              </div>
              <span className="text-sm font-semibold text-admin-foreground">{categoria.percentual}%</span>
            </>
          )}
        />
      </DashboardCard>

      <DashboardCard interativo={false}>
        <DashboardCardHeader titulo="Clientes" acao={<Users className="h-4 w-4 text-admin-muted-foreground" />} />
        <ListaRanking
          itens={rankings.clientes}
          chave={(c) => c.cliente_id}
          vazio="Sem clientes com compras no período."
          render={(cliente, pos) => (
            <>
              <div className="flex items-center gap-2">
                <span className="w-4 text-sm font-bold text-admin-muted-foreground">{pos}</span>
                <span className="text-sm font-medium text-admin-foreground">{cliente.nome}</span>
              </div>
              <span className="text-sm font-semibold text-admin-foreground">{formatCurrency(cliente.total_gasto)}</span>
            </>
          )}
        />
      </DashboardCard>

      <DashboardCard interativo={false}>
        <DashboardCardHeader titulo="Bairros" acao={<MapPin className="h-4 w-4 text-admin-muted-foreground" />} />
        <ListaRanking
          itens={rankings.bairros}
          chave={(b) => b.bairro}
          vazio="Sem entregas no período."
          render={(bairro, pos) => (
            <>
              <div className="flex items-center gap-2">
                <span className="w-4 text-sm font-bold text-admin-muted-foreground">{pos}</span>
                <span className="text-sm font-medium text-admin-foreground">{bairro.bairro}</span>
              </div>
              <span className="text-sm font-semibold text-admin-foreground">{bairro.quantidade} pedidos</span>
            </>
          )}
        />
      </DashboardCard>

      <DashboardCard interativo={false} className="lg:col-span-2">
        <DashboardCardHeader titulo="Formas de Pagamento" acao={<CreditCard className="h-4 w-4 text-admin-muted-foreground" />} />
        <ListaRanking
          itens={rankings.formas_pagamento}
          chave={(f) => f.forma_pagamento__tipo}
          vazio="Sem pedidos no período."
          render={(forma, pos) => (
            <>
              <div className="flex items-center gap-2">
                <span className="w-4 text-sm font-bold text-admin-muted-foreground">{pos}</span>
                <span className="text-sm font-medium text-admin-foreground">{forma.forma_pagamento__nome_exibicao}</span>
              </div>
              <span className="text-sm font-semibold text-admin-foreground">
                {formatCurrency(forma.total)} · {forma.percentual}%
              </span>
            </>
          )}
        />
      </DashboardCard>
    </div>
  );
}
