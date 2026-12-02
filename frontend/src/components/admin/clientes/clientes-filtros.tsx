"use client";

import { Download, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAdminPortalContainer } from "@/components/admin/use-admin-portal-container";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { useEtiquetasClientes } from "@/lib/queries/admin-etiquetas";
import type { ClientesFiltrosAdmin, ClientesOrdenacao } from "@/types/admin-clientes";

const ORDENACOES: { valor: ClientesOrdenacao; label: string }[] = [
  { valor: "-criado_em", label: "Mais recentes" },
  { valor: "criado_em", label: "Mais antigos" },
  { valor: "nome", label: "Nome (A-Z)" },
  { valor: "-total_gasto", label: "Maior valor gasto" },
  { valor: "total_gasto", label: "Menor valor gasto" },
  { valor: "-total_pedidos", label: "Mais pedidos" },
  { valor: "-ultima_compra", label: "Última compra" },
];

const inputClass =
  "h-10 rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";

interface ClientesFiltrosProps {
  filtros: ClientesFiltrosAdmin;
  onChange: (filtros: ClientesFiltrosAdmin) => void;
  onExportar: (formato: "csv" | "xlsx" | "pdf") => void;
  exportando?: boolean;
}

export function ClientesFiltros({ filtros, onChange, onExportar, exportando }: ClientesFiltrosProps) {
  const [buscaInput, setBuscaInput] = useState(filtros.busca ?? "");
  const buscaDebounced = useDebouncedValue(buscaInput, 400);
  const { data: etiquetas } = useEtiquetasClientes();
  const portalContainer = useAdminPortalContainer();

  useEffect(() => {
    if (buscaDebounced !== (filtros.busca ?? "")) {
      onChange({ ...filtros, busca: buscaDebounced || undefined });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buscaDebounced]);

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div className="relative min-w-[220px] flex-1 basis-64">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-admin-muted-foreground" />
        <input
          value={buscaInput}
          onChange={(e) => setBuscaInput(e.target.value)}
          placeholder="Nome, telefone ou e-mail"
          className={`${inputClass} w-full pl-9`}
        />
      </div>

      <input
        value={filtros.cidade ?? ""}
        onChange={(e) => onChange({ ...filtros, cidade: e.target.value || undefined })}
        placeholder="Cidade"
        className={`${inputClass} w-36`}
      />

      <select
        value={filtros.bloqueado === undefined ? "" : String(filtros.bloqueado)}
        onChange={(e) => onChange({ ...filtros, bloqueado: e.target.value === "" ? undefined : e.target.value === "true" })}
        className={inputClass}
      >
        <option value="">Status</option>
        <option value="false">Ativo</option>
        <option value="true">Bloqueado</option>
      </select>

      <select
        value={filtros.cliente_novo ? "novo" : filtros.cliente_frequente ? "frequente" : ""}
        onChange={(e) => {
          const valor = e.target.value;
          onChange({
            ...filtros,
            cliente_novo: valor === "novo" ? true : undefined,
            cliente_frequente: valor === "frequente" ? true : undefined,
          });
        }}
        className={inputClass}
      >
        <option value="">Todos os perfis</option>
        <option value="novo">Cliente Novo</option>
        <option value="frequente">Cliente Frequente</option>
      </select>

      {etiquetas && etiquetas.length > 0 && (
        <select
          value={filtros.etiqueta ?? ""}
          onChange={(e) => onChange({ ...filtros, etiqueta: e.target.value || undefined })}
          className={inputClass}
        >
          <option value="">Etiqueta</option>
          {etiquetas.map((etiqueta) => (
            <option key={etiqueta.id} value={etiqueta.nome}>
              {etiqueta.nome}
            </option>
          ))}
        </select>
      )}

      <select
        value={filtros.ordering ?? "-criado_em"}
        onChange={(e) => onChange({ ...filtros, ordering: e.target.value as ClientesOrdenacao })}
        className={inputClass}
      >
        {ORDENACOES.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.label}
          </option>
        ))}
      </select>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            disabled={exportando}
            className="flex h-10 items-center gap-2 rounded-lg border border-admin-border bg-admin-surface px-3.5 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            {exportando ? "Exportando..." : "Exportar"}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent container={portalContainer} align="end" className="w-40 bg-admin-surface">
          <DropdownMenuItem onClick={() => onExportar("csv")}>CSV</DropdownMenuItem>
          <DropdownMenuItem onClick={() => onExportar("xlsx")}>Excel</DropdownMenuItem>
          <DropdownMenuItem onClick={() => onExportar("pdf")}>PDF</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
