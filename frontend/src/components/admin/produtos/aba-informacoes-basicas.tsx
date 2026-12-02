"use client";

import { ImagePlus } from "lucide-react";
import Image from "next/image";
import { useRef } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useCategoriasAdmin } from "@/lib/queries/admin-categorias";
import { useNichos } from "@/lib/queries/catalog";
import type { ProdutoFormValues } from "./produto-form-schema";
import { GaleriaImagens } from "./galeria-imagens";

export const inputClass =
  "h-10 w-full rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";

interface AbaInformacoesBasicasProps {
  form: UseFormReturn<ProdutoFormValues>;
  imagemPreviewUrl: string | null;
  onSelecionarImagemPrincipal: (arquivo: File) => void;
  produtoId: number | null;
}

export function AbaInformacoesBasicas({
  form,
  imagemPreviewUrl,
  onSelecionarImagemPrincipal,
  produtoId,
}: AbaInformacoesBasicasProps) {
  const {
    register,
    formState: { errors },
  } = form;
  const { data: categorias } = useCategoriasAdmin();
  const { data: nichos } = useNichos();
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-admin-border bg-admin-muted">
          {imagemPreviewUrl ? (
            <Image src={imagemPreviewUrl} alt="Imagem principal" fill className="object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-admin-muted-foreground">
              <ImagePlus className="h-6 w-6" />
            </div>
          )}
        </div>
        <div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex h-9 items-center rounded-lg border border-admin-border px-3 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
          >
            Escolher imagem principal
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const arquivo = e.target.files?.[0];
              if (arquivo) onSelecionarImagemPrincipal(arquivo);
              e.target.value = "";
            }}
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-aba-informacoes-basicas-1">Nome</label>
        <input id="field-aba-informacoes-basicas-1" {...register("nome")} className={inputClass} placeholder="Ex: X Bacon" />
        {errors.nome && <p className="mt-1 text-xs text-red-500">{errors.nome.message}</p>}
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-aba-informacoes-basicas-2">Descrição curta</label>
        <input id="field-aba-informacoes-basicas-2" {...register("descricao_curta")} className={inputClass} placeholder="Resumo exibido no card" />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-aba-informacoes-basicas-3">Descrição completa</label>
        <textarea id="field-aba-informacoes-basicas-3" {...register("descricao")} rows={3} className={`${inputClass} h-auto resize-none py-2`} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-aba-informacoes-basicas-4">Categoria</label>
          <select id="field-aba-informacoes-basicas-4" {...register("categoria")} className={inputClass}>
            <option value={0}>Selecione</option>
            {categorias?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.icone} {c.nome}
              </option>
            ))}
          </select>
          {errors.categoria && <p className="mt-1 text-xs text-red-500">{errors.categoria.message}</p>}
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-aba-informacoes-basicas-5">Nicho</label>
          <select id="field-aba-informacoes-basicas-5" {...register("nicho")} className={inputClass}>
            <option value="">Nenhum</option>
            {nichos?.map((n) => (
              <option key={n.id} value={n.id}>
                {n.nome}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-aba-informacoes-basicas-6">Código interno</label>
          <input id="field-aba-informacoes-basicas-6" {...register("codigo")} className={inputClass} />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-aba-informacoes-basicas-7">SKU</label>
          <input id="field-aba-informacoes-basicas-7" {...register("sku")} className={inputClass} />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground">Galeria de imagens</label>
        <GaleriaImagens produtoId={produtoId} />
      </div>
    </div>
  );
}
