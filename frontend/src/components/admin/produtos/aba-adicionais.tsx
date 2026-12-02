"use client";

import { Plus, Trash2 } from "lucide-react";
import { useFieldArray, type UseFormReturn } from "react-hook-form";
import { inputClass } from "./aba-informacoes-basicas";
import type { ProdutoFormValues } from "./produto-form-schema";

function GrupoAdicionalField({
  form,
  groupIndex,
  onRemoveGrupo,
}: {
  form: UseFormReturn<ProdutoFormValues>;
  groupIndex: number;
  onRemoveGrupo: () => void;
}) {
  const { register, control } = form;
  const {
    fields: itens,
    append: appendItem,
    remove: removeItem,
  } = useFieldArray({ control, name: `grupos_adicionais.${groupIndex}.itens` });

  return (
    <div className="rounded-xl border border-admin-border p-3">
      <div className="flex items-center gap-2">
        <input
          {...register(`grupos_adicionais.${groupIndex}.nome` as const)}
          className={`${inputClass} flex-1`}
          placeholder="Nome do grupo (ex: Escolha o pão)"
        />
        <button
          type="button"
          onClick={onRemoveGrupo}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
          aria-label="Remover grupo"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-1.5 text-admin-foreground">
          <input
            type="checkbox"
            {...register(`grupos_adicionais.${groupIndex}.obrigatorio` as const)}
            className="h-4 w-4 rounded accent-[var(--admin-primary)]"
          />
          Obrigatório
        </label>
        <select {...register(`grupos_adicionais.${groupIndex}.tipo_selecao` as const)} className={`${inputClass} w-40`}>
          <option value="unica">Seleção única</option>
          <option value="multipla">Seleção múltipla</option>
        </select>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-admin-muted-foreground">Mín.</span>
          <input
            {...register(`grupos_adicionais.${groupIndex}.quantidade_minima` as const)}
            type="number"
            min="0"
            className={`${inputClass} w-16`}
          />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-admin-muted-foreground">Máx.</span>
          <input
            {...register(`grupos_adicionais.${groupIndex}.quantidade_maxima` as const)}
            type="number"
            min="1"
            className={`${inputClass} w-16`}
          />
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-2">
        {itens.map((item, itemIndex) => (
          <div key={item.id} className="flex items-center gap-2">
            <input
              {...register(`grupos_adicionais.${groupIndex}.itens.${itemIndex}.nome` as const)}
              className={`${inputClass} flex-1`}
              placeholder="Nome do item (ex: Bacon)"
            />
            <input
              {...register(`grupos_adicionais.${groupIndex}.itens.${itemIndex}.preco_adicional` as const)}
              className={`${inputClass} w-24`}
              placeholder="0,00"
            />
            <button
              type="button"
              onClick={() => removeItem(itemIndex)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
              aria-label="Remover item"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => appendItem({ nome: "", preco_adicional: "0", disponivel: true, ordem: itens.length })}
          className="flex h-9 items-center gap-1.5 self-start rounded-lg border border-dashed border-admin-border px-3 text-xs font-semibold text-admin-muted-foreground transition-colors hover:bg-admin-muted"
        >
          <Plus className="h-3.5 w-3.5" />
          Adicionar item
        </button>
      </div>
    </div>
  );
}

export function AbaAdicionais({ form }: { form: UseFormReturn<ProdutoFormValues> }) {
  const { control } = form;
  const {
    fields: grupos,
    append: appendGrupo,
    remove: removeGrupo,
  } = useFieldArray({ control, name: "grupos_adicionais" });

  return (
    <div className="flex flex-col gap-3">
      {grupos.map((grupo, index) => (
        <GrupoAdicionalField key={grupo.id} form={form} groupIndex={index} onRemoveGrupo={() => removeGrupo(index)} />
      ))}

      <button
        type="button"
        onClick={() =>
          appendGrupo({
            nome: "",
            obrigatorio: false,
            tipo_selecao: "unica",
            quantidade_minima: 0,
            quantidade_maxima: 1,
            ativo: true,
            ordem: grupos.length,
            itens: [],
          })
        }
        className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-dashed border-admin-border text-sm font-semibold text-admin-muted-foreground transition-colors hover:bg-admin-muted"
      >
        <Plus className="h-4 w-4" />
        Adicionar grupo de adicionais
      </button>
    </div>
  );
}
