"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Check, Copy, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderStatusTimeline } from "@/components/site/order-status-timeline";
import { useAreasEntrega } from "@/lib/queries/delivery";
import { usePedido } from "@/lib/queries/orders";
import { useConfiguracaoLoja } from "@/lib/queries/store";
import { TIPO_ATENDIMENTO_LABEL, calcularJanelaEstimativa, formatarHora } from "@/lib/pedido-labels";
import { cn, formatCurrency } from "@/lib/utils";
import { abrirWhatsapp, montarMensagemPedido, montarMensagemComprovante } from "@/lib/whatsapp";

const STATUS_TERMINAIS = new Set(["entregue", "cancelado"]);

export default function PedidoConfirmadoPage() {
  const params = useParams<{ numero: string }>();
  const { data: pedido, isLoading, refetch, isFetching } = usePedido(params.numero);
  const { data: config } = useConfiguracaoLoja();
  const { data: areas } = useAreasEntrega();
  const [copiado, setCopiado] = useState(false);
  const [erroCopia, setErroCopia] = useState<string | null>(null);

  async function copiarCodigo() {
    if (!pedido?.transacao_pix) return;
    try {
      await navigator.clipboard.writeText(pedido.transacao_pix.copia_e_cola);
      setErroCopia(null);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setErroCopia("Não foi possível copiar automaticamente. Selecione e copie o código abaixo.");
    }
  }

  function enviarWhatsapp() {
    if (!pedido || !config?.whatsapp) return;
    abrirWhatsapp(config.whatsapp, montarMensagemPedido(pedido));
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (!pedido) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-2xl font-bold">Pedido não encontrado</h1>
        <Button asChild className="rounded-full">
          <Link href="/">Voltar ao cardápio</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <div className="rounded-2xl border bg-surface p-6 text-center shadow-soft sm:p-8">
        <p className="text-4xl">🎉</p>
        <h1 className="mt-2 text-2xl font-bold">Pedido realizado com sucesso!</h1>
        <p className="mt-1 text-sm text-muted-foreground">Obrigado pela preferência.</p>

        <p className="mt-4 text-lg font-bold text-primary">Pedido Nº {pedido.numero}</p>

        {!STATUS_TERMINAIS.has(pedido.status) && areas?.[0] && (
          <p className="mt-1 text-sm text-muted-foreground">
            {(() => {
              const { inicio, fim } = calcularJanelaEstimativa(pedido.criado_em, areas[0].tempo_estimado_minutos);
              return `Previsão: ${formatarHora(inicio)} - ${formatarHora(fim)}`;
            })()}
          </p>
        )}

        <div className="mt-6 rounded-xl bg-muted p-4 text-left">
          <OrderStatusTimeline pedido={pedido} />
        </div>

        <div className="mt-4 flex flex-col gap-2 rounded-xl bg-muted p-4 text-left text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Forma de entrega</span>
            <span className="font-semibold">{TIPO_ATENDIMENTO_LABEL[pedido.tipo_atendimento]}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Forma de pagamento</span>
            <span className="font-semibold">{pedido.forma_pagamento_nome}</span>
          </div>
          <div className="flex justify-between border-t pt-2">
            <span className="text-muted-foreground">Valor total</span>
            <span className="font-bold">{formatCurrency(pedido.total)}</span>
          </div>
        </div>

        {pedido.transacao_pix && pedido.status !== "cancelado" && pedido.transacao_pix.status !== "pago" && (
          <div className="mt-6 flex flex-col items-center gap-3 rounded-xl border p-4">
            <p className="text-sm font-semibold">Pague com PIX e envie o comprovante</p>
            <p className="text-sm text-muted-foreground">Pague {formatCurrency(pedido.total)}. Depois, envie o comprovante para a loja conferir e confirmar o pedido.</p>
            {pedido.transacao_pix.nome_beneficiario && <p className="text-sm">Recebedor: <strong>{pedido.transacao_pix.nome_beneficiario}</strong></p>}
            {pedido.transacao_pix.banco && <p className="text-xs text-muted-foreground">{pedido.transacao_pix.banco}</p>}
            {pedido.transacao_pix.chave_pix && <p className="max-w-full break-all text-sm">Chave PIX: {pedido.transacao_pix.chave_pix}</p>}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`data:image/png;base64,${pedido.transacao_pix.qr_code_base64}`}
              alt="QR Code PIX"
              className="h-48 w-48 rounded-lg border"
            />
            <label className="w-full text-left text-xs font-medium">
              PIX copia e cola
              <textarea aria-label="PIX copia e cola" value={pedido.transacao_pix.copia_e_cola} readOnly rows={4} className="mt-1 w-full resize-none break-all rounded-lg border bg-muted p-3 font-mono text-xs" onFocus={(event) => event.target.select()} />
            </label>
            <button
              type="button"
              onClick={copiarCodigo}
              className="flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-colors hover:bg-muted"
            >
              {copiado ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiado ? "Código copiado!" : "Copiar código Pix"}
            </button>
            {erroCopia && <p role="alert" className="text-xs text-red-500">{erroCopia}</p>}
            {config?.whatsapp ? (
              <>
                <Button className="rounded-full" onClick={() => abrirWhatsapp(config.whatsapp, montarMensagemComprovante(pedido))}>Enviar comprovante pelo WhatsApp</Button>
                <p className="text-xs text-muted-foreground">No WhatsApp, anexe a imagem ou o PDF do comprovante. O envio não confirma o pagamento automaticamente.</p>
              </>
            ) : <p className="text-xs text-muted-foreground">Entre em contato com a loja para enviar seu comprovante.</p>}
          </div>
        )}
        {pedido.transacao_pix?.status === "pago" && <p className="mt-4 text-sm font-semibold text-green-600">Pagamento PIX confirmado.</p>}

        <div className="mt-6 flex flex-col gap-2">
          {config?.whatsapp && (
            <Button size="lg" className="rounded-full" onClick={enviarWhatsapp}>
              Enviar Pedido pelo WhatsApp
            </Button>
          )}
          <Button variant="outline" size="sm" className="rounded-full" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={cn("mr-2 h-3.5 w-3.5", isFetching && "animate-spin")} />
            Acompanhar Pedido
          </Button>
          <Button variant="ghost" asChild>
            <Link href="/">Voltar ao Cardápio</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
