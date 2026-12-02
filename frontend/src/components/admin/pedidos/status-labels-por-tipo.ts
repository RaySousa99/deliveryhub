type TipoAtendimento = "delivery" | "retirada" | "local";

/** Os 7 valores de Pedido.Status no backend não mudam por tipo de atendimento — só o
 * RÓTULO exibido muda (ex: "pronto" vira "Aguardando Retirada" numa retirada e "Servido"
 * num consumo local). saiu_entrega é exclusivo de delivery, então retirada/local pulam
 * direto de pronto para entregue (ver PROXIMO_STATUS em orders/services.py). */
const ROTULOS_POR_TIPO: Record<TipoAtendimento, Record<string, string>> = {
  delivery: {
    recebido: "Novo",
    confirmado: "Confirmado",
    preparando: "Em Preparo",
    pronto: "Pronto",
    saiu_entrega: "Saiu para Entrega",
    entregue: "Finalizado",
    cancelado: "Cancelado",
  },
  retirada: {
    recebido: "Novo",
    confirmado: "Confirmado",
    preparando: "Em Preparo",
    pronto: "Aguardando Retirada",
    entregue: "Retirado",
    cancelado: "Cancelado",
  },
  local: {
    recebido: "Novo",
    confirmado: "Confirmado",
    preparando: "Em Preparo",
    pronto: "Servido",
    entregue: "Finalizado",
    cancelado: "Cancelado",
  },
};

const ACAO_PROXIMO_STATUS: Record<TipoAtendimento, Partial<Record<string, string>>> = {
  delivery: {
    recebido: "Confirmar Pedido",
    confirmado: "Iniciar Preparo",
    preparando: "Marcar como Pronto",
    pronto: "Saiu para Entrega",
    saiu_entrega: "Finalizar Entrega",
  },
  retirada: {
    recebido: "Confirmar Pedido",
    confirmado: "Iniciar Preparo",
    preparando: "Aguardando Retirada",
    pronto: "Confirmar Retirada",
  },
  local: {
    recebido: "Confirmar Pedido",
    confirmado: "Iniciar Preparo",
    preparando: "Marcar como Servido",
    pronto: "Finalizar Pedido",
  },
};

export const PASSOS_POR_TIPO: Record<TipoAtendimento, string[]> = {
  delivery: ["recebido", "confirmado", "preparando", "pronto", "saiu_entrega", "entregue"],
  retirada: ["recebido", "confirmado", "preparando", "pronto", "entregue"],
  local: ["recebido", "confirmado", "preparando", "pronto", "entregue"],
};

export const TIPO_ATENDIMENTO_COR: Record<TipoAtendimento, string> = {
  delivery: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  retirada: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  local: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
};

export function rotuloStatus(status: string, tipoAtendimento: string): string {
  const tabela = ROTULOS_POR_TIPO[tipoAtendimento as TipoAtendimento];
  return tabela?.[status] ?? status;
}

export function rotuloProximaAcao(status: string, tipoAtendimento: string): string | null {
  const tabela = ACAO_PROXIMO_STATUS[tipoAtendimento as TipoAtendimento];
  return tabela?.[status] ?? null;
}
