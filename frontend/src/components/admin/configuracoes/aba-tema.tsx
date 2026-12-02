"use client";

import { Moon, Sun, SunMoon } from "lucide-react";
import { useState } from "react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { SucessoToast, useSucessoToast } from "@/components/admin/shared/sucesso-toast";
import { ApiError } from "@/lib/api-client";
import { useAtualizarConfiguracaoLoja, useConfiguracaoLojaAdmin } from "@/lib/queries/admin-store";
import { cn } from "@/lib/utils";
import type { ConfiguracaoLoja } from "@/types/api";

const OPCOES: { valor: ConfiguracaoLoja["tema_padrao"]; label: string; descricao: string; icon: typeof Sun }[] = [
  { valor: "claro", label: "Claro", descricao: "Tema claro fixo para todos os visitantes por padrão.", icon: Sun },
  { valor: "escuro", label: "Escuro", descricao: "Tema escuro fixo para todos os visitantes por padrão.", icon: Moon },
  { valor: "automatico", label: "Automático", descricao: "Segue a preferência do sistema operacional do visitante.", icon: SunMoon },
];

export function AbaTema() {
  const { data: config, isLoading } = useConfiguracaoLojaAdmin();
  const atualizar = useAtualizarConfiguracaoLoja();
  const { mensagem, mostrar } = useSucessoToast();
  const [erro, setErro] = useState<string | null>(null);

  async function selecionar(tema: ConfiguracaoLoja["tema_padrao"]) {
    setErro(null);
    try {
      await atualizar.mutateAsync({ tema_padrao: tema });
      mostrar("Configurações atualizadas com sucesso.");
    } catch (error) {
      setErro(error instanceof ApiError ? String(error.message) : "Erro ao salvar.");
    }
  }

  if (isLoading || !config) {
    return <AdminSkeleton className="h-52 w-full rounded-2xl" />;
  }

  return (
    <DashboardCard interativo={false}>
      <DashboardCardHeader titulo="Tema Padrão do Sistema" />
      <p className="mb-4 text-xs text-admin-muted-foreground">
        Este é o tema padrão exibido para quem visita o site pela primeira vez. Cada cliente pode alterar o próprio
        tema sem afetar este padrão da empresa.
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {OPCOES.map((opcao) => {
          const ativo = config.tema_padrao === opcao.valor;
          return (
            <button
              key={opcao.valor}
              type="button"
              disabled={atualizar.isPending}
              onClick={() => selecionar(opcao.valor)}
              className={cn(
                "flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-colors disabled:opacity-60",
                ativo ? "border-admin-primary bg-admin-primary/10" : "border-admin-border hover:bg-admin-muted"
              )}
            >
              <opcao.icon className={cn("h-6 w-6", ativo ? "text-admin-primary" : "text-admin-muted-foreground")} />
              <span className={cn("font-semibold", ativo ? "text-admin-primary" : "text-admin-foreground")}>
                {opcao.label}
                {ativo && " (ativo)"}
              </span>
              <span className="text-xs text-admin-muted-foreground">{opcao.descricao}</span>
            </button>
          );
        })}
      </div>

      {erro && <p className="mt-3 text-sm text-red-500">{erro}</p>}
      <SucessoToast mensagem={mensagem} />
    </DashboardCard>
  );
}
