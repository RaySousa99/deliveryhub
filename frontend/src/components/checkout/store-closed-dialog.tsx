"use client";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { ProximaAbertura } from "@/lib/store-hours";

interface StoreClosedDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  proximaAbertura: ProximaAbertura | null;
}

export function StoreClosedDialog({ open, onOpenChange, proximaAbertura }: StoreClosedDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm text-center">
        <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-3xl dark:bg-red-950/40">
          🔴
        </div>
        <DialogTitle>Estamos fechados no momento</DialogTitle>
        <p className="text-sm text-muted-foreground">
          Não estamos aceitando pedidos agora, mas seu carrinho continua salvo.
          {proximaAbertura &&
            ` Voltaremos ${proximaAbertura.hoje ? "hoje" : proximaAbertura.diaLabel.toLowerCase()} às ${proximaAbertura.hora}.`}
        </p>
        <Button className="mt-2 w-full rounded-full" onClick={() => onOpenChange(false)}>
          Entendi
        </Button>
      </DialogContent>
    </Dialog>
  );
}
