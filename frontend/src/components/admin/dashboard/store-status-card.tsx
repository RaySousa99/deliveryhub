"use client";

import { Clock, MapPin, Timer, Wallet } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { useAdminPortalContainer } from "@/components/admin/use-admin-portal-container";
import { useAlterarStatusLoja } from "@/lib/queries/admin-store";
import { useAreasEntrega } from "@/lib/queries/delivery";
import { useConfiguracaoLoja } from "@/lib/queries/store";
import { formatarJanelas, useLojaAberta } from "@/lib/store-hours";
import { cn, formatCurrency } from "@/lib/utils";
import { DashboardCard, DashboardCardHeader } from "./dashboard-card";

const OPCOES: { valor: boolean | null; label: string; descricao: string }[] = [
  { valor: true, label: "Forçar Aberta", descricao: "Aceita pedidos mesmo fora do horário cadastrado." },
  { valor: false, label: "Forçar Fechada", descricao: "Bloqueia novos pedidos até você reabrir manualmente." },
  { valor: null, label: "Seguir Horário de Funcionamento", descricao: "Volta a abrir/fechar automaticamente pelo horário cadastrado." },
];

export function StoreStatusCard() {
  const { carregando, aberta, horarioHoje, proximaAbertura } = useLojaAberta();
  const { data: config } = useConfiguracaoLoja();
  const { data: areas } = useAreasEntrega();
  const area = areas?.[0];
  const [dialogAberto, setDialogAberto] = useState(false);
  const portalContainer = useAdminPortalContainer();
  const alterarStatus = useAlterarStatusLoja();

  const statusManual = config?.status_manual ?? null;

  async function onSelecionar(valor: boolean | null) {
    await alterarStatus.mutateAsync(valor);
    setDialogAberto(false);
  }

  return (
    <DashboardCard interativo={false}>
      <DashboardCardHeader titulo="Status da Loja" />

      {carregando ? (
        <AdminSkeleton className="h-40 w-full rounded-xl" />
      ) : (
        <div className="flex flex-col gap-3">
          <div
            className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold ${
              aberta
                ? "bg-green-500/10 text-green-700 dark:text-green-400"
                : "bg-red-500/10 text-red-500"
            }`}
          >
            <span>{aberta ? "🟢" : "🔴"}</span>
            {aberta ? "Aberta" : "Fechada"}
            {statusManual !== null && (
              <span className="rounded-full bg-black/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-admin-foreground dark:bg-white/10">
                Manual
              </span>
            )}
            {statusManual === null && <span className="rounded-full bg-black/10 px-2 py-0.5 text-[10px] font-bold text-admin-foreground dark:bg-white/10">Automático</span>}
            {!aberta && !statusManual && proximaAbertura && (
              <span className="ml-auto text-xs font-normal opacity-80">
                Reabre {proximaAbertura.hoje ? "hoje" : proximaAbertura.diaLabel.toLowerCase()} às {proximaAbertura.hora}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="flex items-center gap-2 text-admin-muted-foreground">
              <Clock className="h-4 w-4 shrink-0" />
              {horarioHoje && !horarioHoje.fechado ? formatarJanelas(horarioHoje) : "Fechado hoje"}
            </div>
            <div className="flex items-center gap-2 text-admin-muted-foreground">
              <Timer className="h-4 w-4 shrink-0" />
              {area ? `${area.tempo_estimado_minutos} min` : "—"}
            </div>
            <div className="flex items-center gap-2 text-admin-muted-foreground">
              <Wallet className="h-4 w-4 shrink-0" />
              Mín. {area ? formatCurrency(area.pedido_minimo) : "—"}
            </div>
            <div className="flex items-center gap-2 text-admin-muted-foreground">
              <MapPin className="h-4 w-4 shrink-0" />
              Taxa {area ? formatCurrency(area.taxa_entrega) : "—"}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDialogAberto(true)}
            className="mt-1 rounded-lg border border-admin-border py-2 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
          >
            Alterar Status
          </button>
        </div>
      )}

      <Dialog open={dialogAberto} onOpenChange={setDialogAberto}>
        <DialogContent container={portalContainer} className="max-w-sm bg-admin-surface text-admin-foreground">
          <DialogTitle className="text-admin-foreground">Alterar status da loja</DialogTitle>
          <p className="mt-1 text-sm text-admin-muted-foreground">
            A alteração vale imediatamente para todos os clientes navegando no site.
          </p>

          <div className="mt-4 flex flex-col gap-2">
            {OPCOES.map((opcao) => {
              const ativo = statusManual === opcao.valor;
              return (
                <button
                  key={String(opcao.valor)}
                  type="button"
                  disabled={alterarStatus.isPending}
                  onClick={() => onSelecionar(opcao.valor)}
                  className={cn(
                    "flex flex-col items-start gap-0.5 rounded-xl border p-3 text-left transition-colors disabled:opacity-60",
                    ativo
                      ? "border-admin-primary bg-admin-primary/10"
                      : "border-admin-border hover:bg-admin-muted"
                  )}
                >
                  <span className={cn("text-sm font-semibold", ativo ? "text-admin-primary" : "text-admin-foreground")}>
                    {opcao.label}
                    {ativo && " (ativo)"}
                  </span>
                  <span className="text-xs text-admin-muted-foreground">{opcao.descricao}</span>
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </DashboardCard>
  );
}
