"use client";

import { usePedidosContadores } from "@/lib/queries/admin-pedidos";
import { cn } from "@/lib/utils";

export type AbaPedidos = "todos" | "delivery" | "retirada" | "local";

const ABAS: { valor: AbaPedidos; label: string }[] = [
  { valor: "todos", label: "Todos os Pedidos" },
  { valor: "delivery", label: "Entrega" },
  { valor: "retirada", label: "Retirada" },
  { valor: "local", label: "Consumo Local" },
];

interface PedidosHeaderProps {
  abaAtiva: AbaPedidos;
  onChangeAba: (aba: AbaPedidos) => void;
}

export function PedidosHeader({ abaAtiva, onChangeAba }: PedidosHeaderProps) {
  const { data: contadores } = usePedidosContadores();

  const contagemPorAba: Record<AbaPedidos, number> = {
    todos: 0,
    delivery: contadores?.entrega ?? 0,
    retirada: contadores?.retirada ?? 0,
    local: contadores?.local ?? 0,
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-admin-foreground">Pedidos</h1>
        <p className="mt-1 text-sm text-admin-muted-foreground">Acompanhe e gerencie todos os pedidos em tempo real.</p>
      </div>

      <div className="flex flex-wrap gap-1 overflow-x-auto border-b border-admin-border">
        {ABAS.map((aba) => {
          const contagem = contagemPorAba[aba.valor];
          const ativa = abaAtiva === aba.valor;
          return (
            <button
              key={aba.valor}
              type="button"
              onClick={() => onChangeAba(aba.valor)}
              className={cn(
                "relative flex shrink-0 items-center gap-1.5 px-4 py-2.5 text-sm font-medium transition-colors",
                ativa
                  ? "border-b-2 border-admin-primary text-admin-primary"
                  : "border-b-2 border-transparent text-admin-muted-foreground hover:text-admin-foreground"
              )}
            >
              {aba.label}
              {contagem > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold leading-none text-white">
                  {contagem}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
