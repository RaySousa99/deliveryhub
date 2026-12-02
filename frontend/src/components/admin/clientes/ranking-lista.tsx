"use client";

import { useMemo, useState } from "react";
import { useClientesAdmin } from "@/lib/queries/admin-clientes";
import { cn } from "@/lib/utils";
import type { ClienteAdminLista } from "@/types/admin-clientes";
import { ClientesGrid } from "./clientes-grid";

type CriterioRanking = "gasto" | "pedidos" | "ticket_medio";

const CRITERIOS: { valor: CriterioRanking; label: string }[] = [
  { valor: "gasto", label: "Maior Gasto" },
  { valor: "pedidos", label: "Maior Quantidade de Pedidos" },
  { valor: "ticket_medio", label: "Maior Ticket Médio" },
];

interface RankingListaProps {
  onVerCliente: (cliente: ClienteAdminLista) => void;
}

export function RankingLista({ onVerCliente }: RankingListaProps) {
  const [criterio, setCriterio] = useState<CriterioRanking>("gasto");
  const ordering = criterio === "pedidos" ? "-total_pedidos" : "-total_gasto";
  const { data, isLoading } = useClientesAdmin({ ordering });

  const clientes = useMemo(() => {
    const resultados = data?.results ?? [];
    if (criterio !== "ticket_medio") return resultados;
    return [...resultados].sort((a, b) => {
      const ticketA = a.total_pedidos ? Number(a.total_gasto) / a.total_pedidos : 0;
      const ticketB = b.total_pedidos ? Number(b.total_gasto) / b.total_pedidos : 0;
      return ticketB - ticketA;
    });
  }, [data, criterio]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {CRITERIOS.map((c) => (
          <button
            key={c.valor}
            type="button"
            onClick={() => setCriterio(c.valor)}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors",
              criterio === c.valor
                ? "border-admin-primary bg-admin-primary/10 text-admin-primary"
                : "border-admin-border text-admin-muted-foreground hover:bg-admin-muted"
            )}
          >
            {c.label}
          </button>
        ))}
      </div>

      <ClientesGrid clientes={clientes} carregando={isLoading} onVerCliente={onVerCliente} />
    </div>
  );
}
