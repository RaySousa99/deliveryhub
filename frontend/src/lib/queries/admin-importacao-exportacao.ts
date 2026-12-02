import { useMutation } from "@tanstack/react-query";
import { ApiError } from "@/lib/api-client";
import type { FormatoImportExport, RelatorioImportacao, TipoEntidadeImportExport } from "@/types/admin-configuracoes";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";
const BASE = "/admin/importacao-exportacao";

const EXTENSAO: Record<FormatoImportExport, string> = { json: "json", csv: "csv", excel: "xlsx" };

export function useExportarEntidade() {
  return useMutation({
    mutationFn: async ({ tipo, formato }: { tipo: TipoEntidadeImportExport; formato: FormatoImportExport }) => {
      const resposta = await fetch(`${API_URL}${BASE}/exportar/?tipo=${tipo}&formato=${formato}`, { credentials: "include" });
      if (!resposta.ok) throw new ApiError(resposta.status, await resposta.json().catch(() => null));
      const blob = await resposta.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${tipo}.${EXTENSAO[formato]}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    },
  });
}

export function useImportarEntidade() {
  return useMutation({
    mutationFn: async ({ tipo, arquivo }: { tipo: TipoEntidadeImportExport; arquivo: File }) => {
      const form = new FormData();
      form.append("arquivo", arquivo);
      const resposta = await fetch(`${API_URL}${BASE}/importar/?tipo=${tipo}`, {
        method: "POST",
        credentials: "include",
        body: form,
      });
      const dados = await resposta.json();
      if (!resposta.ok) throw new ApiError(resposta.status, dados);
      return dados as RelatorioImportacao;
    },
  });
}
