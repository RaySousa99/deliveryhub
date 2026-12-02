"use client";

import { Paperclip, Pencil, Trash2 } from "lucide-react";
import { mediaUrl } from "@/lib/api-client";
import { formatCurrency } from "@/lib/utils";
import type { Despesa } from "@/types/admin-financeiro";
import { DESPESA_CATEGORIA_LABEL } from "./despesa-categoria-labels";

function formatarData(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

interface DespesaCardProps {
  despesa: Despesa;
  onEditar: () => void;
  onExcluir: () => void;
}

export function DespesaCard({ despesa, onEditar, onExcluir }: DespesaCardProps) {
  return (
    <div className="flex flex-col gap-2.5 rounded-2xl border border-admin-border bg-admin-surface p-4 shadow-soft">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-bold text-admin-foreground">{despesa.nome}</p>
          <span className="mt-1 inline-block rounded-full bg-admin-muted px-2 py-0.5 text-[11px] font-semibold text-admin-muted-foreground">
            {DESPESA_CATEGORIA_LABEL[despesa.categoria]}
          </span>
        </div>
        <span className="shrink-0 text-lg font-bold text-red-500">- {formatCurrency(despesa.valor)}</span>
      </div>

      {despesa.descricao && <p className="line-clamp-2 text-sm text-admin-muted-foreground">{despesa.descricao}</p>}

      <div className="flex items-center justify-between text-xs text-admin-muted-foreground">
        <span>{formatarData(despesa.data)}</span>
        <span>{despesa.forma_pagamento_nome}</span>
      </div>

      {despesa.anexo && (
        <a
          href={mediaUrl(despesa.anexo)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-xs font-semibold text-admin-primary hover:underline"
        >
          <Paperclip className="h-3.5 w-3.5" />
          Ver anexo
        </a>
      )}

      <div className="mt-1 grid grid-cols-2 divide-x divide-admin-border border-t border-admin-border pt-2 text-xs font-semibold">
        <button type="button" onClick={onEditar} className="flex items-center justify-center gap-1.5 py-1.5 text-admin-foreground hover:bg-admin-muted">
          <Pencil className="h-3.5 w-3.5" />
          Editar
        </button>
        <button
          type="button"
          onClick={onExcluir}
          className="flex items-center justify-center gap-1.5 py-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Excluir
        </button>
      </div>
    </div>
  );
}
