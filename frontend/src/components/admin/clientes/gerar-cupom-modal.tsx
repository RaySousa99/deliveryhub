"use client";

import { Check, Copy, MessageCircle } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAdminPortalContainer } from "@/components/admin/use-admin-portal-container";
import { useGerarCupomCliente } from "@/lib/queries/admin-clientes";
import { abrirWhatsapp } from "@/lib/whatsapp";

const inputClass =
  "h-10 w-full rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";

interface GerarCupomModalProps {
  clienteId: number | null;
  clienteNome: string;
  clienteTelefone: string;
  onClose: () => void;
}

export function GerarCupomModal({ clienteId, clienteNome, clienteTelefone, onClose }: GerarCupomModalProps) {
  const portalContainer = useAdminPortalContainer();
  const gerarCupom = useGerarCupomCliente();
  const [percentual, setPercentual] = useState(10);
  const [validoPorDias, setValidoPorDias] = useState(7);
  const [copiado, setCopiado] = useState(false);

  function fechar() {
    gerarCupom.reset();
    setCopiado(false);
    onClose();
  }

  async function onGerar() {
    if (!clienteId) return;
    await gerarCupom.mutateAsync({ id: clienteId, percentual, validoPorDias });
  }

  function copiarCodigo() {
    if (!gerarCupom.data) return;
    navigator.clipboard.writeText(gerarCupom.data.codigo);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  function enviarWhatsapp() {
    if (!gerarCupom.data) return;
    abrirWhatsapp(
      clienteTelefone,
      `Olá ${clienteNome}! Preparamos um cupom especial pra você: *${gerarCupom.data.codigo}* (${percentual}% OFF). Válido por ${validoPorDias} dias.`
    );
  }

  return (
    <Dialog open={!!clienteId} onOpenChange={(open) => !open && fechar()}>
      <DialogContent container={portalContainer} className="max-w-sm bg-admin-surface text-admin-foreground">
        <DialogTitle className="text-admin-foreground">Gerar Cupom de Desconto</DialogTitle>

        {gerarCupom.data ? (
          <div className="mt-4 flex flex-col items-center gap-3 text-center">
            <p className="text-sm text-admin-muted-foreground">Cupom gerado com sucesso para {clienteNome}:</p>
            <p className="rounded-xl border-2 border-dashed border-admin-primary bg-admin-primary/5 px-6 py-3 text-xl font-bold tracking-wider text-admin-primary">
              {gerarCupom.data.codigo}
            </p>
            <p className="text-xs text-admin-muted-foreground">
              {percentual}% de desconto · válido até{" "}
              {new Date(gerarCupom.data.valido_ate).toLocaleDateString("pt-BR")}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={copiarCodigo}
                className="flex h-10 items-center gap-2 rounded-lg border border-admin-border px-4 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
              >
                {copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copiado ? "Copiado!" : "Copiar código"}
              </button>
              <button
                type="button"
                onClick={enviarWhatsapp}
                className="flex h-10 items-center gap-2 rounded-lg bg-green-600 px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              >
                <MessageCircle className="h-4 w-4" />
                Enviar
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-gerar-cupom-modal-1">Desconto (%)</label>
                <input id="field-gerar-cupom-modal-1"
                  type="number"
                  min={1}
                  max={100}
                  value={percentual}
                  onChange={(e) => setPercentual(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-gerar-cupom-modal-2">Válido por (dias)</label>
                <input id="field-gerar-cupom-modal-2"
                  type="number"
                  min={1}
                  value={validoPorDias}
                  onChange={(e) => setValidoPorDias(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
            </div>
            <button
              type="button"
              disabled={gerarCupom.isPending}
              onClick={onGerar}
              className="flex h-10 items-center justify-center rounded-lg bg-admin-primary text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {gerarCupom.isPending ? "Gerando..." : "Gerar Cupom"}
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
