import { cn } from "@/lib/utils";

export const STATUS_LABEL: Record<string, string> = {
  recebido: "Recebido",
  confirmado: "Confirmado",
  preparando: "Em Preparo",
  pronto: "Pronto",
  saiu_entrega: "Saiu para Entrega",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

const STATUS_COR: Record<string, string> = {
  recebido: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  confirmado: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  preparando: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  pronto: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  saiu_entrega: "bg-admin-primary/10 text-admin-primary",
  entregue: "bg-green-500/10 text-green-600 dark:text-green-400",
  cancelado: "bg-red-500/10 text-red-500",
};

export const TIPO_ATENDIMENTO_LABEL: Record<string, string> = {
  delivery: "Entrega",
  retirada: "Retirada",
  local: "Local",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold",
        STATUS_COR[status] ?? "bg-admin-muted text-admin-muted-foreground"
      )}
    >
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}
