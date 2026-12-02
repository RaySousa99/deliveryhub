"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAdminPortalContainer } from "@/components/admin/use-admin-portal-container";
import { useCategoriasAdmin } from "@/lib/queries/admin-categorias";
import { useProdutosAdmin } from "@/lib/queries/admin-produtos";
import { ApiError } from "@/lib/api-client";
import { useAtualizarCupomAdmin, useCriarCupomAdmin, useExcluirCupomAdmin } from "@/lib/queries/admin-promotions";
import { cn } from "@/lib/utils";
import type { Cupom } from "@/types/admin-promotions";

const schema = z
  .object({
    nome: z.string().optional(),
    codigo: z.string().min(1, "Informe o código do cupom"),
    descricao: z.string().optional(),
    tipo_desconto: z.enum(["percentual", "valor_fixo", "frete_gratis"]),
    valor: z.coerce.number().min(0),
    valor_minimo_pedido: z.coerce.number().min(0),
    limite_uso_total: z.union([z.coerce.number().int().min(1), z.literal("")]).optional(),
    limite_uso_por_cliente: z.coerce.number().int().min(1),
    valido_de: z.string().min(1, "Informe a data inicial"),
    valido_ate: z.string().min(1, "Informe a data final"),
    ativo: z.boolean(),
    aplicacao: z.enum(["todos", "categorias", "produtos"]),
    categorias: z.array(z.number()),
    produtos: z.array(z.number()),
    publico_alvo: z.enum(["todos", "novos_clientes", "clientes_cadastrados"]),
    restringir_tipo_atendimento: z.enum(["", "delivery", "retirada", "local"]),
  })
  .refine((data) => data.valido_ate >= data.valido_de, {
    message: "A data final deve ser depois da data inicial",
    path: ["valido_ate"],
  });

type FormData = z.infer<typeof schema>;

const inputClass =
  "h-10 w-full rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";
const labelClass = "mb-1.5 block text-xs font-semibold text-admin-muted-foreground";

function paraDatetimeLocal(iso: string) {
  if (!iso) return "";
  const data = new Date(iso);
  const offset = data.getTimezoneOffset();
  const local = new Date(data.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

const DEFAULTS: FormData = {
  nome: "",
  codigo: "",
  descricao: "",
  tipo_desconto: "percentual",
  valor: 0,
  valor_minimo_pedido: 0,
  limite_uso_total: "",
  limite_uso_por_cliente: 1,
  valido_de: "",
  valido_ate: "",
  ativo: true,
  aplicacao: "todos",
  categorias: [],
  produtos: [],
  publico_alvo: "todos",
  restringir_tipo_atendimento: "",
};

interface CupomModalProps {
  cupom: Cupom | null;
  aberto: boolean;
  onClose: () => void;
}

export function CupomModal({ cupom, aberto, onClose }: CupomModalProps) {
  const portalContainer = useAdminPortalContainer();
  const criar = useCriarCupomAdmin();
  const atualizar = useAtualizarCupomAdmin();
  const excluir = useExcluirCupomAdmin();
  const { data: categorias } = useCategoriasAdmin();
  const { data: produtos } = useProdutosAdmin({});

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    setError,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: DEFAULTS });

  useEffect(() => {
    if (!aberto) return;
    if (cupom) {
      reset({
        nome: cupom.nome,
        codigo: cupom.codigo,
        descricao: cupom.descricao,
        tipo_desconto: cupom.tipo_desconto,
        valor: Number(cupom.valor),
        valor_minimo_pedido: Number(cupom.valor_minimo_pedido),
        limite_uso_total: cupom.limite_uso_total ?? "",
        limite_uso_por_cliente: cupom.limite_uso_por_cliente,
        valido_de: paraDatetimeLocal(cupom.valido_de),
        valido_ate: paraDatetimeLocal(cupom.valido_ate),
        ativo: cupom.ativo,
        aplicacao: cupom.aplicacao,
        categorias: cupom.categorias,
        produtos: cupom.produtos,
        publico_alvo: cupom.publico_alvo,
        restringir_tipo_atendimento: cupom.restringir_tipo_atendimento ?? "",
      });
    } else {
      reset(DEFAULTS);
    }
  }, [aberto, cupom, reset]);

  const tipoDesconto = watch("tipo_desconto");
  const aplicacao = watch("aplicacao");
  const categoriasSelecionadas = watch("categorias");
  const produtosSelecionados = watch("produtos");
  const salvando = criar.isPending || atualizar.isPending;

  function alternarSelecao(campo: "categorias" | "produtos", id: number) {
    const atual = watch(campo);
    setValue(campo, atual.includes(id) ? atual.filter((v) => v !== id) : [...atual, id], { shouldDirty: true });
  }

  async function onSubmit(data: FormData) {
    const payload = {
      ...data,
      valor: String(data.valor),
      valor_minimo_pedido: String(data.valor_minimo_pedido),
      limite_uso_total: data.limite_uso_total === "" ? null : Number(data.limite_uso_total),
      restringir_tipo_atendimento: data.restringir_tipo_atendimento === "" ? null : data.restringir_tipo_atendimento,
      valido_de: new Date(data.valido_de).toISOString(),
      valido_ate: new Date(data.valido_ate).toISOString(),
    };
    try {
      if (cupom) {
        await atualizar.mutateAsync({ id: cupom.id, payload });
      } else {
        await criar.mutateAsync(payload);
      }
      onClose();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? String(error.message) : "Erro ao salvar cupom." });
    }
  }

  async function onExcluir() {
    if (!cupom) return;
    try {
      await excluir.mutateAsync(cupom.id);
      onClose();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? String(error.message) : "Erro ao excluir cupom." });
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={(open) => !open && onClose()}>
      <DialogContent container={portalContainer} className="max-w-2xl bg-admin-surface text-admin-foreground">
        <DialogTitle className="text-admin-foreground">{cupom ? "Editar Cupom" : "Novo Cupom"}</DialogTitle>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 flex max-h-[75vh] flex-col gap-4 overflow-y-auto pr-1">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="field-cupom-modal-1">Nome</label>
              <input id="field-cupom-modal-1" {...register("nome")} className={inputClass} placeholder="Ex: Black Friday 20%" />
            </div>
            <div>
              <label className={labelClass} htmlFor="field-cupom-modal-2">Código</label>
              <input id="field-cupom-modal-2"
                {...register("codigo")}
                onChange={(e) => setValue("codigo", e.target.value.toUpperCase(), { shouldDirty: true })}
                value={watch("codigo")}
                className={cn(inputClass, "uppercase")}
                placeholder="BLACKFRIDAY20"
              />
              {errors.codigo && <p className="mt-1 text-xs text-red-500">{errors.codigo.message}</p>}
            </div>
          </div>

          <div>
            <label className={labelClass} htmlFor="field-cupom-modal-3">Descrição</label>
            <input id="field-cupom-modal-3" {...register("descricao")} className={inputClass} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className={labelClass} htmlFor="field-cupom-modal-4">Tipo</label>
              <select id="field-cupom-modal-4" {...register("tipo_desconto")} className={inputClass}>
                <option value="percentual">Porcentagem</option>
                <option value="valor_fixo">Valor Fixo</option>
                <option value="frete_gratis">Frete Grátis</option>
              </select>
            </div>
            {tipoDesconto !== "frete_gratis" && (
              <div>
                <label className={labelClass} htmlFor="field-cupom-modal-5">{tipoDesconto === "percentual" ? "Valor (%)" : "Valor (R$)"}</label>
                <input id="field-cupom-modal-5" {...register("valor")} type="number" step="0.01" min={0} className={inputClass} />
              </div>
            )}
            <div>
              <label className={labelClass} htmlFor="field-cupom-modal-6">Valor Mínimo da Compra</label>
              <input id="field-cupom-modal-6" {...register("valor_minimo_pedido")} type="number" step="0.01" min={0} className={inputClass} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="field-cupom-modal-7">Quantidade Máxima de Utilizações (vazio = ilimitado)</label>
              <input id="field-cupom-modal-7" {...register("limite_uso_total")} type="number" min={1} className={inputClass} />
            </div>
            <div>
              <label className={labelClass} htmlFor="field-cupom-modal-8">Limite por Cliente</label>
              <input id="field-cupom-modal-8" {...register("limite_uso_por_cliente")} type="number" min={1} className={inputClass} />
            </div>
          </div>

          {cupom && (
            <p className="text-xs text-admin-muted-foreground">Utilizado {cupom.usos_realizados} vez(es) até agora.</p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="field-cupom-modal-9">Data Inicial</label>
              <input id="field-cupom-modal-9" {...register("valido_de")} type="datetime-local" className={inputClass} />
              {errors.valido_de && <p className="mt-1 text-xs text-red-500">{errors.valido_de.message}</p>}
            </div>
            <div>
              <label className={labelClass} htmlFor="field-cupom-modal-10">Data Final</label>
              <input id="field-cupom-modal-10" {...register("valido_ate")} type="datetime-local" className={inputClass} />
              {errors.valido_ate && <p className="mt-1 text-xs text-red-500">{errors.valido_ate.message}</p>}
            </div>
          </div>

          <div className="rounded-xl border border-admin-border p-3">
            <label className={labelClass}>Aplicar para</label>
            <div className="flex gap-1 rounded-lg bg-admin-muted p-1">
              {(["todos", "categorias", "produtos"] as const).map((valor) => (
                <button
                  key={valor}
                  type="button"
                  onClick={() => setValue("aplicacao", valor, { shouldDirty: true })}
                  className={cn(
                    "flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                    aplicacao === valor ? "bg-admin-surface text-admin-foreground shadow-sm" : "text-admin-muted-foreground"
                  )}
                >
                  {valor === "todos" ? "Todos os produtos" : valor === "categorias" ? "Categorias" : "Produtos"}
                </button>
              ))}
            </div>

            {aplicacao === "categorias" && (
              <div className="mt-3 flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
                {(categorias ?? []).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => alternarSelecao("categorias", cat.id)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                      categoriasSelecionadas.includes(cat.id)
                        ? "border-admin-primary bg-admin-primary/10 text-admin-primary"
                        : "border-admin-border text-admin-muted-foreground hover:bg-admin-muted"
                    )}
                  >
                    {cat.nome}
                  </button>
                ))}
              </div>
            )}

            {aplicacao === "produtos" && (
              <div className="mt-3 flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
                {(produtos?.results ?? []).map((prod) => (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => alternarSelecao("produtos", prod.id)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                      produtosSelecionados.includes(prod.id)
                        ? "border-admin-primary bg-admin-primary/10 text-admin-primary"
                        : "border-admin-border text-admin-muted-foreground hover:bg-admin-muted"
                    )}
                  >
                    {prod.nome}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="field-cupom-modal-11">Público-alvo</label>
              <select id="field-cupom-modal-11" {...register("publico_alvo")} className={inputClass}>
                <option value="todos">Todos os clientes</option>
                <option value="novos_clientes">Somente novos clientes</option>
                <option value="clientes_cadastrados">Somente clientes cadastrados</option>
              </select>
            </div>
            <div>
              <label className={labelClass} htmlFor="field-cupom-modal-12">Tipo de Atendimento</label>
              <select id="field-cupom-modal-12" {...register("restringir_tipo_atendimento")} className={inputClass}>
                <option value="">Qualquer um</option>
                <option value="delivery">Somente Entrega</option>
                <option value="retirada">Somente Retirada</option>
                <option value="local">Somente Consumo Local</option>
              </select>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-sm text-admin-foreground">
            <input type="checkbox" {...register("ativo")} className="h-4 w-4 rounded accent-[var(--admin-primary)]" />
            Cupom ativo
          </label>

          {errors.root && <p className="text-sm text-red-500">{errors.root.message}</p>}

          <div className="mt-1 flex items-center justify-between gap-2 border-t border-admin-border pt-4">
            {cupom ? (
              <button
                type="button"
                onClick={onExcluir}
                disabled={excluir.isPending}
                className="flex h-10 items-center rounded-lg px-4 text-sm font-semibold text-red-500 transition-colors hover:bg-red-50 disabled:opacity-60 dark:hover:bg-red-950/30"
              >
                {excluir.isPending ? "Excluindo..." : "Excluir cupom"}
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
