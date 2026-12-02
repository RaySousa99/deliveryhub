"use client";

import { Database, Download, RotateCcw, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { ApiError } from "@/lib/api-client";
import {
  useAtualizarConfiguracaoBackup,
  useBackups,
  useConfiguracaoBackup,
  useCriarBackup,
  urlDownloadBackup,
} from "@/lib/queries/admin-backups";
import type { ConfiguracaoBackup } from "@/types/admin-configuracoes";
import { RestaurarBackupModal } from "./restaurar-backup-modal";

function formatarTamanho(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatarDataHora(iso: string | null) {
  return iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "Nenhum registro";
}

type Agenda = Pick<ConfiguracaoBackup, "automatico_ativo" | "automatico_frequencia" | "automatico_horario" | "automatico_dia_semana" | "retencao_quantidade">;
const input = "mt-1 block h-10 w-full rounded-lg border border-admin-border bg-admin-surface px-3 text-sm";

export function AbaBackup() {
  const { data: backups, isLoading } = useBackups();
  const { data: configBackup, error: erroConfig } = useConfiguracaoBackup();
  const criarBackup = useCriarBackup();
  const atualizarConfigBackup = useAtualizarConfiguracaoBackup();
  const [modalRestaurarAberto, setModalRestaurarAberto] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [agenda, setAgenda] = useState<Agenda | null>(null);
  useEffect(() => {
    if (configBackup) setAgenda((atual) => atual ?? {automatico_ativo:configBackup.automatico_ativo, automatico_frequencia:configBackup.automatico_frequencia, automatico_horario:configBackup.automatico_horario.slice(0,5), automatico_dia_semana:configBackup.automatico_dia_semana, retencao_quantidade:configBackup.retencao_quantidade});
  }, [configBackup]);

  async function salvarAgenda() {
    if (!agenda) return;
    setErro(null); setMensagem(null);
    try { await atualizarConfigBackup.mutateAsync(agenda); setMensagem("Agendamento salvo."); }
    catch (error) { setErro(error instanceof Error ? error.message : "Não foi possível salvar o agendamento."); }
  }

  async function onCriarBackup() {
    setErro(null);
    setMensagem(null);
    try {
      await criarBackup.mutateAsync();
      setMensagem("Backup criado com sucesso.");
    } catch (error) {
      setErro(error instanceof ApiError ? String(error.message) : "Erro ao criar backup.");
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <DashboardCard interativo={false}>
        <DashboardCardHeader titulo="Backup" />
        <p className="mb-4 text-sm text-admin-muted-foreground">Cópia em ZIP dos dados, imagens e anexos do sistema. Backups JSON antigos continuam aceitos para restaurar dados. Guarde também uma cópia fora deste computador.</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onCriarBackup}
            disabled={criarBackup.isPending}
            className="flex h-10 items-center gap-2 rounded-lg bg-admin-primary px-4 text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {criarBackup.isPending ? "Criando..." : "Criar Backup Agora"}
          </button>
          <button
            type="button"
            onClick={() => setModalRestaurarAberto(true)}
            className="flex h-10 items-center gap-2 rounded-lg border border-admin-border px-4 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
          >
            <RotateCcw className="h-4 w-4" />
            Restaurar Backup
          </button>
        </div>
        {erro && <p className="mt-3 text-sm text-red-500">{erro}</p>}
        {mensagem && <p role="status" className="mt-3 text-sm text-green-600">{mensagem}</p>}
      </DashboardCard>

      <DashboardCard interativo={false}>
        <DashboardCardHeader titulo="Backup Automático" />
        <p className="mb-4 text-sm text-admin-muted-foreground">Sugestão: diariamente às 03:00, mantendo 14 cópias automáticas. Escolha um horário fora do atendimento.</p>
        {erroConfig ? <p role="alert" className="text-sm text-red-500">Não foi possível carregar a configuração de backup.</p> : !agenda ? <AdminSkeleton className="h-32 w-full" /> : <div className="flex flex-col gap-4">
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={agenda.automatico_ativo} onChange={(e) => setAgenda({...agenda,automatico_ativo:e.target.checked})} />Executar backups automaticamente</label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs">Frequência<select className={input} value={agenda.automatico_frequencia} onChange={(e) => setAgenda({...agenda,automatico_frequencia:e.target.value as Agenda["automatico_frequencia"]})}><option value="diario">Diário</option><option value="semanal">Semanal</option></select></label>
            <label className="text-xs">Horário do backup<input className={input} type="time" value={agenda.automatico_horario} onChange={(e) => setAgenda({...agenda,automatico_horario:e.target.value})} /></label>
            {agenda.automatico_frequencia === "semanal" && <label className="text-xs">Dia da semana<select className={input} value={agenda.automatico_dia_semana} onChange={(e) => setAgenda({...agenda,automatico_dia_semana:Number(e.target.value)})}>{["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"].map((dia,i) => <option key={dia} value={i}>{dia}</option>)}</select></label>}
            <label className="text-xs">Cópias automáticas a manter<input className={input} type="number" min="2" max="90" value={agenda.retencao_quantidade} onChange={(e) => setAgenda({...agenda,retencao_quantidade:Number(e.target.value)})} /></label>
          </div>
          <p className="text-xs text-admin-muted-foreground">Fuso: {configBackup?.fuso_horario}. Cópias automáticas excedentes serão removidas após um novo backup bem-sucedido. Backups manuais são preservados.</p>
          <button type="button" disabled={atualizarConfigBackup.isPending} onClick={salvarAgenda} className="w-fit rounded-lg bg-admin-primary px-4 py-2 text-sm font-semibold text-admin-primary-foreground disabled:opacity-60">{atualizarConfigBackup.isPending ? "Salvando..." : "Salvar agendamento"}</button>
        </div>}
        {configBackup && <div className="mt-4 space-y-2 rounded-xl border border-admin-border p-3 text-sm">
          <p>Rotina: <strong>{!configBackup.automatico_ativo ? "Desativada" : configBackup.agendador_online ? "Ativa" : "Sem comunicação com o agendador"}</strong></p>
          <p>Próxima execução: {configBackup.automatico_ativo ? formatarDataHora(configBackup.proxima_execucao) : "Desativada"}</p>
          <p>Último backup automático concluído: {formatarDataHora(configBackup.ultimo_sucesso)}</p>
          {configBackup.ultimo_erro && <p role="alert" className="text-red-500">{configBackup.ultimo_erro}</p>}
          <p className="text-xs text-admin-muted-foreground">O servidor precisa estar ligado. Se perder o horário, fará uma cópia quando voltar. Baixe também uma cópia para guardar fora do servidor.</p>
        </div>}
      </DashboardCard>

      <DashboardCard interativo={false}>
        <DashboardCardHeader titulo="Histórico de Backups" />
        {isLoading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <AdminSkeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : !backups || backups.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <Database className="h-8 w-8 text-admin-muted-foreground" />
            <p className="text-sm text-admin-muted-foreground">Nenhum backup criado ainda.</p>
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-admin-border">
            {backups.map((backup) => (
              <div key={backup.id} className="flex items-center justify-between gap-3 py-2.5">
                <div>
                  <p className="text-sm font-medium text-admin-foreground">{formatarDataHora(backup.criado_em)}</p>
                  <p className="text-xs text-admin-muted-foreground">
                    {backup.tipo === "manual" ? "Manual" : "Automático"} · {formatarTamanho(backup.tamanho_bytes)}
                    {backup.criado_por_nome && ` · ${backup.criado_por_nome}`}
                  </p>
                </div>
                {backup.expirado_em ? <span className="text-xs text-admin-muted-foreground">Removido pela retenção</span> : <a
                  href={urlDownloadBackup(backup.id)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-9 items-center gap-1.5 rounded-lg border border-admin-border px-3 text-xs font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
                >
                  <Download className="h-3.5 w-3.5" />
                  Baixar
                </a>}
              </div>
            ))}
          </div>
        )}
      </DashboardCard>

      <RestaurarBackupModal aberto={modalRestaurarAberto} onClose={() => setModalRestaurarAberto(false)} />
    </div>
  );
}
