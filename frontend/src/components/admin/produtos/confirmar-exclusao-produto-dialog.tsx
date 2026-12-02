"use client";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAdminPortalContainer } from "@/components/admin/use-admin-portal-container";

interface ConfirmarExclusaoProdutoDialogProps {
  nome: string | null;
  excluindo: boolean;
  onConfirmar: () => void;
  onClose: () => void;
}

export function ConfirmarExclusaoProdutoDialog({ nome, excluindo, onConfirmar, onClose }: ConfirmarExclusaoProdutoDialogProps) {
  const portalContainer = useAdminPortalContainer();

  return (
    <Dialog open={!!nome} onOpenChange={(open) => !open && onClose()}>
      <DialogContent container={portalContainer} className="max-w-sm bg-admin-surface text-center text-admin-foreground">
        <DialogTitle className="text-admin-foreground">Deseja realmente excluir este produto?</DialogTitle>
        <p className="mt-1 text-sm text-admin-muted-foreground">
          {nome && <span className="font-semibold text-admin-foreground">&ldquo;{nome}&rdquo;</span>} Esta ação não poderá ser
          desfeita.
        </p>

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
            disabled={excluindo}
            onClick={onConfirmar}
            className="flex h-10 items-center rounded-lg bg-red-500 px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {excluindo ? "Excluindo..." : "Excluir"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
