"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { useDashboardSistema } from "@/lib/queries/admin-dashboard";
import { cn } from "@/lib/utils";

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11px] uppercase tracking-wide text-admin-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-admin-foreground">{children}</span>
    </div>
  );
}

function dataHora(iso: string | null | undefined) {
  return iso ? new Date(iso).toLocaleString("pt-BR", {dateStyle:"short",timeStyle:"short"}) : "Nenhum registro";
}

export function SystemInfoCard() {
  const { data, isLoading } = useDashboardSistema();

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-admin-border bg-admin-surface p-4">
        <AdminSkeleton className="h-10 w-full" />
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-admin-border bg-admin-surface p-4">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <Item label="Versão">DeliveryHub {data ? `v${data.versao}` : "—"}</Item>
        <Item label="Banco de Dados">
          <span
            className={cn(
              "flex items-center gap-1.5",
              data?.banco_de_dados_conectado ? "text-green-700 dark:text-green-400" : "text-red-600"
            )}
          >
            {data?.banco_de_dados_conectado ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
            {data?.banco_de_dados_conectado ? "Conectado" : "Indisponível"}
          </span>
        </Item>
        <Item label="Status da API">
          <span
            className={cn("flex items-center gap-1.5", data?.api_online ? "text-green-700 dark:text-green-400" : "text-red-600")}
          >
            {data?.api_online ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
            {data?.api_online ? "Online" : "Offline"}
          </span>
        </Item>
        <Item label="Último Backup">{dataHora(data?.ultimo_backup)}</Item>
        <Item label="Última Atualização">{dataHora(data?.ultima_atualizacao)}</Item>
        <Item label="Espaço em Disco">{data?.espaco_em_disco ?? "Ainda não configurado"}</Item>
      </div>
    </div>
  );
}
