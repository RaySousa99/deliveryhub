"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAdminPortalContainer } from "@/components/admin/use-admin-portal-container";
import { ApiError } from "@/lib/api-client";
import { useFecharCaixa, useFechamentoPreview } from "@/lib/queries/admin-financeiro";
import { formatCurrency } from "@/lib/utils";

const inputClass =
  "h-10 w-full rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";

function hojeISO() {
  return new Date().toISOString().slice(0, 10);
}

interface FechamentoCaixaModalProps {
  aberto: boolean;
  onClose: () => void;
}

export function FechamentoCaixaModal({ aberto, onClose }: FechamentoCaixaModalProps) {
  const portalContainer = useAdminPortalContainer();
  const [data, setData] = useState(hojeISO());
  const [saldoInicial, setSaldoInicial] = useState("");
  const [saldoFinalInformado, setSaldoFinalInformado] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  const { data: preview } = useFechamentoPreview(aberto ? data : null);
  const fecharCaixa = useFecharCaixa();

  useEffect(() => {
    if (!aberto) return;
    setData(hojeISO());
    setSaldoInicial("");
    setSaldoFinalInformado("");
    setErro(null);
  }, [aberto]);

  const entradas = preview?.entradas ?? 0;
  const saidas = preview?.saidas ?? 0;
  const saldoFinalCalculado = (Number(saldoInicial) || 0) + entradas - saidas;
  const diferenca = saldoFinalInformado ? Number(saldoFinalInformado) - saldoFinalCalculado : null;

  async function onConfirmar() {
    if (!saldoInicial || !saldoFinalInformado) {
      setErro("Preencha o saldo inicial e o saldo final contado.");
      return;
    }
    try {
      await fecharCaixa.mutateAsync({ data, saldo_inicial: saldoInicial, saldo_final_informado: saldoFinalInformado });
      onClose();
    } catch (error) {
      setErro(error instanceof ApiError ? String(error.message) : "Erro ao fechar o caixa.");
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={(open) => !open && onClose()}>
      <DialogContent container={portalContainer} className="max-w-md bg-admin-surface text-admin-foreground">
        <DialogTitle className="text-admin-foreground">Fechamento de Caixa</DialogTitle>

        <div className="mt-4 flex flex-col gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-fechamento-caixa-modal-1">Data</label>
            <input id="field-fechamento-caixa-modal-1" type="date" value={data} onChange={(e) => setData(e.target.value)} className={inputClass} />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-fechamento-caixa-modal-2">Saldo Inicial</label>
            <input id="field-fechamento-caixa-modal-2"
              type="number"
              step="0.01"
              value={saldoInicial}
              onChange={(e) => setSaldoInicial(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="rounded-xl bg-admin-muted/50 p-3 text-sm">
            <div className="flex justify-between text-admin-muted-foreground">
              <span>Entradas (calculado)</span>
              <span className="font-semibold text-admin-foreground">{formatCurrency(entradas)}</span>
            </div>
            <div className="flex justify-between text-admin-muted-foreground">
              <span>Saídas (calculado)</span>
              <span className="font-semibold text-admin-foreground">{formatCurrency(saidas)}</span>
            </div>
            <div className="mt-1 flex justify-between border-t border-admin-border pt-1.5 font-bold text-admin-foreground">
              <span>Saldo Final Esperado</span>
              <span>{formatCurrency(saldoFinalCalculado)}</span>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-fechamento-caixa-modal-3">Saldo Final Contado</label>
            <input id="field-fechamento-caixa-modal-3"
              type="number"
              step="0.01"
              value={saldoFinalInformado}
              onChange={(e) => setSaldoFinalInformado(e.target.value)}
              className={inputClass}
            />
          </div>

          {diferenca !== null && (
            <p className={diferenca === 0 ? "text-sm text-admin-muted-foreground" : "text-sm font-semibold text-red-500"}>
              Diferença: {formatCurrency(diferenca)} {diferenca === 0 ? "(caixa batendo)" : diferenca > 0 ? "(sobra)" : "(falta)"}
            </p>
          )}

          {erro && <p className="text-sm text-red-500">{erro}</p>}

          <div className="mt-1 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 items-center rounded-lg border border-admin-border px-4 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={fecharCaixa.isPending}
              onClick={onConfirmar}
              className="flex h-10 items-center rounded-lg bg-admin-primary px-4 text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {fecharCaixa.isPending ? "Fechando..." : "Fechar Caixa"}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
