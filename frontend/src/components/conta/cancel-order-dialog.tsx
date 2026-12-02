"use client";

import { CheckCircle2, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ApiError } from "@/lib/api-client";
import { useConfiguracaoLoja } from "@/lib/queries/store";
import { useCancelarPedido } from "@/lib/queries/orders";
import { abrirWhatsapp, montarMensagemCancelamento } from "@/lib/whatsapp";
import type { Pedido } from "@/types/api";

interface CancelOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pedido: Pedido;
}

export function CancelOrderDialog({ open, onOpenChange, pedido }: CancelOrderDialogProps) {
  const { data: config } = useConfiguracaoLoja();
  const cancelarPedido = useCancelarPedido();
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [cancelado, setCancelado] = useState(false);

  useEffect(() => {
    if (open) {
      setMotivo("");
      setErro(null);
      setCancelado(false);
    }
  }, [open]);

  async function confirmarCancelamento() {
    setErro(null);
    try {
      await cancelarPedido.mutateAsync({ numero: pedido.numero, motivo });
      setCancelado(true);
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível cancelar o pedido.");
    }
  }

  function avisarLoja() {
    if (!config?.whatsapp) return;
    abrirWhatsapp(config.whatsapp, montarMensagemCancelamento(pedido));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm text-center">
        {cancelado ? (
          <>
            <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-green-50 text-green-600 dark:bg-green-950/40 dark:text-green-400">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <DialogTitle>Pedido cancelado</DialogTitle>
            <p className="text-sm text-muted-foreground">
              Seu pedido #{pedido.numero} foi cancelado. Avise a loja pelo WhatsApp para garantir que o cancelamento seja
              visto rapidamente.
            </p>
            {config?.whatsapp && (
              <Button className="mt-2 w-full rounded-full" onClick={avisarLoja}>
                Avisar a loja pelo WhatsApp
              </Button>
            )}
            <Button variant="ghost" className="mt-1 w-full" onClick={() => onOpenChange(false)}>
              Fechar
            </Button>
          </>
        ) : (
          <>
            <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-500 dark:bg-red-950/40 dark:text-red-400">
              <TriangleAlert className="h-7 w-7" />
            </div>
            <DialogTitle>Cancelar pedido?</DialogTitle>
            <p className="text-sm text-muted-foreground">
              Tem certeza que deseja cancelar o pedido #{pedido.numero}? Essa ação não pode ser desfeita.
            </p>

            <textarea
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Motivo do cancelamento (opcional)"
              rows={2}
              className="mt-3 w-full resize-none rounded-xl border bg-muted/40 p-3 text-left text-sm outline-none focus:ring-2 focus:ring-primary/30"
            />

            {erro && <p className="mt-1.5 text-xs text-red-500">{erro}</p>}

            <div className="mt-4 flex flex-col gap-2">
              <Button
                variant="destructive"
                className="w-full rounded-full"
                onClick={confirmarCancelamento}
                disabled={cancelarPedido.isPending}
              >
                {cancelarPedido.isPending ? "Cancelando..." : "Sim, cancelar pedido"}
              </Button>
              <Button variant="ghost" className="w-full" onClick={() => onOpenChange(false)}>
                Manter pedido
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
