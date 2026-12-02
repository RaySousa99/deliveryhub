"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { useInfoSistema } from "@/lib/queries/admin-store";
import { cn } from "@/lib/utils";

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[11px] uppercase tracking-wide text-admin-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-admin-foreground">{children}</span>
    </div>
  );
}

function formatarDataHora(iso: string | null) {
  return iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "Ainda não configurado";
}

export function AbaSistema() {
  const { data, isLoading, error } = useInfoSistema();

  if (isLoading) return <AdminSkeleton className="h-40 w-full rounded-2xl" />;
  if (error) return <p role="alert" className="text-sm text-red-500">Não foi possível consultar as informações do sistema.</p>;

  return (
    <DashboardCard interativo={false}>
      <DashboardCardHeader titulo="Informações do Sistema" />
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
        <Item label="Versão">DeliveryHub {data ? `v${data.versao}` : "—"}</Item>
        <Item label="Banco de Dados">
          <span className={cn("flex items-center gap-1.5", data?.banco_de_dados_conectado ? "text-green-600 dark:text-green-400" : "text-red-500")}>
            {data?.banco_de_dados_conectado ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
            {data?.banco_de_dados_conectado ? "Conectado" : "Indisponível"}
          </span>
        </Item>
        <Item label="Status da API">
          <span className={cn("flex items-center gap-1.5", data?.api_online ? "text-green-600 dark:text-green-400" : "text-red-500")}>
            {data?.api_online ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
            {data?.api_online ? "Online" : "Offline"}
          </span>
        </Item>
        <Item label="Último Backup">{formatarDataHora(data?.ultimo_backup ?? null)}</Item>
        <Item label="Última Atualização">{formatarDataHora(data?.ultima_atualizacao ?? null)}</Item>
        <Item label="Espaço em Disco">{data?.espaco_em_disco ?? "Não foi possível consultar"}</Item>
      </div>
      {data?.disco && <div className="mt-5"><div role="progressbar" aria-label="Espaço utilizado no disco" aria-valuemin={0} aria-valuemax={100} aria-valuenow={data.disco.percentual_usado} className="h-2 overflow-hidden rounded-full bg-admin-muted"><div className={cn("h-full", data.disco.percentual_usado >= 90 ? "bg-red-500" : "bg-admin-primary")} style={{width:`${data.disco.percentual_usado}%`}} /></div><p className="mt-2 text-xs text-admin-muted-foreground">Espaço do volume do servidor onde os backups são armazenados, incluindo outros arquivos desse volume.</p></div>}
    </DashboardCard>
  );
}
