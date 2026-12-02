import { formatCurrency } from "@/lib/utils";
import type { ClienteAdminLista } from "@/types/admin-clientes";

const COLUNAS = ["Nome", "Telefone", "E-mail", "Pedidos", "Valor Gasto", "Última Compra", "Etiquetas", "Status"];

function linhaDoCliente(cliente: ClienteAdminLista): (string | number)[] {
  return [
    cliente.nome,
    cliente.telefone,
    cliente.email,
    cliente.total_pedidos,
    formatCurrency(cliente.total_gasto),
    cliente.ultima_compra ? new Date(cliente.ultima_compra).toLocaleDateString("pt-BR") : "Nunca comprou",
    cliente.etiquetas.map((e) => e.nome).join(", "),
    cliente.bloqueado ? "Bloqueado" : "Ativo",
  ];
}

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

export function exportarClientesCsv(clientes: ClienteAdminLista[]) {
  const linhas = [COLUNAS, ...clientes.map(linhaDoCliente)];
  const csv = linhas.map((linha) => linha.map(escaparCsv).join(";")).join("\n");
  baixarArquivo(`﻿${csv}`, "clientes.csv", "text/csv;charset=utf-8;");
}

export async function exportarClientesXlsx(clientes: ClienteAdminLista[]) {
  const linhas = clientes.map(linhaDoCliente);
  const { exportarRelatorioXlsx } = await import("../shared/relatorio-export");
  await exportarRelatorioXlsx("clientes", COLUNAS, linhas);
}

export async function exportarClientesPdf(clientes: ClienteAdminLista[]) {
  const { default: jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");

  const doc = new jsPDF({ orientation: "landscape" });
  doc.setFontSize(14);
  doc.text("Relatório de Clientes — DeliveryHub", 14, 14);
  autoTable(doc, {
    startY: 20,
    head: [COLUNAS],
    body: clientes.map(linhaDoCliente),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [99, 102, 241] },
  });
  doc.save("clientes.pdf");
}
