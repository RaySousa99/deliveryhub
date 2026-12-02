import { formatCurrency } from "@/lib/utils";
import type { Pedido } from "@/types/api";

const SEPARADOR = "──────────────────";

const TIPO_ATENDIMENTO_LABEL: Record<string, string> = {
  delivery: "Entrega",
  retirada: "Retirar no Local",
  local: "Consumir no Local",
};

export function montarMensagemPedido(pedido: Pedido): string {
  const linhas: string[] = [];

  linhas.push(`🛒 NOVO PEDIDO #${pedido.numero}`, "");
  linhas.push("👤 Cliente:", pedido.nome_contato, "");
  linhas.push("📞 WhatsApp:", pedido.telefone_contato, "");
  linhas.push("🚚 Tipo:", TIPO_ATENDIMENTO_LABEL[pedido.tipo_atendimento] ?? pedido.tipo_atendimento, "");

  if (pedido.endereco_entrega) {
    const e = pedido.endereco_entrega;
    linhas.push(
      "📍 Endereço:",
      `${e.logradouro}, ${e.numero}${e.complemento ? ` - ${e.complemento}` : ""}`,
      e.bairro,
      `${e.cidade}/${e.estado}`,
      ""
    );
  }

  linhas.push(SEPARADOR, "");

  for (const item of pedido.itens) {
    linhas.push(item.nome_produto, "", `Qtd: ${item.quantidade}`, "");
    if (item.adicionais.length > 0) {
      linhas.push("Extras:", ...item.adicionais.map((a) => `• ${a.nome}`), "");
    }
    if (item.observacao) {
      linhas.push("Observação:", item.observacao, "");
    }
    linhas.push("Valor:", formatCurrency(item.subtotal), "", SEPARADOR, "");
  }

  linhas.push("💰 Forma de Pagamento:", pedido.forma_pagamento_nome, "");
  if (pedido.troco_para) {
    linhas.push("Troco para:", formatCurrency(pedido.troco_para), "");
  }
  linhas.push(SEPARADOR, "");

  if (pedido.tipo_atendimento === "delivery") {
    linhas.push("Frete:", formatCurrency(pedido.taxa_entrega), "");
  }
  if (Number(pedido.desconto) > 0) {
    linhas.push("Desconto:", `- ${formatCurrency(pedido.desconto)}`, "");
  }
  linhas.push("Total:", formatCurrency(pedido.total), "");

  if (pedido.observacao) {
    linhas.push("", "📝 Observações Gerais:", "", pedido.observacao, "");
  }

  linhas.push(SEPARADOR, "");
  linhas.push(
    "Pedido realizado em:",
    new Date(pedido.criado_em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }),
    ""
  );
  linhas.push("Obrigado por utilizar o DeliveryHub.");

  return linhas.join("\n");
}

export function montarMensagemCancelamento(pedido: Pedido): string {
  return [
    `❌ CANCELAMENTO DE PEDIDO #${pedido.numero}`,
    "",
    "👤 Cliente:",
    pedido.nome_contato,
    "",
    "Olá! Gostaria de confirmar que acabei de cancelar o pedido acima pelo site.",
  ].join("\n");
}

export function montarMensagemComprovante(pedido: Pedido): string {
  return [
    `Comprovante PIX — pedido #${pedido.numero}`,
    `Cliente: ${pedido.nome_contato}`,
    `Valor: ${formatCurrency(pedido.total)}`,
    "Olá! Fiz o pagamento via PIX. Vou anexar o comprovante nesta conversa para conferência.",
  ].join("\n");
}

export function abrirWhatsapp(numeroWhatsappLoja: string, mensagem: string) {
  const numero = numeroWhatsappLoja.replace(/\D/g, "");
  const url = `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`;
  window.open(url, "_blank", "noopener,noreferrer");
}
