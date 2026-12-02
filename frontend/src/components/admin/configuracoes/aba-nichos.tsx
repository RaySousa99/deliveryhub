"use client";

import { LayoutGrid, Plus } from "lucide-react";
import { useState } from "react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { useNichosAdmin } from "@/lib/queries/admin-nichos";
import { cn } from "@/lib/utils";
import type { Nicho } from "@/types/admin-configuracoes";
import { NichoModal } from "./nicho-modal";

export function AbaNichos() {
  const { data: nichos, isLoading } = useNichosAdmin();
  const [modalAberto, setModalAberto] = useState(false);
  const [nichoSelecionado, setNichoSelecionado] = useState<Nicho | null>(null);

  function abrirNovo() {
    setNichoSelecionado(null);
    setModalAberto(true);
  }

  function abrirEdicao(nicho: Nicho) {
    setNichoSelecionado(nicho);
    setModalAberto(true);
  }

  return (
    <DashboardCard interativo={false}>
      <DashboardCardHeader
        titulo="Nichos"
        acao={
          <button
            type="button"
            onClick={abrirNovo}
            className="flex h-9 items-center gap-2 rounded-lg bg-admin-primary px-3 text-xs font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" />
            Novo Nicho
          </button>
        }
      />
      <p className="mb-4 text-xs text-admin-muted-foreground">
        Nichos são usados na criação dos produtos (ex: Hambúrguer, Pizzaria, Açaí). Selecione ou cadastre quantos
        precisar.
      </p>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <AdminSkeleton key={i} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      ) : !nichos || nichos.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <LayoutGrid className="h-8 w-8 text-admin-muted-foreground" />
          <p className="text-sm text-admin-muted-foreground">Nenhum nicho cadastrado ainda.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {nichos.map((nicho) => (
            <button
              key={nicho.id}
              type="button"
              onClick={() => abrirEdicao(nicho)}
              className="flex flex-col items-center gap-1.5 rounded-xl border border-admin-border p-3 text-center transition-colors hover:bg-admin-muted"
            >
              <span className="text-2xl">{nicho.icone || "🍽️"}</span>
              <span className="line-clamp-1 text-sm font-semibold text-admin-foreground">{nicho.nome}</span>
              <span className="text-[11px] text-admin-muted-foreground">{nicho.produtos_count} produtos</span>
              {!nicho.ativo && (
                <span className={cn("rounded-full bg-admin-muted px-2 py-0.5 text-[10px] font-bold text-admin-muted-foreground")}>
                  Inativo
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      <NichoModal nicho={nichoSelecionado} aberto={modalAberto} onClose={() => setModalAberto(false)} />
    </DashboardCard>
  );
}
