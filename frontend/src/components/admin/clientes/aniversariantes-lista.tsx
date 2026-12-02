"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { useClientesAdmin } from "@/lib/queries/admin-clientes";
import type { AniversarianteJanela, ClienteAdminLista } from "@/types/admin-clientes";
import { ClientesGrid } from "./clientes-grid";

const JANELAS: { valor: AniversarianteJanela; label: string }[] = [
  { valor: "hoje", label: "Hoje" },
  { valor: "semana", label: "Esta Semana" },
  { valor: "mes", label: "Este Mês" },
];

interface AniversariantesListaProps {
  onVerCliente: (cliente: ClienteAdminLista) => void;
}

export function AniversariantesLista({ onVerCliente }: AniversariantesListaProps) {
  const [janela, setJanela] = useState<AniversarianteJanela>("hoje");
  const { data, isLoading } = useClientesAdmin({ aniversariante: janela, ordering: "nome" });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        {JANELAS.map((j) => (
          <button
            key={j.valor}
            type="button"
            onClick={() => setJanela(j.valor)}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors",
              janela === j.valor
                ? "border-admin-primary bg-admin-primary/10 text-admin-primary"
                : "border-admin-border text-admin-muted-foreground hover:bg-admin-muted"
            )}
          >
            {j.label}
          </button>
        ))}
      </div>

      <ClientesGrid clientes={data?.results ?? []} carregando={isLoading} onVerCliente={onVerCliente} />
    </div>
  );
}
