"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAdminPortalContainer } from "@/components/admin/use-admin-portal-container";
import { ApiError } from "@/lib/api-client";
import { useCriarDespesa, useAtualizarDespesa } from "@/lib/queries/admin-financeiro";
import { useFormasPagamento } from "@/lib/queries/payments";
import type { Despesa } from "@/types/admin-financeiro";
import { DESPESA_CATEGORIAS, DESPESA_CATEGORIA_LABEL } from "./despesa-categoria-labels";

const schema = z.object({
  nome: z.string().min(1, "Informe o nome da despesa"),
  categoria: z.enum(DESPESA_CATEGORIAS as [string, ...string[]]),
  descricao: z.string().optional(),
  valor: z.coerce.number().positive("Informe um valor válido"),
  data: z.string().min(1, "Informe a data"),
  forma_pagamento: z.coerce.number().min(1, "Selecione a forma de pagamento"),
});

type FormData = z.infer<typeof schema>;

const inputClass =
  "h-10 w-full rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";

function hojeISO() {
  return new Date().toISOString().slice(0, 10);
}

interface DespesaFormModalProps {
  despesa: Despesa | null;
  aberto: boolean;
  onClose: () => void;
}

export function DespesaFormModal({ despesa, aberto, onClose }: DespesaFormModalProps) {
  const portalContainer = useAdminPortalContainer();
  const criar = useCriarDespesa();
  const atualizar = useAtualizarDespesa();
  const { data: formasPagamento } = useFormasPagamento();
  const [anexo, setAnexo] = useState<File | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: { data: hojeISO() } });

  useEffect(() => {
    if (!aberto) return;
    setAnexo(null);
    if (despesa) {
      reset({
        nome: despesa.nome,
        categoria: despesa.categoria,
        descricao: despesa.descricao,
        valor: Number(despesa.valor),
        data: despesa.data,
        forma_pagamento: despesa.forma_pagamento,
      });
    } else {
      reset({ nome: "", categoria: "outros", descricao: "", valor: 0, data: hojeISO(), forma_pagamento: 0 });
    }
  }, [aberto, despesa, reset]);

  const salvando = criar.isPending || atualizar.isPending;

  async function onSubmit(data: FormData) {
    try {
      const payload = {
        nome: data.nome,
        categoria: data.categoria as Despesa["categoria"],
        descricao: data.descricao,
        valor: String(data.valor),
        data: data.data,
        forma_pagamento: data.forma_pagamento,
        anexo,
      };
      if (despesa) {
        await atualizar.mutateAsync({ id: despesa.id, payload });
      } else {
        await criar.mutateAsync(payload);
      }
      onClose();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? String(error.message) : "Erro ao salvar despesa." });
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={(open) => !open && onClose()}>
      <DialogContent container={portalContainer} className="max-w-lg bg-admin-surface text-admin-foreground">
        <DialogTitle className="text-admin-foreground">{despesa ? "Editar Despesa" : "Nova Despesa"}</DialogTitle>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 flex flex-col gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-despesa-form-modal-1">Nome</label>
            <input id="field-despesa-form-modal-1" {...register("nome")} className={inputClass} placeholder="Ex: Conta de energia" />
            {errors.nome && <p className="mt-1 text-xs text-red-500">{errors.nome.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-despesa-form-modal-2">Categoria</label>
              <select id="field-despesa-form-modal-2" {...register("categoria")} className={inputClass}>
                {DESPESA_CATEGORIAS.map((categoria) => (
                  <option key={categoria} value={categoria}>
                    {DESPESA_CATEGORIA_LABEL[categoria]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-despesa-form-modal-3">Valor</label>
              <input id="field-despesa-form-modal-3" {...register("valor")} type="number" step="0.01" min="0" className={inputClass} />
              {errors.valor && <p className="mt-1 text-xs text-red-500">{errors.valor.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-despesa-form-modal-4">Data</label>
              <input id="field-despesa-form-modal-4" {...register("data")} type="date" className={inputClass} />
              {errors.data && <p className="mt-1 text-xs text-red-500">{errors.data.message}</p>}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-despesa-form-modal-5">Forma de Pagamento</label>
              <select id="field-despesa-form-modal-5" {...register("forma_pagamento")} className={inputClass}>
                <option value={0}>Selecione</option>
                {formasPagamento?.map((forma) => (
                  <option key={forma.id} value={forma.id}>
                    {forma.nome_exibicao}
                  </option>
                ))}
              </select>
              {errors.forma_pagamento && <p className="mt-1 text-xs text-red-500">{errors.forma_pagamento.message}</p>}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-despesa-form-modal-6">Descrição</label>
            <textarea id="field-despesa-form-modal-6" {...register("descricao")} rows={2} className={`${inputClass} h-auto resize-none py-2`} />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-despesa-form-modal-7">Anexo (opcional)</label>
            <input id="field-despesa-form-modal-7"
              type="file"
              onChange={(e) => setAnexo(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-admin-muted-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-admin-muted file:px-3 file:py-2 file:text-sm file:font-semibold file:text-admin-foreground"
            />
            {despesa?.anexo && !anexo && <p className="mt-1 text-xs text-admin-muted-foreground">Já existe um anexo salvo.</p>}
          </div>

          {errors.root && <p className="text-sm text-red-500">{errors.root.message}</p>}

          <div className="mt-1 flex justify-end gap-2">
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
        </form>
      </DialogContent>
    </Dialog>
  );
}
