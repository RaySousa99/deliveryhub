"use client";

import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import type { ProdutosFiltrosAdmin, ProdutosOrdenacao } from "@/types/admin-produtos";

const ORDENACOES: { valor: ProdutosOrdenacao; label: string }[] = [
  { valor: "nome", label: "Nome" },
  { valor: "preco", label: "Menor preço" },
  { valor: "-preco", label: "Maior preço" },
  { valor: "categoria__nome", label: "Categoria" },
  { valor: "-total_vendido", label: "Mais vendidos" },
  { valor: "-criado_em", label: "Mais recentes" },
  { valor: "criado_em", label: "Mais antigos" },
  { valor: "-destaque", label: "Em destaque" },
];

const inputClass =
  "h-10 rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";

interface ProdutosFiltrosProps {
  filtros: ProdutosFiltrosAdmin;
  onChange: (filtros: ProdutosFiltrosAdmin) => void;
}

export function ProdutosFiltros({ filtros, onChange }: ProdutosFiltrosProps) {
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
      <div className="relative min-w-[220px] flex-1 basis-64">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-admin-muted-foreground" />
        <input
          value={buscaInput}
          onChange={(e) => setBuscaInput(e.target.value)}
          placeholder="Pesquisar produto"
          className={`${inputClass} w-full pl-9`}
        />
      </div>

      <select
        value={filtros.disponivel === undefined ? "" : String(filtros.disponivel)}
        onChange={(e) => onChange({ ...filtros, disponivel: e.target.value === "" ? undefined : e.target.value === "true" })}
        className={inputClass}
      >
        <option value="">Disponibilidade</option>
        <option value="true">Disponível</option>
        <option value="false">Indisponível</option>
      </select>

      <select
        value={filtros.promocao === undefined ? "" : String(filtros.promocao)}
        onChange={(e) => onChange({ ...filtros, promocao: e.target.value === "" ? undefined : e.target.value === "true" })}
        className={inputClass}
      >
        <option value="">Promoção</option>
        <option value="true">Em promoção</option>
        <option value="false">Sem promoção</option>
      </select>

      <select
        value={filtros.status ?? ""}
        onChange={(e) => onChange({ ...filtros, status: (e.target.value || undefined) as ProdutosFiltrosAdmin["status"] })}
        className={inputClass}
      >
        <option value="">Status</option>
        <option value="ativo">Ativo</option>
        <option value="inativo">Inativo</option>
        <option value="destaque">Em Destaque</option>
        <option value="esgotado">Esgotado</option>
      </select>

      <select
        value={filtros.ordering ?? "-criado_em"}
        onChange={(e) => onChange({ ...filtros, ordering: e.target.value as ProdutosOrdenacao })}
        className={inputClass}
      >
        {ORDENACOES.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
