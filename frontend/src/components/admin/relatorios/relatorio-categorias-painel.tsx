"use client";

import { VendasCategoriaChart } from "@/components/admin/financeiro/vendas-categoria-chart";
import { VendasPorCategoriaTabela } from "@/components/admin/financeiro/vendas-por-categoria-tabela";
import { BotaoExportar } from "@/components/admin/shared/botao-exportar";
import { BotaoImprimir } from "@/components/admin/shared/botao-imprimir";
import { useVendasPorCategoria } from "@/lib/queries/admin-financeiro";
import { formatCurrency } from "@/lib/utils";
import type { Periodo } from "@/types/admin-shared";

interface RelatorioCategoriasPainelProps {
  periodo: Periodo;
  dataInicio?: string;
  dataFim?: string;
}

export function RelatorioCategoriasPainel({ periodo, dataInicio, dataFim }: RelatorioCategoriasPainelProps) {
  const { data: categorias } = useVendasPorCategoria(periodo, dataInicio, dataFim);
  const linhasExport: (string | number)[][] = (categorias ?? []).map((c) => [
    c.nome,
    c.quantidade_vendida,
    formatCurrency(c.receita),
    `${c.percentual}%`,
  ]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-end gap-2">
        <BotaoExportar
          titulo="Relatorio de Categorias"
          colunas={["Categoria", "Qtd. Vendida", "Receita", "% do Faturamento"]}
          linhas={linhasExport}
        />
        <BotaoImprimir />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <VendasCategoriaChart periodo={periodo} dataInicio={dataInicio} dataFim={dataFim} />
        <VendasPorCategoriaTabela periodo={periodo} dataInicio={dataInicio} dataFim={dataFim} />
      </div>
    </div>
  );
}
