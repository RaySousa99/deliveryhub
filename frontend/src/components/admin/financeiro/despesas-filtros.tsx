"use client";

import { Plus, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import type { DespesasFiltrosAdmin } from "@/types/admin-financeiro";
import { DESPESA_CATEGORIAS, DESPESA_CATEGORIA_LABEL } from "./despesa-categoria-labels";

const inputClass =
  "h-10 rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";

interface DespesasFiltrosProps {
  filtros: DespesasFiltrosAdmin;
  onChange: (filtros: DespesasFiltrosAdmin) => void;
  onNovaDespesa: () => void;
}

export function DespesasFiltros({ filtros, onChange, onNovaDespesa }: DespesasFiltrosProps) {
  const [buscaInput, setBuscaInput] = useState(filtros.busca ?? "");
  const buscaDebounced = useDebouncedValue(buscaInput, 400);

  useEffect(() => {
    if (buscaDebounced !== (filtros.busca ?? "")) {
      onChange({ ...filtros, busca: buscaDebounced || undefined });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buscaDebounced]);

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div className="relative min-w-[200px] flex-1 basis-56">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-admin-muted-foreground" />
        <input
          value={buscaInput}
          onChange={(e) => setBuscaInput(e.target.value)}
          placeholder="Buscar despesa"
          className={`${inputClass} w-full pl-9`}
        />
      </div>

      <select
        value={filtros.categoria ?? ""}
        onChange={(e) => onChange({ ...filtros, categoria: (e.target.value || undefined) as DespesasFiltrosAdmin["categoria"] })}
        className={inputClass}
      >
        <option value="">Categoria</option>
        {DESPESA_CATEGORIAS.map((categoria) => (
          <option key={categoria} value={categoria}>
            {DESPESA_CATEGORIA_LABEL[categoria]}
          </option>
        ))}
      </select>

      <input
        type="date"
        value={filtros.data_inicio ?? ""}
        onChange={(e) => onChange({ ...filtros, data_inicio: e.target.value || undefined })}
        className={inputClass}
        aria-label="Data inicial"
      />
      <input
        type="date"
        value={filtros.data_fim ?? ""}
        onChange={(e) => onChange({ ...filtros, data_fim: e.target.value || undefined })}
        className={inputClass}
        aria-label="Data final"
      />

      <button
        type="button"
        onClick={onNovaDespesa}
        className="ml-auto flex h-10 items-center gap-2 rounded-lg bg-admin-primary px-3.5 text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90"
      >
        <Plus className="h-4 w-4" />
        Nova Despesa
      </button>
    </div>
  );
}
