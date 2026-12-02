"use client";

import { useEffect, useState } from "react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { SucessoToast, useSucessoToast } from "@/components/admin/shared/sucesso-toast";
import { ApiError } from "@/lib/api-client";
import {
  useAdminMe,
  useAtualizarConfiguracaoSeguranca,
  useConfiguracaoSeguranca,
  useHistoricoLoginAdmin,
} from "@/lib/queries/admin-auth";
import { MfaSettings } from "./mfa-settings";
import { cn } from "@/lib/utils";

const inputClass =
  "h-10 w-32 rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";
const labelClass = "mb-1.5 block text-xs font-semibold text-admin-muted-foreground";

function Toggle({ ativo, onClick, disabled }: { ativo: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ativo}
      aria-label="Lembrar login por padrão"
      onClick={onClick}
      disabled={disabled}
      className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60", ativo ? "bg-admin-primary" : "bg-admin-muted")}
    >
      <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform", ativo ? "translate-x-5" : "translate-x-0.5")} />
    </button>
  );
}

function formatarDataHora(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

export function AbaSeguranca() {
  const { data: config, isLoading } = useConfiguracaoSeguranca();
  const { data: me } = useAdminMe();
  const { data: historico, isLoading: carregandoHistorico } = useHistoricoLoginAdmin();
  const atualizarConfig = useAtualizarConfiguracaoSeguranca();
  const { mensagem, mostrar } = useSucessoToast();

  const [tempoSessao, setTempoSessao] = useState(30);
  const [lembrarLogin, setLembrarLogin] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (config) {
      setTempoSessao(config.tempo_sessao_minutos);
      setLembrarLogin(config.lembrar_login_padrao);
    }
  }, [config]);

  const dirty = !!config && (tempoSessao !== config.tempo_sessao_minutos || lembrarLogin !== config.lembrar_login_padrao);

  async function onSalvar() {
    setErro(null);
    try {
      await atualizarConfig.mutateAsync({ tempo_sessao_minutos: tempoSessao, lembrar_login_padrao: lembrarLogin });
      mostrar("Configurações atualizadas com sucesso.");
    } catch (error) {
      setErro(error instanceof ApiError ? String(error.message) : "Erro ao salvar.");
    }
  }


  if (isLoading || !config) return <AdminSkeleton className="h-64 w-full rounded-2xl" />;

  return (
    <div className="flex flex-col gap-5">
      <DashboardCard interativo={false}>
        <DashboardCardHeader titulo="Sessão e Login" />
        <div className="flex flex-col gap-4">
          <div>
            <label className={labelClass} htmlFor="field-aba-seguranca-1">Tempo de sessão (minutos)</label>
            <input id="field-aba-seguranca-1"
              type="number"
              min={5}
              max={1440}
              value={tempoSessao}
              onChange={(e) => setTempoSessao(Number(e.target.value))}
              className={inputClass}
            />
            <p className="mt-1 text-xs text-admin-muted-foreground">Tempo até o painel exigir login novamente.</p>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-admin-border p-3">
            <div>
              <p className="text-sm font-semibold text-admin-foreground">Lembrar login por padrão</p>
              <p className="text-xs text-admin-muted-foreground">Pré-marca a opção &ldquo;Lembrar-me&rdquo; na tela de login.</p>
            </div>
            <Toggle ativo={lembrarLogin} onClick={() => setLembrarLogin((v) => !v)} />
          </div>

          {erro && <p className="text-sm text-red-500">{erro}</p>}

          {dirty && (
            <button
              type="button"
              onClick={onSalvar}
              disabled={atualizarConfig.isPending}
              className="flex h-10 w-fit items-center rounded-lg bg-admin-primary px-4 text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {atualizarConfig.isPending ? "Salvando..." : "Salvar Alterações"}
            </button>
          )}
        </div>
      </DashboardCard>

      <DashboardCard interativo={false}>
        <DashboardCardHeader titulo="Autenticação em Dois Fatores" />
        <MfaSettings />
      </DashboardCard>

      <DashboardCard interativo={false}>
        <DashboardCardHeader titulo="Histórico de Logins" />
        {carregandoHistorico ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <AdminSkeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : !historico || historico.results.length === 0 ? (
          <p className="py-6 text-center text-sm text-admin-muted-foreground">Nenhum login registrado ainda.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-admin-border text-left text-xs text-admin-muted-foreground">
                  <th className="pb-2 font-semibold">Usuário</th>
                  <th className="pb-2 font-semibold">IP</th>
                  <th className="pb-2 font-semibold">Dispositivo</th>
                  <th className="pb-2 text-right font-semibold">Data</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-admin-border">
                {historico.results.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 font-medium text-admin-foreground">{item.usuario_nome}</td>
                    <td className="py-2.5 text-admin-muted-foreground">{item.ip ?? "—"}</td>
                    <td className="max-w-xs truncate py-2.5 text-admin-muted-foreground">{item.user_agent || "—"}</td>
                    <td className="py-2.5 text-right text-admin-muted-foreground">{formatarDataHora(item.criado_em)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DashboardCard>

      <SucessoToast mensagem={mensagem} />
    </div>
  );
}
