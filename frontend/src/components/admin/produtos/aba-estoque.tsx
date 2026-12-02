"use client";

import type { UseFormReturn } from "react-hook-form";
import { inputClass } from "./aba-informacoes-basicas";
import type { ProdutoFormValues } from "./produto-form-schema";

export function AbaEstoque({ form }: { form: UseFormReturn<ProdutoFormValues> }) {
  const { register, watch } = form;
  const controlaEstoque = watch("controla_estoque");
  const estoque = Number(watch("estoque")) || 0;
  const esgotado = controlaEstoque && estoque <= 0;

  return (
    <div className="flex flex-col gap-4">
      <label className="flex cursor-pointer items-center gap-2 text-sm text-admin-foreground">
        <input type="checkbox" {...register("controla_estoque")} className="h-4 w-4 rounded accent-[var(--admin-primary)]" />
        Controlar estoque
      </label>

      {controlaEstoque && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-aba-estoque-1">Quantidade</label>
            <input id="field-aba-estoque-1" {...register("estoque")} type="number" min="0" className={inputClass} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-aba-estoque-2">Estoque mínimo</label>
            <input id="field-aba-estoque-2" {...register("estoque_minimo")} type="number" min="0" className={inputClass} />
          </div>
        </div>
      )}

      {esgotado && (
        <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-500">
          Este produto está esgotado (estoque zerado).
        </p>
      )}

      <label className="flex cursor-pointer items-center gap-2 text-sm text-admin-foreground">
        <input type="checkbox" {...register("disponivel")} className="h-4 w-4 rounded accent-[var(--admin-primary)]" />
        Produto disponível
      </label>
    </div>
  );
}
