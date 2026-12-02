"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useAdminMe } from "@/lib/queries/admin-auth";
import { usePedidoAdminDetalhe } from "@/lib/queries/admin-pedidos";
import { formatCurrency } from "@/lib/utils";

function formatarDataHora(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

const TIPO_LABEL: Record<string, string> = {
  delivery: "Entrega",
  retirada: "Retirada",
  local: "Consumo Local",
};

export default function ImprimirComandaPage() {
  const params = useParams<{ numero: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const larguraMm = searchParams.get("largura") === "80" ? 80 : 58;

  const { data: me, isLoading: carregandoMe } = useAdminMe();
  const { data: pedido, isLoading: carregandoPedido } = usePedidoAdminDetalhe(params.numero);

  useEffect(() => {
    if (!carregandoMe && !me) router.replace("/admin/login");
  }, [carregandoMe, me, router]);

  useEffect(() => {
    if (!pedido) return;
    const timeout = setTimeout(() => window.print(), 300);
    return () => clearTimeout(timeout);
  }, [pedido]);

  if (carregandoMe || !me) return null;

  if (carregandoPedido || !pedido) {
    return <p style={{ fontFamily: "monospace", padding: 16 }}>Carregando comanda...</p>;
  }

  const entrega = pedido.tipo_atendimento === "delivery";

  return (
    <>
      <style>{`
        @page { size: ${larguraMm}mm auto; margin: 0; }
        @media print {
          body { margin: 0; }
        }
      `}</style>
      <div
        style={{
          width: `${larguraMm}mm`,
          margin: "0 auto",
          padding: "3mm",
          fontFamily: "'Courier New', monospace",
          fontSize: larguraMm === 58 ? "10px" : "11px",
          color: "#000",
          background: "#fff",
        }}
      >
        <p style={{ textAlign: "center", fontWeight: "bold", fontSize: "1.15em" }}>PEDIDO #{pedido.numero}</p>
        <p style={{ textAlign: "center" }}>{formatarDataHora(pedido.criado_em)}</p>
        <hr />
        <p>
          <strong>Cliente:</strong> {pedido.nome_contato}
        </p>
        <p>
          <strong>Telefone:</strong> {pedido.telefone_contato}
        </p>
        <p>
          <strong>Tipo:</strong> {TIPO_LABEL[pedido.tipo_atendimento] ?? pedido.tipo_atendimento}
        </p>

        {entrega && pedido.endereco_entrega && (
          <>
            <hr />
            <p>
              <strong>Endereço:</strong>
            </p>
            <p>
              {pedido.endereco_entrega.logradouro}, {pedido.endereco_entrega.numero}
              {pedido.endereco_entrega.complemento ? ` - ${pedido.endereco_entrega.complemento}` : ""}
            </p>
            <p>
              {pedido.endereco_entrega.bairro} — {pedido.endereco_entrega.cidade}/{pedido.endereco_entrega.estado}
            </p>
            {pedido.endereco_entrega.cep && <p>CEP: {pedido.endereco_entrega.cep}</p>}
            {pedido.endereco_entrega.referencia && <p>Ref: {pedido.endereco_entrega.referencia}</p>}
          </>
        )}

        <hr />
        <p style={{ fontWeight: "bold" }}>ITENS</p>
        {pedido.itens.map((item) => (
          <div key={item.id} style={{ marginBottom: "2mm" }}>
            <p>
              {item.quantidade}x {item.nome_produto} — {formatCurrency(item.subtotal)}
            </p>
            {item.adicionais.map((adicional) => (
              <p key={adicional.nome} style={{ paddingLeft: "3mm" }}>
                + {adicional.quantidade}x {adicional.nome}
              </p>
            ))}
            {item.ingredientes_removidos.length > 0 && (
              <p style={{ paddingLeft: "3mm" }}>Sem: {item.ingredientes_removidos.join(", ")}</p>
            )}
            {item.observacao && <p style={{ paddingLeft: "3mm" }}>Obs: {item.observacao}</p>}
          </div>
        ))}

        {pedido.observacao && (
          <>
            <hr />
            <p>
              <strong>Observações:</strong> {pedido.observacao}
            </p>
          </>
        )}

        <hr />
        <p>
          <strong>Pagamento:</strong> {pedido.forma_pagamento_nome}
        </p>
        {pedido.forma_pagamento_tipo === "dinheiro" && pedido.troco_para && (
          <p>Troco para: {formatCurrency(pedido.troco_para)}</p>
        )}
        <hr />
        <p style={{ fontWeight: "bold", fontSize: "1.15em" }}>TOTAL: {formatCurrency(pedido.total)}</p>
      </div>
    </>
  );
}
