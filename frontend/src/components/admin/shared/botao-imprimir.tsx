"use client";

import { Printer } from "lucide-react";

export function BotaoImprimir() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="flex h-9 items-center gap-2 rounded-lg border border-admin-border bg-admin-surface px-3 text-xs font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
    >
      <Printer className="h-3.5 w-3.5" />
      Imprimir
    </button>
  );
}
