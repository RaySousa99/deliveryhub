"use client";

import Image from "next/image";
import Link from "next/link";
import { Package } from "lucide-react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { mediaUrl } from "@/lib/api-client";
import { useDashboardProdutosMaisVendidos } from "@/lib/queries/admin-dashboard";
import { formatCurrency } from "@/lib/utils";
import { DashboardCard, DashboardCardHeader } from "./dashboard-card";

export function TopProductsCard() {
  const { data: produtos, isLoading } = useDashboardProdutosMaisVendidos(5);

  return (
    <DashboardCard interativo={false}>
      <DashboardCardHeader
        titulo="Produtos Mais Vendidos"
        acao={
          <Link href="/admin/relatorios" className="text-xs font-semibold text-admin-primary hover:underline">
            Ver Relatório Completo
          </Link>
        }
      />

      {isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <AdminSkeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : !produtos || produtos.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <Package className="h-8 w-8 text-admin-muted-foreground" />
          <p className="text-sm text-admin-muted-foreground">Nenhuma venda registrada ainda.</p>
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
