"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useAtualizarClienteAdmin } from "@/lib/queries/admin-clientes";
import { useEtiquetasClientes } from "@/lib/queries/admin-etiquetas";
import { cn, formatCurrency } from "@/lib/utils";
import type { ClienteAdminDetalhe } from "@/types/admin-clientes";

const schema = z.object({
  nome: z.string().min(1, "Informe o nome"),
  telefone: z.string().min(1, "Informe o telefone"),
  data_nascimento: z.string().optional(),
  observacoes_internas: z.string().optional(),
  etiquetas: z.array(z.number()),
});

type FormData = z.infer<typeof schema>;

const inputClass =
  "h-10 w-full rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";

function formatarData(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function AbaPerfil({ cliente }: { cliente: ClienteAdminDetalhe }) {
  const atualizar = useAtualizarClienteAdmin();
  const { data: etiquetas } = useEtiquetasClientes();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      nome: cliente.nome,
      telefone: cliente.telefone,
      data_nascimento: cliente.data_nascimento ?? "",
      observacoes_internas: cliente.observacoes_internas,
      etiquetas: cliente.etiquetas.map((e) => e.id),
    },
  });

  useEffect(() => {
    reset({
      nome: cliente.nome,
      telefone: cliente.telefone,
      data_nascimento: cliente.data_nascimento ?? "",
      observacoes_internas: cliente.observacoes_internas,
      etiquetas: cliente.etiquetas.map((e) => e.id),
    });
  }, [cliente, reset]);

  const etiquetasSelecionadas = watch("etiquetas");

  function alternarEtiqueta(id: number) {
    const atual = etiquetasSelecionadas ?? [];
    setValue("etiquetas", atual.includes(id) ? atual.filter((e) => e !== id) : [...atual, id]);
  }

  function onSubmit(data: FormData) {
    atualizar.mutate({ id: cliente.id, payload: data });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-admin-muted/50 p-3">
          <p className="text-xs text-admin-muted-foreground">Cliente desde</p>
          <p className="font-semibold text-admin-foreground">{formatarData(cliente.criado_em)}</p>
        </div>
        <div className="rounded-xl bg-admin-muted/50 p-3">
          <p className="text-xs text-admin-muted-foreground">Última compra</p>
          <p className="font-semibold text-admin-foreground">{formatarData(cliente.ultima_compra)}</p>
        </div>
        <div className="rounded-xl bg-admin-muted/50 p-3">
          <p className="text-xs text-admin-muted-foreground">Qtd. de pedidos</p>
          <p className="font-semibold text-admin-foreground">{cliente.total_pedidos}</p>
        </div>
        <div className="rounded-xl bg-admin-muted/50 p-3">
          <p className="text-xs text-admin-muted-foreground">Valor total gasto</p>
          <p className="font-semibold text-admin-foreground">{formatCurrency(cliente.total_gasto)}</p>
        </div>
        <div className="rounded-xl bg-admin-muted/50 p-3">
          <p className="text-xs text-admin-muted-foreground">Ticket médio</p>
          <p className="font-semibold text-admin-foreground">{cliente.ticket_medio ? formatCurrency(cliente.ticket_medio) : "—"}</p>
        </div>
        <div className="rounded-xl bg-admin-muted/50 p-3">
          <p className="text-xs text-admin-muted-foreground">Maior compra</p>
          <p className="font-semibold text-admin-foreground">{cliente.maior_compra ? formatCurrency(cliente.maior_compra) : "—"}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-aba-perfil-1">Nome</label>
            <input id="field-aba-perfil-1" {...register("nome")} className={inputClass} />
            {errors.nome && <p className="mt-1 text-xs text-red-500">{errors.nome.message}</p>}
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-aba-perfil-2">Telefone</label>
            <input id="field-aba-perfil-2" {...register("telefone")} className={inputClass} />
            {errors.telefone && <p className="mt-1 text-xs text-red-500">{errors.telefone.message}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-aba-perfil-3">E-mail</label>
            <input id="field-aba-perfil-3" value={cliente.email} disabled className={`${inputClass} opacity-60`} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-aba-perfil-4">Data de nascimento</label>
            <input id="field-aba-perfil-4" {...register("data_nascimento")} type="date" className={inputClass} />
          </div>
        </div>

        {etiquetas && etiquetas.length > 0 && (
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground">Etiquetas</label>
            <div className="flex flex-wrap gap-1.5">
              {etiquetas.map((etiqueta) => {
                const selecionada = (etiquetasSelecionadas ?? []).includes(etiqueta.id);
                return (
                  <button
                    key={etiqueta.id}
                    type="button"
                    onClick={() => alternarEtiqueta(etiqueta.id)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                      selecionada ? "border-transparent text-white" : "border-admin-border text-admin-muted-foreground"
                    )}
                    style={selecionada ? { backgroundColor: etiqueta.cor || "#6366F1" } : undefined}
                  >
                    {etiqueta.nome}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground">
            Observações internas <span className="normal-case text-admin-muted-foreground/70">(visível só para a equipe)</span>
          </label>
          <textarea
            {...register("observacoes_internas")}
            rows={3}
            placeholder="Ex: Cliente prefere sem cebola. Sempre paga em dinheiro."
            className={`${inputClass} h-auto resize-none py-2`}
          />
        </div>

        <button
          type="submit"
          disabled={atualizar.isPending}
          className="self-end rounded-lg bg-admin-primary px-4 py-2 text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {atualizar.isPending ? "Salvando..." : "Salvar alterações"}
        </button>
      </form>
    </div>
  );
}
