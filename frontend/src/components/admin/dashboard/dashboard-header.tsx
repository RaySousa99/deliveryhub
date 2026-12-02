"use client";

import Link from "next/link";
import { Plus, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { useAdminMe } from "@/lib/queries/admin-auth";
import { useAtualizarDashboard } from "@/lib/queries/admin-dashboard";
import { cn } from "@/lib/utils";

function saudacao(hora: number) {
  if (hora < 12) return "Bom dia";
  if (hora < 18) return "Boa tarde";
  return "Boa noite";
}

export function DashboardHeader() {
  const { data: me } = useAdminMe();
  const atualizarDashboard = useAtualizarDashboard();
  const [agora, setAgora] = useState<Date | null>(null);
  const [atualizando, setAtualizando] = useState(false);

  useEffect(() => {
    setAgora(new Date());
    const intervalo = setInterval(() => setAgora(new Date()), 1000);
    return () => clearInterval(intervalo);
  }, []);

  async function onAtualizar() {
    setAtualizando(true);
    await atualizarDashboard();
    setTimeout(() => setAtualizando(false), 500);
  }

  const dataFormatada = agora
    ? agora.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })
    : "";
  const dataCapitalizada = dataFormatada.charAt(0).toUpperCase() + dataFormatada.slice(1);
  const horaFormatada = agora ? agora.toLocaleTimeString("pt-BR") : "--:--:--";

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-admin-foreground">Dashboard</h1>
        <p className="mt-1 text-sm text-admin-muted-foreground">
          {saudacao(agora?.getHours() ?? 12)}, {me?.nome?.split(" ")[0] ?? "Administrador"}.
          {agora && <span className="hidden sm:inline"> Hoje é {dataCapitalizada}.</span>}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <div className="hidden flex-col items-end text-right sm:flex">
          <span className="text-sm font-semibold text-admin-foreground">{dataCapitalizada}</span>
          <span className="font-mono text-xs text-admin-muted-foreground">{horaFormatada}</span>
        </div>

        <button
          type="button"
          onClick={onAtualizar}
          className="flex h-10 items-center gap-2 rounded-lg border border-admin-border bg-admin-surface px-3.5 text-sm font-medium text-admin-foreground transition-colors hover:bg-admin-muted"
        >
          <RefreshCw className={cn("h-4 w-4", atualizando && "animate-spin")} />
          <span className="hidden sm:inline">Atualizar Dados</span>
        </button>

        <Link
          href="/admin/pedidos"
          className="flex h-10 items-center gap-2 rounded-lg bg-admin-primary px-3.5 text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Novo Pedido</span>
        </Link>
      </div>
    </div>
  );
}
