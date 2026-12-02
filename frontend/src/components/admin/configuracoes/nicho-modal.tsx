"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAdminPortalContainer } from "@/components/admin/use-admin-portal-container";
import { EmojiPicker } from "@/components/admin/produtos/emoji-picker";
import { ApiError } from "@/lib/api-client";
import { useAtualizarNichoAdmin, useCriarNichoAdmin, useExcluirNichoAdmin } from "@/lib/queries/admin-nichos";
import type { Nicho } from "@/types/admin-configuracoes";

const schema = z.object({
  nome: z.string().min(1, "Informe o nome do nicho"),
  icone: z.string().min(1, "Selecione um emoji"),
  cor: z.string().optional(),
  ordem: z.coerce.number().int().min(0),
  ativo: z.boolean(),
});

type FormData = z.infer<typeof schema>;

const inputClass =
  "h-10 w-full rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";

interface NichoModalProps {
  nicho: Nicho | null;
  aberto: boolean;
  onClose: () => void;
}

export function NichoModal({ nicho, aberto, onClose }: NichoModalProps) {
  const portalContainer = useAdminPortalContainer();
  const criar = useCriarNichoAdmin();
  const atualizar = useAtualizarNichoAdmin();
  const excluir = useExcluirNichoAdmin();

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
    defaultValues: { nome: "", icone: "🍽️", cor: "#6366F1", ordem: 0, ativo: true },
  });

  useEffect(() => {
    if (!aberto) return;
    if (nicho) {
      reset({ nome: nicho.nome, icone: nicho.icone || "🍽️", cor: nicho.cor || "#6366F1", ordem: nicho.ordem, ativo: nicho.ativo });
    } else {
      reset({ nome: "", icone: "🍽️", cor: "#6366F1", ordem: 0, ativo: true });
    }
  }, [aberto, nicho, reset]);

  const icone = watch("icone");
  const nome = watch("nome");
  const salvando = criar.isPending || atualizar.isPending;

  async function onSubmit(data: FormData) {
    try {
      if (nicho) {
        await atualizar.mutateAsync({ id: nicho.id, payload: data });
      } else {
        await criar.mutateAsync(data);
      }
      onClose();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? String(error.message) : "Erro ao salvar nicho." });
    }
  }

  async function onExcluir() {
    if (!nicho) return;
    try {
      await excluir.mutateAsync(nicho.id);
      onClose();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? String(error.message) : "Erro ao excluir nicho." });
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={(open) => !open && onClose()}>
      <DialogContent container={portalContainer} className="max-w-lg bg-admin-surface text-admin-foreground">
        <DialogTitle className="text-admin-foreground">{nicho ? "Editar Nicho" : "Novo Nicho"}</DialogTitle>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 flex flex-col gap-4">
          <div className="flex items-center gap-3 rounded-xl bg-admin-muted/50 p-3">
            <span className="text-3xl">{icone}</span>
            <div>
              <p className="font-semibold text-admin-foreground">{nome || "Nome do nicho"}</p>
              <p className="text-xs text-admin-muted-foreground">Prévia</p>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-nicho-modal-1">Nome</label>
            <input id="field-nicho-modal-1" {...register("nome")} className={inputClass} placeholder="Ex: Hamburgueria" />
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
                  value={watch("cor") || "#6366F1"}
                  onChange={(e) => setValue("cor", e.target.value)}
                  className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-admin-border bg-admin-surface"
                />
                <input {...register("cor")} className={inputClass} placeholder="#6366F1" />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-nicho-modal-2">Ordem de exibição</label>
              <input id="field-nicho-modal-2" {...register("ordem")} type="number" min={0} className={inputClass} />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-sm text-admin-foreground">
            <input type="checkbox" {...register("ativo")} className="h-4 w-4 rounded accent-[var(--admin-primary)]" />
            Nicho ativo
          </label>

          {errors.root && <p className="text-sm text-red-500">{errors.root.message}</p>}

          <div className="mt-1 flex items-center justify-between gap-2">
            {nicho ? (
              <button
                type="button"
                onClick={onExcluir}
                disabled={excluir.isPending}
                className="flex h-10 items-center rounded-lg px-4 text-sm font-semibold text-red-500 transition-colors hover:bg-red-50 disabled:opacity-60 dark:hover:bg-red-950/30"
              >
                {excluir.isPending ? "Excluindo..." : "Excluir nicho"}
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
