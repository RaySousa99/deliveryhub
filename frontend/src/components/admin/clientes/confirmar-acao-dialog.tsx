"use client";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAdminPortalContainer } from "@/components/admin/use-admin-portal-container";
import { cn } from "@/lib/utils";

interface ConfirmarAcaoDialogProps {
  aberto: boolean;
  titulo: string;
  mensagem: string;
  labelConfirmar: string;
  tom?: "perigo" | "padrao";
  confirmando?: boolean;
  onConfirmar: () => void;
  onClose: () => void;
}

export function ConfirmarAcaoDialog({
  aberto,
  titulo,
  mensagem,
  labelConfirmar,
  tom = "padrao",
  confirmando = false,
  onConfirmar,
  onClose,
}: ConfirmarAcaoDialogProps) {
  const portalContainer = useAdminPortalContainer();

  return (
    <Dialog open={aberto} onOpenChange={(open) => !open && onClose()}>
      <DialogContent container={portalContainer} className="max-w-sm bg-admin-surface text-center text-admin-foreground">
        <DialogTitle className="text-admin-foreground">{titulo}</DialogTitle>
        <p className="mt-1 text-sm text-admin-muted-foreground">{mensagem}</p>

        <div className="mt-5 flex justify-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 items-center rounded-lg border border-admin-border px-4 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={confirmando}
            onClick={onConfirmar}
            className={cn(
              "flex h-10 items-center rounded-lg px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60",
              tom === "perigo" ? "bg-red-500" : "bg-admin-primary"
            )}
          >
            {confirmando ? "Aguarde..." : labelConfirmar}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
