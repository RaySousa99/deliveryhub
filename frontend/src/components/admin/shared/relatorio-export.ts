/** Exportação genérica CSV/XLSX/PDF — recebe colunas (cabeçalho) + linhas já formatadas
 * como texto, reutilizável por qualquer relatório do painel admin, sem duplicar a lógica
 * de geração de arquivo em cada módulo. */

function baixarArquivo(conteudo: BlobPart, nomeArquivo: string, tipo: string) {
  const blob = new Blob([conteudo], { type: tipo });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function escaparCsv(valor: string | number) {
  const texto = String(valor);
  return /[",\n;]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

export function exportarRelatorioCsv(titulo: string, colunas: string[], linhas: (string | number)[][]) {
  const todasLinhas = [colunas, ...linhas];
  const csv = todasLinhas.map((linha) => linha.map(escaparCsv).join(";")).join("\n");
  baixarArquivo(`﻿${csv}`, `${titulo}.csv`, "text/csv;charset=utf-8;");
}

export async function exportarRelatorioXlsx(titulo: string, colunas: string[], linhas: (string | number)[][]) {
  const { default: writeExcelFile } = await import("write-excel-file/browser");
  const blob = await writeExcelFile([colunas, ...linhas], { sheet: titulo.replace(/[\\/*?:\[\]]/g, " ").slice(0, 31) }).toBlob();
  baixarArquivo(blob, `${titulo}.xlsx`, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
}

export async function exportarRelatorioPdf(titulo: string, colunas: string[], linhas: (string | number)[][]) {
  const { default: jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");

  const doc = new jsPDF({ orientation: "landscape" });
  doc.setFontSize(14);
  doc.text(`${titulo} — DeliveryHub`, 14, 14);
  autoTable(doc, {
    startY: 20,
    head: [colunas],
    body: linhas,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [99, 102, 241] },
  });
  doc.save(`${titulo}.pdf`);
}
