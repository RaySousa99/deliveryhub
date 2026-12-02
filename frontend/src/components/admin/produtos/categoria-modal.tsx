"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAdminPortalContainer } from "@/components/admin/use-admin-portal-container";
import { ApiError } from "@/lib/api-client";
import { useAtualizarCategoriaAdmin, useCriarCategoriaAdmin, useExcluirCategoriaAdmin } from "@/lib/queries/admin-categorias";
import type { CategoriaAdmin } from "@/types/admin-produtos";
import { EmojiPicker } from "./emoji-picker";

const schema = z.object({
  nome: z.string().min(1, "Informe o nome da categoria"),
  icone: z.string().min(1, "Selecione um emoji"),
  cor: z.string().optional(),
  descricao: z.string().optional(),
  ordem: z.coerce.number().int().min(0),
  ativo: z.boolean(),
});

type FormData = z.infer<typeof schema>;

const inputClass =
  "h-10 w-full rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";

interface CategoriaModalProps {
  categoria: CategoriaAdmin | null;
  aberto: boolean;
  onClose: () => void;
}

export function CategoriaModal({ categoria, aberto, onClose }: CategoriaModalProps) {
  const portalContainer = useAdminPortalContainer();
  const criar = useCriarCategoriaAdmin();
  const atualizar = useAtualizarCategoriaAdmin();
  const excluir = useExcluirCategoriaAdmin();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    setError,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { nome: "", icone: "🍽️", cor: "#6366F1", descricao: "", ordem: 0, ativo: true },
  });

  useEffect(() => {
    if (!aberto) return;
    if (categoria) {
      reset({
        nome: categoria.nome,
        icone: categoria.icone || "🍽️",
        cor: categoria.cor || "#6366F1",
        descricao: categoria.descricao,
        ordem: categoria.ordem,
        ativo: categoria.ativo,
      });
    } else {
      reset({ nome: "", icone: "🍽️", cor: "#6366F1", descricao: "", ordem: 0, ativo: true });
    }
  }, [aberto, categoria, reset]);

  const icone = watch("icone");
  const cor = watch("cor");
  const nome = watch("nome");
  const salvando = criar.isPending || atualizar.isPending;

  async function onSubmit(data: FormData) {
    try {
      if (categoria) {
        await atualizar.mutateAsync({ slug: categoria.slug, payload: data });
      } else {
        await criar.mutateAsync(data);
      }
      onClose();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? String(error.message) : "Erro ao salvar categoria." });
    }
  }

  async function onExcluir() {
    if (!categoria) return;
    try {
      await excluir.mutateAsync(categoria.slug);
      onClose();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? String(error.message) : "Erro ao excluir categoria." });
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={(open) => !open && onClose()}>
      <DialogContent container={portalContainer} className="max-w-lg bg-admin-surface text-admin-foreground">
        <DialogTitle className="text-admin-foreground">{categoria ? "Editar Categoria" : "Nova Categoria"}</DialogTitle>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 flex flex-col gap-4">
          <div className="flex items-center gap-3 rounded-xl bg-admin-muted/50 p-3">
            <span className="text-3xl">{icone}</span>
            <div>
              <p className="font-semibold text-admin-foreground">{nome || "Nome da categoria"}</p>
              <p className="text-xs text-admin-muted-foreground">Prévia</p>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-categoria-modal-1">Nome</label>
            <input id="field-categoria-modal-1" {...register("nome")} className={inputClass} placeholder="Ex: Lanches" />
            {errors.nome && <p className="mt-1 text-xs text-red-500">{errors.nome.message}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground">Ícone</label>
            <EmojiPicker value={icone} onChange={(emoji) => setValue("icone", emoji, { shouldValidate: true })} />
            {errors.icone && <p className="mt-1 text-xs text-red-500">{errors.icone.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground">Cor</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={cor || "#6366F1"}
                  onChange={(e) => setValue("cor", e.target.value)}
                  className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-admin-border bg-admin-surface"
                />
                <input {...register("cor")} className={inputClass} placeholder="#6366F1" />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-categoria-modal-2">Ordem de exibição</label>
              <input id="field-categoria-modal-2" {...register("ordem")} type="number" min={0} className={inputClass} />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-categoria-modal-3">Descrição (opcional)</label>
            <textarea id="field-categoria-modal-3" {...register("descricao")} rows={2} className={`${inputClass} h-auto resize-none py-2`} />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-sm text-admin-foreground">
            <input type="checkbox" {...register("ativo")} className="h-4 w-4 rounded accent-[var(--admin-primary)]" />
            Categoria ativa
          </label>

          {errors.root && <p className="text-sm text-red-500">{errors.root.message}</p>}

          <div className="mt-1 flex items-center justify-between gap-2">
            {categoria ? (
              <button
                type="button"
                onClick={onExcluir}
                disabled={excluir.isPending}
                className="flex h-10 items-center rounded-lg px-4 text-sm font-semibold text-red-500 transition-colors hover:bg-red-50 disabled:opacity-60 dark:hover:bg-red-950/30"
              >
                {excluir.isPending ? "Excluindo..." : "Excluir categoria"}
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex h-10 items-center rounded-lg border border-admin-border px-4 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={salvando}
                className="flex h-10 items-center rounded-lg bg-admin-primary px-4 text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {salvando ? "Salvando..." : "Salvar"}
              </button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
