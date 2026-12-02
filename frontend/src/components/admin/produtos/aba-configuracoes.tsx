"use client";

import type { UseFormReturn } from "react-hook-form";
import type { ProdutoFormValues } from "./produto-form-schema";

const OPCOES: { campo: "destaque" | "novo" | "mais_vendido" | "oculto" | "permite_observacao" | "sazonal"; label: string; descricao: string }[] = [
  { campo: "destaque", label: "Produto em destaque", descricao: "Aparece com selo de destaque nas listagens." },
  { campo: "novo", label: "Novo Produto", descricao: "Marca o produto como novidade no cardápio." },
  { campo: "mais_vendido", label: "Mais Vendido", descricao: "Marca manualmente como um dos mais vendidos." },
  { campo: "oculto", label: "Ocultar produto", descricao: "Esconde o produto do cardápio sem excluí-lo." },
  { campo: "permite_observacao", label: "Permitir observações", descricao: "Cliente pode escrever observações ao pedir." },
  { campo: "sazonal", label: "Produto sazonal", descricao: "Disponível apenas em períodos específicos do ano." },
];

export function AbaConfiguracoes({ form }: { form: UseFormReturn<ProdutoFormValues> }) {
  const { register } = form;

  return (
    <div className="flex flex-col gap-3">
      {OPCOES.map((opcao) => (
        <label
          key={opcao.campo}
          className="flex cursor-pointer items-start gap-3 rounded-xl border border-admin-border p-3 hover:bg-admin-muted/50"
        >
          <input type="checkbox" {...register(opcao.campo)} className="mt-0.5 h-4 w-4 rounded accent-[var(--admin-primary)]" />
          <div>
            <p className="text-sm font-semibold text-admin-foreground">{opcao.label}</p>
            <p className="text-xs text-admin-muted-foreground">{opcao.descricao}</p>
          </div>
        </label>
      ))}
    </div>
  );
}
