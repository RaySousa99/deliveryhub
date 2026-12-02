export const STATUS_LABEL: Record<string, string> = {
  recebido: "Recebido",
  confirmado: "Confirmado",
  preparando: "Preparando",
  pronto: "Pronto",
  saiu_entrega: "Saiu para entrega",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

export const STATUS_COR: Record<string, string> = {
  recebido: "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400",
  confirmado: "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400",
  preparando: "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400",
  pronto: "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400",
  saiu_entrega: "bg-primary/10 text-primary",
  entregue: "bg-green-50 text-green-600 dark:bg-green-950/40 dark:text-green-400",
  cancelado: "bg-red-50 text-red-500 dark:bg-red-950/40 dark:text-red-400",
};

export const TIPO_ATENDIMENTO_LABEL: Record<string, string> = {
  delivery: "Entrega",
  retirada: "Retirar no Local",
  local: "Consumir no Local",
};

export function formatarDataHora(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatarHora(date: Date) {
  return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export function calcularJanelaEstimativa(criadoEm: string, tempoEstimadoMinutos: number) {
  const base = new Date(criadoEm).getTime();
  return {
    inicio: new Date(base + tempoEstimadoMinutos * 60_000),
    fim: new Date(base + (tempoEstimadoMinutos + 15) * 60_000),
  };
}

export const ORDEM_STATUS = ["recebido", "confirmado", "preparando", "pronto", "saiu_entrega", "entregue"] as const;

export function passosDoPedido(tipoAtendimento: string): readonly (typeof ORDEM_STATUS)[number][] {
  return tipoAtendimento === "delivery" ? ORDEM_STATUS : ORDEM_STATUS.filter((s) => s !== "saiu_entrega");
}
