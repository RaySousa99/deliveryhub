"use client";

import { AlertTriangle } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAdminPortalContainer } from "@/components/admin/use-admin-portal-container";
import { ApiError } from "@/lib/api-client";
import { useRestaurarBackup } from "@/lib/queries/admin-backups";

const FRASE_CONFIRMACAO = "RESTAURAR BACKUP";

interface RestaurarBackupModalProps {
  aberto: boolean;
  onClose: () => void;
}

export function RestaurarBackupModal({ aberto, onClose }: RestaurarBackupModalProps) {
  const portalContainer = useAdminPortalContainer();
  const restaurar = useRestaurarBackup();
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [confirmacao, setConfirmacao] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);

  function fechar() {
    setArquivo(null);
    setConfirmacao("");
    setErro(null);
    setSucesso(false);
    onClose();
  }

  async function onRestaurar() {
    if (!arquivo) {
      setErro("Selecione o arquivo de backup (.zip ou .json).");
      return;
    }
    setErro(null);
    try {
      await restaurar.mutateAsync({ arquivo, confirmacao });
      setSucesso(true);
    } catch (error) {
      setErro(error instanceof ApiError ? String(error.message) : "Erro ao restaurar backup.");
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={(open) => !open && fechar()}>
      <DialogContent container={portalContainer} className="max-w-md bg-admin-surface text-admin-foreground">
        <DialogTitle className="flex items-center gap-2 text-admin-foreground">
          <AlertTriangle className="h-5 w-5 text-red-500" />
          Restaurar Backup
        </DialogTitle>

        {sucesso ? (
          <div className="mt-4 flex flex-col gap-3">
            <p className="text-sm text-green-600 dark:text-green-400">Backup restaurado com sucesso.</p>
            <button
              type="button"
              onClick={fechar}
              className="flex h-10 w-fit items-center rounded-lg bg-admin-primary px-4 text-sm font-semibold text-admin-primary-foreground hover:opacity-90"
            >
              Fechar
            </button>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-3">
            <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">
              Isso vai <strong>reaplicar os dados e os arquivos do backup</strong> no sistema. Registros e arquivos adicionais criados depois do backup são preservados. Essa ação não pode
              ser desfeita, exceto restaurando outro backup depois. Recomendado criar um backup do estado atual antes de continuar.
            </p>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-restaurar-backup-modal-1">Arquivo de Backup (.zip ou .json)</label>
              <input id="field-restaurar-backup-modal-1"
                type="file"
                accept=".zip,.json,application/zip,application/json"
                onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
                className="block w-full text-sm text-admin-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-admin-muted file:px-3 file:py-2 file:text-xs file:font-semibold"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground">
                Digite <span className="font-mono text-red-500">{FRASE_CONFIRMACAO}</span> para confirmar
              </label>
              <input
                value={confirmacao}
                onChange={(e) => setConfirmacao(e.target.value)}
                className="h-10 w-full rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-red-500"
              />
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
                onClick={onRestaurar}
                disabled={restaurar.isPending || confirmacao !== FRASE_CONFIRMACAO || !arquivo}
                className="flex h-10 items-center rounded-lg bg-red-500 px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {restaurar.isPending ? "Restaurando..." : "Restaurar Backup"}
              </button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
