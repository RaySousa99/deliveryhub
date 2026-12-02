"use client";

import { cn } from "@/lib/utils";

export type AbaRelatorio =
  | "visao-geral"
  | "pedidos"
  | "produtos"
  | "categorias"
  | "clientes"
  | "entregas"
  | "financeiro"
  | "funcionarios"
  | "comparativos"
  | "rankings"
  | "insights";

const ABAS: { valor: AbaRelatorio; label: string }[] = [
  { valor: "visao-geral", label: "Visão Geral" },
  { valor: "pedidos", label: "Pedidos" },
  { valor: "produtos", label: "Produtos" },
  { valor: "categorias", label: "Categorias" },
  { valor: "clientes", label: "Clientes" },
  { valor: "entregas", label: "Entregas" },
  { valor: "financeiro", label: "Financeiro" },
  { valor: "funcionarios", label: "Funcionários" },
  { valor: "comparativos", label: "Comparativos" },
  { valor: "rankings", label: "Rankings" },
  { valor: "insights", label: "Insights" },
];

interface RelatoriosHeaderProps {
  abaAtiva: AbaRelatorio;
  onChangeAba: (aba: AbaRelatorio) => void;
}

export function RelatoriosHeader({ abaAtiva, onChangeAba }: RelatoriosHeaderProps) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-admin-foreground">Relatórios</h1>
        <p className="mt-1 text-sm text-admin-muted-foreground">
          Desempenho estratégico do negócio, calculado automaticamente a partir dos dados reais do sistema.
        </p>
      </div>

      <div className="flex flex-wrap gap-1 overflow-x-auto border-b border-admin-border">
        {ABAS.map((aba) => (
          <button
            key={aba.valor}
            type="button"
            onClick={() => onChangeAba(aba.valor)}
            className={cn(
              "shrink-0 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
              abaAtiva === aba.valor
                ? "border-admin-primary text-admin-primary"
                : "border-transparent text-admin-muted-foreground hover:text-admin-foreground"
            )}
          >
            {aba.label}
          </button>
        ))}
      </div>
    </div>
  );
}
