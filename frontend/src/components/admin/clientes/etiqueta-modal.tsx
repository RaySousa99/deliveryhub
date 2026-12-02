"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAdminPortalContainer } from "@/components/admin/use-admin-portal-container";
import {
  useCriarEtiquetaCliente,
  useEtiquetasClientes,
  useExcluirEtiquetaCliente,
} from "@/lib/queries/admin-etiquetas";

const inputClass =
  "h-10 rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";

interface EtiquetaModalProps {
  aberto: boolean;
  onClose: () => void;
}

export function EtiquetaModal({ aberto, onClose }: EtiquetaModalProps) {
  const portalContainer = useAdminPortalContainer();
  const { data: etiquetas } = useEtiquetasClientes();
  const criar = useCriarEtiquetaCliente();
  const excluir = useExcluirEtiquetaCliente();
  const [nome, setNome] = useState("");
  const [cor, setCor] = useState("#6366F1");

  async function onCriar(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return;
    await criar.mutateAsync({ nome: nome.trim(), cor });
    setNome("");
  }

  return (
    <Dialog open={aberto} onOpenChange={(open) => !open && onClose()}>
      <DialogContent container={portalContainer} className="max-w-md bg-admin-surface text-admin-foreground">
        <DialogTitle className="text-admin-foreground">Etiquetas de Clientes</DialogTitle>

        <form onSubmit={onCriar} className="mt-4 flex items-center gap-2">
          <input
            type="color"
            value={cor}
            onChange={(e) => setCor(e.target.value)}
            className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-admin-border bg-admin-surface"
          />
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Ex: VIP, Cliente Ouro..."
            className={`${inputClass} flex-1`}
          />
          <button
            type="submit"
            disabled={criar.isPending || !nome.trim()}
            className="flex h-10 shrink-0 items-center rounded-lg bg-admin-primary px-3.5 text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            Criar
          </button>
        </form>

        <div className="mt-4 flex max-h-64 flex-col gap-1.5 overflow-y-auto">
          {!etiquetas || etiquetas.length === 0 ? (
            <p className="py-4 text-center text-sm text-admin-muted-foreground">Nenhuma etiqueta criada ainda.</p>
          ) : (
            etiquetas.map((etiqueta) => (
              <div key={etiqueta.id} className="flex items-center justify-between rounded-lg border border-admin-border px-3 py-2">
                <span
                  className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                  style={{ backgroundColor: `${etiqueta.cor || "#6366F1"}1A`, color: etiqueta.cor || "#6366F1" }}
                >
                  {etiqueta.nome}
                </span>
                <button
                  type="button"
                  onClick={() => excluir.mutate(etiqueta.id)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-red-500 transition-colors hover:bg-red-50 dark:hover:bg-red-950/30"
                  aria-label={`Excluir etiqueta ${etiqueta.nome}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
