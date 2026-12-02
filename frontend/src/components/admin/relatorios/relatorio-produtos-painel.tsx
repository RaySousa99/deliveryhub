"use client";

import { PackageSearch } from "lucide-react";
import { useState } from "react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { BotaoExportar } from "@/components/admin/shared/botao-exportar";
import { BotaoImprimir } from "@/components/admin/shared/botao-imprimir";
import { useRelatorioProdutos } from "@/lib/queries/admin-relatorios";
import { cn, formatCurrency } from "@/lib/utils";
import type { Periodo } from "@/types/admin-shared";

type Modo = "mais_vendidos" | "menos_vendidos" | "maior_faturamento" | "sem_vendas";

const MODOS: { valor: Modo; label: string }[] = [
  { valor: "mais_vendidos", label: "Mais Vendidos" },
  { valor: "menos_vendidos", label: "Menos Vendidos" },
  { valor: "maior_faturamento", label: "Maior Faturamento" },
  { valor: "sem_vendas", label: "Sem Vendas" },
];

interface RelatorioProdutosPainelProps {
  periodo: Periodo;
  dataInicio?: string;
  dataFim?: string;
}

export function RelatorioProdutosPainel({ periodo, dataInicio, dataFim }: RelatorioProdutosPainelProps) {
  const [modo, setModo] = useState<Modo>("mais_vendidos");
  const { data: relatorio, isLoading } = useRelatorioProdutos(periodo, dataInicio, dataFim, 20);

  const semVendas = modo === "sem_vendas";
  const linhas = relatorio ? relatorio[modo] : [];

  const linhasExportadas: (string | number)[][] = relatorio
    ? semVendas
      ? relatorio.sem_vendas.map((p) => [p.nome, p.categoria])
      : relatorio[modo].map((p) => [p.nome, p.categoria, p.quantidade_vendida, formatCurrency(p.receita)])
    : [];

  return (
    <div className="flex flex-col gap-5">
      <DashboardCard interativo={false}>
        <DashboardCardHeader
          titulo="Ranking de Produtos"
          acao={
            <div className="flex gap-2">
              <BotaoExportar
                titulo={`Produtos - ${MODOS.find((m) => m.valor === modo)?.label}`}
                colunas={semVendas ? ["Produto", "Categoria"] : ["Produto", "Categoria", "Qtd. Vendida", "Receita"]}
                linhas={linhasExportadas}
              />
              <BotaoImprimir />
            </div>
          }
        />

        <div className="mb-4 flex flex-wrap gap-1 rounded-lg bg-admin-muted p-1">
          {MODOS.map((m) => (
            <button
              key={m.valor}
              type="button"
              onClick={() => setModo(m.valor)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                modo === m.valor ? "bg-admin-surface text-admin-foreground shadow-sm" : "text-admin-muted-foreground hover:text-admin-foreground"
              )}
            >
              {m.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <AdminSkeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : !relatorio || linhas.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <PackageSearch className="h-8 w-8 text-admin-muted-foreground" />
            <p className="text-sm text-admin-muted-foreground">Nenhum produto encontrado para este filtro.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-admin-border text-left text-xs text-admin-muted-foreground">
                  <th className="pb-2 font-semibold">#</th>
                  <th className="pb-2 font-semibold">Produto</th>
                  <th className="pb-2 font-semibold">Categoria</th>
                  {!semVendas && <th className="pb-2 text-right font-semibold">Qtd. Vendida</th>}
                  {!semVendas && <th className="pb-2 text-right font-semibold">Receita</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-admin-border">
                {semVendas
                  ? relatorio.sem_vendas.map((produto, i) => (
                      <tr key={produto.produto_id}>
                        <td className="py-2.5 text-admin-muted-foreground">{i + 1}</td>
                        <td className="py-2.5 font-medium text-admin-foreground">{produto.nome}</td>
                        <td className="py-2.5 text-admin-muted-foreground">{produto.categoria}</td>
                      </tr>
                    ))
                  : relatorio[modo].map((produto, i) => (
                      <tr key={produto.produto_id}>
                        <td className="py-2.5 text-admin-muted-foreground">{i + 1}</td>
                        <td className="py-2.5 font-medium text-admin-foreground">{produto.nome}</td>
                        <td className="py-2.5 text-admin-muted-foreground">{produto.categoria}</td>
                        <td className="py-2.5 text-right text-admin-muted-foreground">{produto.quantidade_vendida}</td>
                        <td className="py-2.5 text-right font-semibold text-admin-foreground">{formatCurrency(produto.receita)}</td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        )}
      </DashboardCard>
    </div>
  );
}
