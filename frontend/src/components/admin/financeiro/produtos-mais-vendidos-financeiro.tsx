"use client";

import { Package } from "lucide-react";
import Image from "next/image";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { mediaUrl } from "@/lib/api-client";
import { useProdutosMaisVendidosFinanceiro } from "@/lib/queries/admin-financeiro";
import { formatCurrency } from "@/lib/utils";
import type { PeriodoFinanceiro } from "@/types/admin-financeiro";

interface ProdutosMaisVendidosFinanceiroProps {
  periodo: PeriodoFinanceiro;
  dataInicio?: string;
  dataFim?: string;
}

export function ProdutosMaisVendidosFinanceiro({ periodo, dataInicio, dataFim }: ProdutosMaisVendidosFinanceiroProps) {
  const { data: produtos, isLoading } = useProdutosMaisVendidosFinanceiro(periodo, dataInicio, dataFim);

  return (
    <DashboardCard interativo={false}>
      <DashboardCardHeader titulo="Produtos Mais Vendidos" />

      {isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <AdminSkeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : !produtos || produtos.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <Package className="h-8 w-8 text-admin-muted-foreground" />
          <p className="text-sm text-admin-muted-foreground">Nenhuma venda no período selecionado.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {produtos.map((produto, i) => (
            <div key={produto.produto_id} className="flex items-center gap-3">
              <span className="w-4 shrink-0 text-sm font-bold text-admin-muted-foreground">{i + 1}</span>
              <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-admin-muted">
                {produto.imagem ? (
                  <Image src={mediaUrl(produto.imagem)!} alt={produto.nome} fill className="object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Package className="h-4 w-4 text-admin-muted-foreground" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-admin-foreground">{produto.nome}</p>
                <p className="text-xs text-admin-muted-foreground">{produto.quantidade_vendida} vendidos</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-bold text-admin-foreground">{formatCurrency(produto.receita)}</p>
                <p className="text-xs text-admin-muted-foreground">{produto.percentual}%</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardCard>
  );
}
