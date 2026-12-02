"use client";

import type { ReactNode } from "react";
import { useAdminUiStore } from "@/store/admin-ui";
import { cn } from "@/lib/utils";

interface ConfiguracoesFormShellProps {
  dirty: boolean;
  salvando: boolean;
  onSalvar: () => void;
  onDescartar: () => void;
  children: ReactNode;
}

/** Barra fixa "Salvar Alterações", reaproveitada por toda aba de Configurações que é um
 * formulário — só aparece quando há mudanças não salvas (formState.isDirty do
 * React Hook Form do chamador). */
export function ConfiguracoesFormShell({ dirty, salvando, onSalvar, onDescartar, children }: ConfiguracoesFormShellProps) {
  const sidebarCollapsed = useAdminUiStore((s) => s.sidebarCollapsed);

  return (
    <div className={cn("flex flex-col gap-5", dirty && "pb-20")}>
      {children}

      {dirty && (
        <div
          className={cn(
            "fixed inset-x-0 bottom-0 z-30 border-t border-admin-border bg-admin-surface/95 px-4 py-3 shadow-lg backdrop-blur transition-all duration-200",
            sidebarCollapsed ? "md:left-[72px]" : "md:left-64"
          )}
        >
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-admin-muted-foreground">Você tem alterações não salvas.</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onDescartar}
                disabled={salvando}
                className="flex h-10 items-center rounded-lg border border-admin-border px-4 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted disabled:opacity-60"
              >
                Descartar
              </button>
              <button
                type="button"
                onClick={onSalvar}
                disabled={salvando}
                className="flex h-10 items-center rounded-lg bg-admin-primary px-4 text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {salvando ? "Salvando..." : "Salvar Alterações"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
