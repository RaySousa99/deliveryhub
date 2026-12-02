"use client";

import { Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { ConfiguracoesFormShell } from "@/components/admin/shared/configuracoes-form-shell";
import { SucessoToast, useSucessoToast } from "@/components/admin/shared/sucesso-toast";
import { ApiError } from "@/lib/api-client";
import { useHorariosAdmin, useSalvarHorarios, useAlterarStatusLoja } from "@/lib/queries/admin-store";
import { useConfiguracaoLoja } from "@/lib/queries/store";
import { cn } from "@/lib/utils";
import type { HorarioFuncionamentoInput, JanelaHorarioInput } from "@/types/admin-configuracoes";
import type { HorarioFuncionamento } from "@/types/api";

const DIAS_LABEL = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];

function paraInput(horarios: HorarioFuncionamento[]): HorarioFuncionamentoInput[] {
  return DIAS_LABEL.map((_, dia) => {
    const h = horarios.find((item) => item.dia_semana === dia);
    return { dia_semana: dia, fechado: h?.fechado ?? true, janelas: (h?.janelas ?? []).map((j, i) => ({ abre_em: j.abre_em.slice(0, 5), fecha_em: j.fecha_em.slice(0, 5), ordem: i })) };
  });
}

export function AbaHorario() {
  const { data: horarios, isLoading } = useHorariosAdmin();
  const salvar = useSalvarHorarios();
  const alterarStatus = useAlterarStatusLoja();
  const { data: config } = useConfiguracaoLoja();
  const [diasSelecionados, setDiasSelecionados] = useState<number[]>([]);
  const [abreEm, setAbreEm] = useState("08:00");
  const [fechaEm, setFechaEm] = useState("18:00");
  const { mensagem, mostrar } = useSucessoToast();
  const [estado, setEstado] = useState<HorarioFuncionamentoInput[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (horarios) setEstado(paraInput(horarios));
  }, [horarios]);

  if (isLoading || !estado) {
    return (
      <div className="flex flex-col gap-3">
        {Array.from({ length: 7 }).map((_, i) => (
          <AdminSkeleton key={i} className="h-16 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  const dirty = horarios ? JSON.stringify(estado) !== JSON.stringify(paraInput(horarios)) : false;

  function atualizarDia(dia: number, mudanca: Partial<HorarioFuncionamentoInput>) {
    setEstado((atual) => atual!.map((h) => (h.dia_semana === dia ? { ...h, ...mudanca } : h)));
  }

  function adicionarJanela(dia: number) {
    setEstado((atual) =>
      atual!.map((h) =>
        h.dia_semana === dia
          ? { ...h, janelas: [...h.janelas, { abre_em: "08:00", fecha_em: "18:00", ordem: h.janelas.length }] }
          : h
      )
    );
  }

  function removerJanela(dia: number, indice: number) {
    setEstado((atual) =>
      atual!.map((h) => (h.dia_semana === dia ? { ...h, janelas: h.janelas.filter((_, i) => i !== indice) } : h))
    );
  }

  function atualizarJanela(dia: number, indice: number, mudanca: Partial<JanelaHorarioInput>) {
    setEstado((atual) =>
      atual!.map((h) =>
        h.dia_semana === dia
          ? { ...h, janelas: h.janelas.map((j, i) => (i === indice ? { ...j, ...mudanca } : j)) }
          : h
      )
    );
  }

  async function onSalvar() {
    if (!estado) return;
    setErro(null);
    try {
      await salvar.mutateAsync(estado);
      mostrar("Configurações atualizadas com sucesso.");
    } catch (error) {
      setErro(error instanceof ApiError ? String(error.message) : "Erro ao salvar horários.");
    }
  }

  function onDescartar() {
    if (horarios) setEstado(paraInput(horarios));
  }

  function aplicarHorario() {
    if (!diasSelecionados.length || !abreEm || !fechaEm || abreEm === fechaEm) {
      setErro("Selecione os dias e informe horários diferentes de abertura e fechamento.");
      return;
    }
    setErro(null);
    setEstado((atual) => atual!.map((dia) => {
      if (!diasSelecionados.includes(dia.dia_semana)) return dia;
      const janelas = dia.fechado ? [] : dia.janelas;
      return { ...dia, fechado: false, janelas: janelas.some((j) => j.abre_em === abreEm && j.fecha_em === fechaEm) ? janelas : [...janelas, { abre_em: abreEm, fecha_em: fechaEm, ordem: janelas.length }] };
    }));
  }

  return (
    <ConfiguracoesFormShell dirty={dirty} salvando={salvar.isPending} onSalvar={onSalvar} onDescartar={onDescartar}>
      <DashboardCard interativo={false}>
        <DashboardCardHeader titulo="Horário de Funcionamento" />
        <p className="mb-4 text-xs text-admin-muted-foreground">
          Cadastre um ou mais intervalos por dia (ex: 08:00–12:00 e 14:00–22:00, para pausa no meio do dia). Isso
          controla automaticamente o status &ldquo;aberto/fechado&rdquo; mostrado na página inicial.
        </p>
        <div className="mb-5 rounded-xl border border-admin-border p-4">
          <p className="mb-3 text-sm font-semibold">Adicionar horário a vários dias</p>
          <div className="mb-3 flex flex-wrap gap-3">
            {DIAS_LABEL.map((nome, indice) => <label key={nome} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={diasSelecionados.includes(indice)} onChange={(e) => setDiasSelecionados((atual) => e.target.checked ? [...atual, indice] : atual.filter((dia) => dia !== indice))} />{nome}</label>)}
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-xs">Abre às<input aria-label="Abertura para os dias selecionados" type="time" value={abreEm} onChange={(e) => setAbreEm(e.target.value)} className="mt-1 block rounded-lg border bg-admin-surface p-2" /></label>
            <label className="text-xs">Fecha às<input aria-label="Fechamento para os dias selecionados" type="time" value={fechaEm} onChange={(e) => setFechaEm(e.target.value)} className="mt-1 block rounded-lg border bg-admin-surface p-2" /></label>
            <button type="button" onClick={aplicarHorario} className="rounded-lg bg-admin-primary px-3 py-2 text-sm font-semibold text-admin-primary-foreground">Adicionar aos dias selecionados</button>
          </div>
          <p className="mt-2 text-xs text-admin-muted-foreground">Você pode cadastrar pausas e horários que terminam na madrugada. Depois, clique em Salvar.</p>
        </div>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-admin-muted p-3 text-sm">
          <p>{config?.status_manual === null ? "Status da Loja: automático pelos horários cadastrados." : "Status da Loja: controle manual ativo. Os horários não substituem essa escolha."}</p>
          {config?.status_manual !== null && <button type="button" disabled={alterarStatus.isPending} className="rounded-lg border border-admin-border px-3 py-2 font-semibold" onClick={async () => { try { await alterarStatus.mutateAsync(null); mostrar("Modo automático ativado."); } catch { setErro("Não foi possível ativar o modo automático."); } }}>Usar horários automaticamente</button>}
        </div>

        <div className="flex flex-col divide-y divide-admin-border">
          {estado.map((dia) => (
            <div key={dia.dia_semana} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
              <div className="flex items-center justify-between gap-3">
                <label className="flex shrink-0 items-center gap-2 font-semibold text-admin-foreground"><input aria-label={`Funciona na ${DIAS_LABEL[dia.dia_semana]}`} type="checkbox" checked={!dia.fechado} onChange={(e) => atualizarDia(dia.dia_semana, { fechado: !e.target.checked, janelas: e.target.checked && !dia.janelas.length ? [{ abre_em: "08:00", fecha_em: "18:00", ordem: 0 }] : dia.janelas })} />{DIAS_LABEL[dia.dia_semana]}</label>

                <div className="flex flex-1 items-center justify-end gap-2">
                  <div className="flex gap-1 rounded-lg bg-admin-muted p-1">
                    <button
                      type="button"
                      onClick={() => atualizarDia(dia.dia_semana, { fechado: false })}
                      className={cn(
                        "rounded-md px-3 py-1 text-xs font-semibold transition-colors",
                        !dia.fechado ? "bg-admin-surface text-admin-foreground shadow-sm" : "text-admin-muted-foreground"
                      )}
                    >
                      Aberto
                    </button>
                    <button
                      type="button"
                      onClick={() => atualizarDia(dia.dia_semana, { fechado: true })}
                      className={cn(
                        "rounded-md px-3 py-1 text-xs font-semibold transition-colors",
                        dia.fechado ? "bg-admin-surface text-admin-foreground shadow-sm" : "text-admin-muted-foreground"
                      )}
                    >
                      Fechado
                    </button>
                  </div>
                </div>
              </div>

              {!dia.fechado && (
                <div className="flex flex-col gap-2 pl-0 sm:pl-28">
                  {dia.janelas.map((janela, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <input
                        type="time"
                        value={janela.abre_em}
                        onChange={(e) => atualizarJanela(dia.dia_semana, i, { abre_em: e.target.value })}
                        className="h-9 rounded-lg border border-admin-border bg-admin-surface px-2 text-sm text-admin-foreground outline-none focus:border-admin-primary"
                      />
                      <span className="text-sm text-admin-muted-foreground">às</span>
                      <input
                        type="time"
                        value={janela.fecha_em}
                        onChange={(e) => atualizarJanela(dia.dia_semana, i, { fecha_em: e.target.value })}
                        className="h-9 rounded-lg border border-admin-border bg-admin-surface px-2 text-sm text-admin-foreground outline-none focus:border-admin-primary"
                      />
                      <button
                        type="button"
                        onClick={() => removerJanela(dia.dia_semana, i)}
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-red-500 transition-colors hover:bg-red-50 dark:hover:bg-red-950/30"
                        aria-label="Remover horário"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => adicionarJanela(dia.dia_semana)}
                    className="flex w-fit items-center gap-1.5 rounded-lg border border-dashed border-admin-border px-3 py-1.5 text-xs font-semibold text-admin-muted-foreground transition-colors hover:border-admin-primary hover:text-admin-primary"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Adicionar horário
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {erro && <p className="mt-3 text-sm text-red-500">{erro}</p>}
      </DashboardCard>

      <SucessoToast mensagem={mensagem} />
    </ConfiguracoesFormShell>
  );
}
