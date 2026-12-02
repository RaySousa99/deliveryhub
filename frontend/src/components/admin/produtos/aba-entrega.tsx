"use client";

import type { UseFormReturn } from "react-hook-form";
import { inputClass } from "./aba-informacoes-basicas";
import type { ProdutoFormValues } from "./produto-form-schema";

export function AbaEntrega({ form }: { form: UseFormReturn<ProdutoFormValues> }) {
  const { register } = form;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-aba-entrega-1">
          Tempo médio de preparo (minutos)
        </label>
        <input id="field-aba-entrega-1" {...register("tempo_preparo_minutos")} type="number" min="0" className={inputClass} />
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold text-admin-muted-foreground">Produto disponível para</p>
        <div className="flex flex-col gap-2">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-admin-foreground">
            <input
              type="checkbox"
              {...register("disponivel_entrega")}
              className="h-4 w-4 rounded accent-[var(--admin-primary)]"
            />
            Entrega
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-admin-foreground">
            <input
              type="checkbox"
              {...register("disponivel_retirada")}
              className="h-4 w-4 rounded accent-[var(--admin-primary)]"
            />
            Retirada
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-admin-foreground">
            <input
              type="checkbox"
              {...register("disponivel_local")}
              className="h-4 w-4 rounded accent-[var(--admin-primary)]"
            />
            Consumo Local
          </label>
        </div>
      </div>
    </div>
  );
}
