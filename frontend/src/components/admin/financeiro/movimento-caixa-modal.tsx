"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAdminPortalContainer } from "@/components/admin/use-admin-portal-container";
import { ApiError } from "@/lib/api-client";
import { useRegistrarMovimentoCaixa } from "@/lib/queries/admin-financeiro";
import type { TipoMovimentoCaixa } from "@/types/admin-financeiro";

const inputClass =
  "h-10 w-full rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";

interface MovimentoCaixaModalProps {
  tipo: TipoMovimentoCaixa | null;
  onClose: () => void;
}

export function MovimentoCaixaModal({ tipo, onClose }: MovimentoCaixaModalProps) {
  const portalContainer = useAdminPortalContainer();
  const registrar = useRegistrarMovimentoCaixa();
  const [valor, setValor] = useState("");
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  function fechar() {
    setValor("");
    setMotivo("");
    setErro(null);
    onClose();
  }

  async function onConfirmar() {
    if (!tipo) return;
    if (!valor || Number(valor) <= 0) {
      setErro("Informe um valor válido.");
      return;
    }
    if (!motivo.trim()) {
      setErro("Informe o motivo.");
      return;
    }
    try {
      await registrar.mutateAsync({ tipo, valor, motivo: motivo.trim() });
      fechar();
    } catch (error) {
      setErro(error instanceof ApiError ? String(error.message) : "Erro ao registrar movimento.");
    }
  }

  const titulo = tipo === "sangria" ? "Registrar Sangria" : "Registrar Suprimento";
  const descricao =
    tipo === "sangria" ? "Retirada de dinheiro do caixa (ex: depósito bancário)." : "Entrada de dinheiro no caixa (ex: troco inicial).";

  return (
    <Dialog open={!!tipo} onOpenChange={(open) => !open && fechar()}>
      <DialogContent container={portalContainer} className="max-w-sm bg-admin-surface text-admin-foreground">
        <DialogTitle className="text-admin-foreground">{titulo}</DialogTitle>
        <p className="mt-1 text-sm text-admin-muted-foreground">{descricao}</p>

        <div className="mt-4 flex flex-col gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-movimento-caixa-modal-1">Valor</label>
            <input id="field-movimento-caixa-modal-1" type="number" step="0.01" min="0" value={valor} onChange={(e) => setValor(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-movimento-caixa-modal-2">Motivo</label>
            <input id="field-movimento-caixa-modal-2" value={motivo} onChange={(e) => setMotivo(e.target.value)} className={inputClass} />
          </div>

          {erro && <p className="text-sm text-red-500">{erro}</p>}

          <div className="mt-1 flex justify-end gap-2">
            <button
              type="button"
              onClick={fechar}
              className="flex h-10 items-center rounded-lg border border-admin-border px-4 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={registrar.isPending}
              onClick={onConfirmar}
              className="flex h-10 items-center rounded-lg bg-admin-primary px-4 text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {registrar.isPending ? "Salvando..." : "Confirmar"}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
