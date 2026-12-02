"use client";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useMe } from "@/lib/queries/auth";
import { useMarcarBoasVindasVisto } from "@/lib/queries/customers";

export function WelcomeModal() {
  const { data: me } = useMe();
  const marcarVisto = useMarcarBoasVindasVisto();

  const open = Boolean(me && me.boas_vindas_exibido === false);

  function fechar() {
    marcarVisto.mutate();
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && fechar()}>
      <DialogContent className="max-w-sm text-center">
        <div className="mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-4xl">🎉</div>
        <DialogTitle>Seja Bem-vindo!</DialogTitle>
        <p className="text-sm text-muted-foreground">
          Que bom ter você por aqui, {me?.nome.split(" ")[0]}. Agora você pode acompanhar seus pedidos, salvar endereços e finalizar
          suas compras ainda mais rápido.
        </p>
        <Button className="mt-2 w-full rounded-full" onClick={fechar}>
          Começar a pedir
        </Button>
      </DialogContent>
    </Dialog>
  );
}
