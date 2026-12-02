"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAdminPortalContainer } from "@/components/admin/use-admin-portal-container";
import { exportarRelatorioCsv, exportarRelatorioPdf, exportarRelatorioXlsx } from "./relatorio-export";

interface BotaoExportarProps {
  titulo: string;
  colunas: string[];
  linhas: (string | number)[][];
}

export function BotaoExportar({ titulo, colunas, linhas }: BotaoExportarProps) {
  const portalContainer = useAdminPortalContainer();
  const [exportando, setExportando] = useState(false);

  async function onExportar(formato: "csv" | "xlsx" | "pdf") {
    setExportando(true);
    try {
      if (formato === "csv") exportarRelatorioCsv(titulo, colunas, linhas);
      else if (formato === "xlsx") await exportarRelatorioXlsx(titulo, colunas, linhas);
      else await exportarRelatorioPdf(titulo, colunas, linhas);
    } finally {
      setExportando(false);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          disabled={exportando || linhas.length === 0}
          className="flex h-9 items-center gap-2 rounded-lg border border-admin-border bg-admin-surface px-3 text-xs font-semibold text-admin-foreground transition-colors hover:bg-admin-muted disabled:opacity-60"
        >
          <Download className="h-3.5 w-3.5" />
          {exportando ? "Exportando..." : "Exportar"}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent container={portalContainer} align="end" className="w-36 bg-admin-surface">
        <DropdownMenuItem onClick={() => onExportar("csv")}>CSV</DropdownMenuItem>
        <DropdownMenuItem onClick={() => onExportar("xlsx")}>Excel</DropdownMenuItem>
        <DropdownMenuItem onClick={() => onExportar("pdf")}>PDF</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
