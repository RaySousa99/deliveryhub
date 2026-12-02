"use client";

import { AlertCircle, Download, Upload } from "lucide-react";
import { useState } from "react";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { ApiError } from "@/lib/api-client";
import { useExportarEntidade, useImportarEntidade } from "@/lib/queries/admin-importacao-exportacao";
import { cn } from "@/lib/utils";
import type { FormatoImportExport, RelatorioImportacao, TipoEntidadeImportExport } from "@/types/admin-configuracoes";

const ENTIDADES_EXPORTAVEIS: { valor: TipoEntidadeImportExport; label: string }[] = [
  { valor: "produtos", label: "Produtos" },
  { valor: "categorias", label: "Categorias" },
  { valor: "clientes", label: "Clientes" },
  { valor: "pedidos", label: "Pedidos" },
  { valor: "configuracoes", label: "Configurações" },
];

const ENTIDADES_IMPORTAVEIS = ENTIDADES_EXPORTAVEIS.filter((e) => e.valor !== "pedidos");

const FORMATOS: { valor: FormatoImportExport; label: string }[] = [
  { valor: "json", label: "JSON" },
  { valor: "csv", label: "CSV" },
  { valor: "excel", label: "Excel" },
];

export function AbaImportarExportar() {
  const exportar = useExportarEntidade();
  const importar = useImportarEntidade();

  const [tipoExport, setTipoExport] = useState<TipoEntidadeImportExport>("produtos");
  const [formatoExport, setFormatoExport] = useState<FormatoImportExport>("json");
  const [erroExport, setErroExport] = useState<string | null>(null);

  const [tipoImport, setTipoImport] = useState<TipoEntidadeImportExport>("produtos");
  const [arquivoImport, setArquivoImport] = useState<File | null>(null);
  const [relatorio, setRelatorio] = useState<RelatorioImportacao | null>(null);
  const [erroImport, setErroImport] = useState<string | null>(null);

  async function onExportar() {
    setErroExport(null);
    try {
      await exportar.mutateAsync({ tipo: tipoExport, formato: formatoExport });
    } catch (error) {
      setErroExport(error instanceof ApiError ? String(error.message) : "Erro ao exportar.");
    }
  }

  async function onImportar() {
    if (!arquivoImport) {
      setErroImport("Selecione um arquivo.");
      return;
    }
    setErroImport(null);
    setRelatorio(null);
    try {
      const resultado = await importar.mutateAsync({ tipo: tipoImport, arquivo: arquivoImport });
      setRelatorio(resultado);
    } catch (error) {
      setErroImport(error instanceof ApiError ? String(error.message) : "Erro ao importar.");
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <DashboardCard interativo={false}>
        <DashboardCardHeader titulo="Exportar" />
        <div className="flex flex-col gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground">Entidade</label>
            <div className="flex flex-wrap gap-1 rounded-lg bg-admin-muted p-1">
              {ENTIDADES_EXPORTAVEIS.map((ent) => (
                <button
                  key={ent.valor}
                  type="button"
                  onClick={() => setTipoExport(ent.valor)}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                    tipoExport === ent.valor ? "bg-admin-surface text-admin-foreground shadow-sm" : "text-admin-muted-foreground"
                  )}
                >
                  {ent.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground">Formato</label>
            <div className="flex gap-1 rounded-lg bg-admin-muted p-1">
              {FORMATOS.map((f) => (
                <button
                  key={f.valor}
                  type="button"
                  onClick={() => setFormatoExport(f.valor)}
                  className={cn(
                    "flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                    formatoExport === f.valor ? "bg-admin-surface text-admin-foreground shadow-sm" : "text-admin-muted-foreground"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {erroExport && <p className="text-sm text-red-500">{erroExport}</p>}

          <button
            type="button"
            onClick={onExportar}
            disabled={exportar.isPending}
            className="flex h-10 w-fit items-center gap-2 rounded-lg bg-admin-primary px-4 text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            {exportar.isPending ? "Exportando..." : "Exportar"}
          </button>
        </div>
      </DashboardCard>

      <DashboardCard interativo={false}>
        <DashboardCardHeader titulo="Importar" />
        <p className="mb-4 text-xs text-admin-muted-foreground">
          Pedidos não são importáveis — apenas exportáveis, para não criar histórico financeiro a partir de um arquivo.
        </p>
        <div className="flex flex-col gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground">Entidade</label>
            <div className="flex flex-wrap gap-1 rounded-lg bg-admin-muted p-1">
              {ENTIDADES_IMPORTAVEIS.map((ent) => (
                <button
                  key={ent.valor}
                  type="button"
                  onClick={() => setTipoImport(ent.valor)}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                    tipoImport === ent.valor ? "bg-admin-surface text-admin-foreground shadow-sm" : "text-admin-muted-foreground"
                  )}
                >
                  {ent.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-aba-importar-exportar-1">Arquivo (JSON, CSV ou Excel)</label>
            <input id="field-aba-importar-exportar-1"
              type="file"
              accept=".json,.csv,.xlsx,.xls"
              onChange={(e) => {
                setArquivoImport(e.target.files?.[0] ?? null);
                setRelatorio(null);
              }}
              className="block w-full text-sm text-admin-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-admin-muted file:px-3 file:py-2 file:text-xs file:font-semibold"
            />
          </div>

          {erroImport && <p className="text-sm text-red-500">{erroImport}</p>}

          <button
            type="button"
            onClick={onImportar}
            disabled={importar.isPending || !arquivoImport}
            className="flex h-10 w-fit items-center gap-2 rounded-lg border border-admin-border px-4 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted disabled:opacity-60"
          >
            <Upload className="h-4 w-4" />
            {importar.isPending ? "Importando..." : "Importar"}
          </button>

          {relatorio && (
            <div className="rounded-xl border border-admin-border p-3">
              <div className="flex gap-4 text-sm">
                <span className="text-green-600 dark:text-green-400">{relatorio.criados} criados</span>
                <span className="text-admin-foreground">{relatorio.atualizados} atualizados</span>
                <span className={relatorio.erros.length > 0 ? "text-red-500" : "text-admin-muted-foreground"}>
                  {relatorio.erros.length} erros
                </span>
              </div>
              {relatorio.erros.length > 0 && (
                <div className="mt-2 flex flex-col gap-1">
                  {relatorio.erros.map((erro, i) => (
                    <p key={i} className="flex items-start gap-1.5 text-xs text-red-500">
                      <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
                      Linha {erro.linha}: {erro.mensagem}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </DashboardCard>
    </div>
  );
}
