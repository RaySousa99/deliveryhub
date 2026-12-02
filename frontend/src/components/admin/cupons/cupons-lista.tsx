"use client";

import { Plus, TicketPercent } from "lucide-react";
import { useState } from "react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { ConfirmarAcaoDialog } from "@/components/admin/clientes/confirmar-acao-dialog";
import { ApiError } from "@/lib/api-client";
import { useAtualizarCupomAdmin, useCuponsAdmin, useExcluirCupomAdmin } from "@/lib/queries/admin-promotions";
import { cn, formatCurrency } from "@/lib/utils";
import type { Cupom } from "@/types/admin-promotions";
import { CupomModal } from "./cupom-modal";

function formatarData(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function descricaoValor(cupom: Cupom) {
  if (cupom.tipo_desconto === "percentual") return `${Number(cupom.valor)}%`;
  if (cupom.tipo_desconto === "valor_fixo") return formatCurrency(cupom.valor);
  return "Frete grátis";
}

export function CuponsLista() {
  const { data, isLoading } = useCuponsAdmin();
  const atualizar = useAtualizarCupomAdmin();
  const excluir = useExcluirCupomAdmin();
  const [modalAberto, setModalAberto] = useState(false);
  const [cupomSelecionado, setCupomSelecionado] = useState<Cupom | null>(null);
  const [cupomParaExcluir, setCupomParaExcluir] = useState<Cupom | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  function abrirNovo() {
    setCupomSelecionado(null);
    setModalAberto(true);
  }

  function abrirEdicao(cupom: Cupom) {
    setCupomSelecionado(cupom);
    setModalAberto(true);
  }

  async function onToggleAtivo(cupom: Cupom) {
    setErro(null);
    try {
      await atualizar.mutateAsync({ id: cupom.id, payload: { ativo: !cupom.ativo } });
    } catch (error) {
      setErro(error instanceof ApiError ? String(error.message) : "Erro ao atualizar cupom.");
    }
  }

  async function onExcluir() {
    if (!cupomParaExcluir) return;
    try {
      await excluir.mutateAsync(cupomParaExcluir.id);
      setCupomParaExcluir(null);
    } catch (error) {
      setErro(error instanceof ApiError ? String(error.message) : "Erro ao excluir cupom.");
    }
  }

  return (
    <DashboardCard interativo={false}>
      <DashboardCardHeader
        titulo="Cupons"
        acao={
          <button
            type="button"
            onClick={abrirNovo}
            className="flex h-9 items-center gap-2 rounded-lg bg-admin-primary px-3 text-xs font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" />
            Novo Cupom
          </button>
        }
      />

      {erro && <p className="mb-3 text-sm text-red-500">{erro}</p>}

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <AdminSkeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : !data || data.results.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <TicketPercent className="h-8 w-8 text-admin-muted-foreground" />
          <p className="text-sm text-admin-muted-foreground">Nenhum cupom cadastrado ainda.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-admin-border text-left text-xs text-admin-muted-foreground">
                <th className="pb-2 font-semibold">Código</th>
                <th className="pb-2 font-semibold">Nome</th>
                <th className="pb-2 font-semibold">Desconto</th>
                <th className="pb-2 text-right font-semibold">Usos</th>
                <th className="pb-2 font-semibold">Validade</th>
                <th className="pb-2 text-right font-semibold">Status</th>
                <th className="pb-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-admin-border">
              {data.results.map((cupom) => (
                <tr key={cupom.id} className="cursor-pointer hover:bg-admin-muted" onClick={() => abrirEdicao(cupom)}>
                  <td className="py-2.5 font-mono font-semibold text-admin-foreground">{cupom.codigo}</td>
                  <td className="py-2.5 text-admin-muted-foreground">{cupom.nome || "—"}</td>
                  <td className="py-2.5 font-medium text-admin-foreground">{descricaoValor(cupom)}</td>
                  <td className="py-2.5 text-right text-admin-muted-foreground">
                    {cupom.usos_realizados}
                    {cupom.limite_uso_total ? ` / ${cupom.limite_uso_total}` : ""}
                  </td>
                  <td className="py-2.5 text-admin-muted-foreground">
                    {formatarData(cupom.valido_de)} – {formatarData(cupom.valido_ate)}
                  </td>
                  <td className="py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => onToggleAtivo(cupom)}
                      disabled={atualizar.isPending}
                      className={cn(
                        "relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60",
                        cupom.ativo ? "bg-admin-primary" : "bg-admin-muted"
                      )}
                      aria-label={cupom.ativo ? "Desativar" : "Ativar"}
                    >
                      <span
                        className={cn(
                          "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
                          cupom.ativo ? "translate-x-5" : "translate-x-0.5"
                        )}
                      />
                    </button>
                  </td>
                  <td className="py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => setCupomParaExcluir(cupom)}
                      className="text-xs font-semibold text-red-500 hover:underline"
                    >
                      Excluir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <CupomModal cupom={cupomSelecionado} aberto={modalAberto} onClose={() => setModalAberto(false)} />
      <ConfirmarAcaoDialog
        aberto={!!cupomParaExcluir}
        titulo="Excluir cupom"
        mensagem={`Tem certeza que deseja excluir o cupom "${cupomParaExcluir?.codigo}"? Essa ação não pode ser desfeita.`}
        labelConfirmar="Excluir"
        tom="perigo"
        confirmando={excluir.isPending}
        onConfirmar={onExcluir}
        onClose={() => setCupomParaExcluir(null)}
      />
    </DashboardCard>
  );
}
