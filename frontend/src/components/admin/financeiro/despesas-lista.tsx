"use client";

import { Receipt } from "lucide-react";
import { useState } from "react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { ConfirmarAcaoDialog } from "@/components/admin/clientes/confirmar-acao-dialog";
import { useDespesas, useExcluirDespesa } from "@/lib/queries/admin-financeiro";
import type { Despesa, DespesasFiltrosAdmin } from "@/types/admin-financeiro";
import { DespesaCard } from "./despesa-card";
import { DespesaFormModal } from "./despesa-form-modal";
import { DespesasFiltros } from "./despesas-filtros";

export function DespesasLista() {
  const [filtros, setFiltros] = useState<DespesasFiltrosAdmin>({});
  const [modalAberto, setModalAberto] = useState(false);
  const [despesaEditando, setDespesaEditando] = useState<Despesa | null>(null);
  const [despesaParaExcluir, setDespesaParaExcluir] = useState<Despesa | null>(null);

  const { data, isLoading } = useDespesas(filtros);
  const excluir = useExcluirDespesa();

  function onNovaDespesa() {
    setDespesaEditando(null);
    setModalAberto(true);
  }

  function onEditar(despesa: Despesa) {
    setDespesaEditando(despesa);
    setModalAberto(true);
  }

  async function onConfirmarExclusao() {
    if (!despesaParaExcluir) return;
    await excluir.mutateAsync(despesaParaExcluir.id);
    setDespesaParaExcluir(null);
  }

  const despesas = data?.results ?? [];

  return (
    <div className="flex flex-col gap-4">
      <DespesasFiltros filtros={filtros} onChange={setFiltros} onNovaDespesa={onNovaDespesa} />

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <AdminSkeleton key={i} className="h-44 w-full rounded-2xl" />
          ))}
        </div>
      ) : despesas.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-admin-border py-16 text-center">
          <Receipt className="h-10 w-10 text-admin-muted-foreground" />
          <p className="text-sm text-admin-muted-foreground">Nenhuma despesa cadastrada ainda.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {despesas.map((despesa) => (
            <DespesaCard
              key={despesa.id}
              despesa={despesa}
              onEditar={() => onEditar(despesa)}
              onExcluir={() => setDespesaParaExcluir(despesa)}
            />
          ))}
        </div>
      )}

      <DespesaFormModal despesa={despesaEditando} aberto={modalAberto} onClose={() => setModalAberto(false)} />

      <ConfirmarAcaoDialog
        aberto={!!despesaParaExcluir}
        titulo="Excluir despesa?"
        mensagem={`Deseja realmente excluir "${despesaParaExcluir?.nome}"? Esta ação não poderá ser desfeita.`}
        labelConfirmar="Excluir"
        tom="perigo"
        confirmando={excluir.isPending}
        onConfirmar={onConfirmarExclusao}
        onClose={() => setDespesaParaExcluir(null)}
      />
    </div>
  );
}
