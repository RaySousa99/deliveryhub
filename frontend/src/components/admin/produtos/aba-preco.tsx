"use client";

import type { UseFormReturn } from "react-hook-form";
import { formatCurrency } from "@/lib/utils";
import { inputClass } from "./aba-informacoes-basicas";
import type { ProdutoFormValues } from "./produto-form-schema";

export function AbaPreco({ form }: { form: UseFormReturn<ProdutoFormValues> }) {
  const {
    register,
    watch,
    formState: { errors },
  } = form;
  const preco = Number(watch("preco")) || 0;
  const desconto = Number(watch("desconto_percentual")) || 0;
  const valorDesconto = desconto > 0 ? (preco * desconto) / 100 : 0;
  const precoFinal = preco - valorDesconto;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-aba-preco-1">Preço Original</label>
          <input id="field-aba-preco-1" {...register("preco")} type="number" step="0.01" min="0" className={inputClass} placeholder="49,90" />
          {errors.preco && <p className="mt-1 text-xs text-red-500">{errors.preco.message}</p>}
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-aba-preco-2">Desconto (%)</label>
          <input id="field-aba-preco-2"
            {...register("desconto_percentual")}
            type="number"
            step="1"
            min="0"
            max="100"
            className={inputClass}
            placeholder="0"
          />
          {errors.desconto_percentual && <p className="mt-1 text-xs text-red-500">{errors.desconto_percentual.message}</p>}
        </div>
      </div>

      <div className="rounded-xl bg-admin-muted/50 p-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-admin-muted-foreground">Prévia</p>
        <div className="flex flex-col gap-1 text-sm">
          <div className="flex justify-between">
            <span className="text-admin-muted-foreground">Preço Original</span>
            <span className="text-admin-foreground">{formatCurrency(preco)}</span>
          </div>
          {desconto > 0 ? (
            <>
              <div className="flex justify-between">
                <span className="text-admin-muted-foreground">Desconto ({desconto}%)</span>
                <span className="text-red-500">- {formatCurrency(valorDesconto)}</span>
              </div>
              <div className="mt-1 flex justify-between border-t border-admin-border pt-1.5 text-base font-bold">
                <span className="text-admin-foreground">Preço Final</span>
                <span className="text-admin-primary">{formatCurrency(precoFinal)}</span>
              </div>
            </>
          ) : (
            <p className="mt-1 text-xs text-admin-muted-foreground">Sem desconto aplicado.</p>
          )}
        </div>
      </div>
    </div>
  );
}
