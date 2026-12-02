import { useConfiguracaoLoja, useHorarios } from "@/lib/queries/store";
import type { HorarioFuncionamento } from "@/types/api";

export function formatarJanelas(horario: HorarioFuncionamento | undefined) {
  if (!horario || horario.fechado || !horario.janelas.length) return "Fechado";
  return [...horario.janelas].sort((a, b) => a.abre_em.localeCompare(b.abre_em)).map((j) => `${j.abre_em.slice(0, 5)} - ${j.fecha_em.slice(0, 5)}`).join(", ");
}

export interface ProximaAbertura { hoje: boolean; diaLabel: string; hora: string }

export function useLojaAberta() {
  const { data: horarios, isLoading: carregandoHorarios } = useHorarios();
  const { data: config, isLoading: carregandoConfig } = useConfiguracaoLoja();
  const funcionamento = config?.funcionamento;
  const diaHoje = funcionamento?.dia_semana ?? ((new Date().getDay() + 6) % 7);
  return {
    carregando: carregandoHorarios || carregandoConfig,
    aberta: funcionamento?.aberta ?? config?.aberta_agora ?? false,
    horarioHoje: horarios?.find((h) => h.dia_semana === diaHoje),
    horarios,
    proximaAbertura: funcionamento?.proxima_abertura ?? null,
    fechaEm: funcionamento?.fecha_as ?? null,
  };
}
