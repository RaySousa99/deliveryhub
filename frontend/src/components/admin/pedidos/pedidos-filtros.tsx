"use client";

import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import type { PedidosFiltrosAdmin, PedidosOrdenacao } from "@/types/admin-pedidos";

const FORMAS_PAGAMENTO = [
  { valor: "pix", label: "PIX" },
  { valor: "dinheiro", label: "Dinheiro" },
  { valor: "credito", label: "Cartão de Crédito" },
  { valor: "debito", label: "Cartão de Débito" },
  { valor: "vale_alimentacao", label: "Vale Alimentação" },
  { valor: "vale_refeicao", label: "Vale Refeição" },
];

const STATUS_OPCOES = [
  { valor: "recebido", label: "Recebido" },
  { valor: "confirmado", label: "Confirmado" },
  { valor: "preparando", label: "Em Preparo" },
  { valor: "pronto", label: "Pronto" },
  { valor: "saiu_entrega", label: "Saiu para Entrega" },
  { valor: "entregue", label: "Finalizado" },
  { valor: "cancelado", label: "Cancelado" },
];

const ORDENACOES: { valor: PedidosOrdenacao; label: string }[] = [
  { valor: "-criado_em", label: "Mais recentes" },
  { valor: "criado_em", label: "Mais antigos" },
  { valor: "-total", label: "Maior valor" },
  { valor: "total", label: "Menor valor" },
];

const inputClass =
  "h-10 rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";

interface PedidosFiltrosProps {
  filtros: PedidosFiltrosAdmin;
  onChange: (filtros: PedidosFiltrosAdmin) => void;
}

export function PedidosFiltros({ filtros, onChange }: PedidosFiltrosProps) {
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
          placeholder="Buscar por número, cliente ou telefone"
          className={`${inputClass} w-full pl-9`}
        />
      </div>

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

      <select
        value={filtros.forma_pagamento ?? ""}
        onChange={(e) => onChange({ ...filtros, forma_pagamento: e.target.value || undefined })}
        className={inputClass}
      >
        <option value="">Forma de pagamento</option>
        {FORMAS_PAGAMENTO.map((f) => (
          <option key={f.valor} value={f.valor}>
            {f.label}
          </option>
        ))}
      </select>

      <select
        value={filtros.status ?? ""}
        onChange={(e) => onChange({ ...filtros, status: e.target.value || undefined })}
        className={inputClass}
      >
        <option value="">Status</option>
        {STATUS_OPCOES.map((s) => (
          <option key={s.valor} value={s.valor}>
            {s.label}
          </option>
        ))}
      </select>

      <select
        value={filtros.ordering ?? "-criado_em"}
        onChange={(e) => onChange({ ...filtros, ordering: e.target.value as PedidosOrdenacao })}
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
