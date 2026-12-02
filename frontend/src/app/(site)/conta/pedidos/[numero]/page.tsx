"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, MapPin, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CancelOrderDialog } from "@/components/conta/cancel-order-dialog";
import { OrderStatusTimeline } from "@/components/site/order-status-timeline";
import { useAreasEntrega } from "@/lib/queries/delivery";
import { usePedido } from "@/lib/queries/orders";
import {
  STATUS_COR,
  STATUS_LABEL,
  TIPO_ATENDIMENTO_LABEL,
  calcularJanelaEstimativa,
  formatarDataHora,
  formatarHora,
} from "@/lib/pedido-labels";
import { cn, formatCurrency } from "@/lib/utils";

const STATUS_TERMINAIS = new Set(["entregue", "cancelado"]);

export default function ContaPedidoDetalhePage() {
  const params = useParams<{ numero: string }>();
  const { data: pedido, isLoading } = usePedido(params.numero);
  const { data: areas } = useAreasEntrega();
  const [cancelarAberto, setCancelarAberto] = useState(false);

  if (isLoading) {
    return <Skeleton className="h-96 w-full rounded-2xl" />;
  }

  if (!pedido) {
    return (
      <div className="rounded-2xl border bg-surface p-12 text-center shadow-soft">
        <h2 className="font-bold">Pedido não encontrado</h2>
        <Button asChild variant="outline" className="mt-4 rounded-full">
          <Link href="/conta/pedidos">Voltar aos pedidos</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <Link href="/conta/pedidos" className="flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        Voltar aos pedidos
      </Link>

      <div className="rounded-2xl border bg-surface p-6 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Pedido Nº {pedido.numero}</h2>
            <p className="text-sm text-muted-foreground">{formatarDataHora(pedido.criado_em)}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={cn("rounded-full px-3 py-1.5 text-sm font-semibold", STATUS_COR[pedido.status] ?? "bg-muted text-muted-foreground")}>
              {STATUS_LABEL[pedido.status] ?? pedido.status}
            </span>
            {pedido.pode_cancelar && (
              <Button
                variant="outline"
                size="sm"
                className="rounded-full text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                onClick={() => setCancelarAberto(true)}
              >
                <X className="mr-1.5 h-3.5 w-3.5" />
                Cancelar
              </Button>
            )}
          </div>
        </div>

        {!STATUS_TERMINAIS.has(pedido.status) && areas?.[0] && (
          <p className="mt-1 text-sm text-muted-foreground">
            {(() => {
              const { inicio, fim } = calcularJanelaEstimativa(pedido.criado_em, areas[0].tempo_estimado_minutos);
              return `Previsão: ${formatarHora(inicio)} - ${formatarHora(fim)}`;
            })()}
          </p>
        )}

        <div className="mt-5">
          <OrderStatusTimeline pedido={pedido} />
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-muted/60 p-4 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Forma de entrega</p>
            <p className="mt-1 font-medium">{TIPO_ATENDIMENTO_LABEL[pedido.tipo_atendimento]}</p>
          </div>
          <div className="rounded-xl bg-muted/60 p-4 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Forma de pagamento</p>
            <p className="mt-1 font-medium">{pedido.forma_pagamento_nome}</p>
          </div>
        </div>

        {pedido.endereco_entrega && (
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-muted/60 p-4 text-sm">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p>
              {pedido.endereco_entrega.logradouro}, {pedido.endereco_entrega.numero}
              {pedido.endereco_entrega.complemento && ` — ${pedido.endereco_entrega.complemento}`}
              <br />
              {pedido.endereco_entrega.bairro}, {pedido.endereco_entrega.cidade}/{pedido.endereco_entrega.estado}
            </p>
          </div>
        )}

        <div className="mt-5 flex flex-col divide-y" style={{ borderColor: "var(--color-border)" }}>
          {pedido.itens.map((item) => (
            <div key={item.id} className="flex items-start justify-between gap-4 py-3">
              <div>
                <p className="font-medium">
                  {item.quantidade}x {item.nome_produto}
                </p>
                {item.adicionais.length > 0 && (
                  <ul className="mt-1 text-xs text-muted-foreground">
                    {item.adicionais.map((adicional, i) => (
                      <li key={i}>
                        + {adicional.quantidade}x {adicional.nome}
                      </li>
                    ))}
                  </ul>
                )}
                {item.ingredientes_removidos.length > 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">Sem: {item.ingredientes_removidos.join(", ")}</p>
                )}
                {item.observacao && <p className="mt-1 text-xs italic text-muted-foreground">&ldquo;{item.observacao}&rdquo;</p>}
              </div>
              <p className="shrink-0 font-semibold">{formatCurrency(item.subtotal)}</p>
            </div>
          ))}
        </div>

        {pedido.observacao && (
          <div className="mt-4 rounded-xl bg-muted/60 p-4 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Observações do pedido</p>
            <p className="mt-1">{pedido.observacao}</p>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-1.5 border-t pt-4 text-sm" style={{ borderColor: "var(--color-border)" }}>
          <div className="flex justify-between text-muted-foreground">
            <span>Subtotal</span>
            <span>{formatCurrency(pedido.subtotal)}</span>
          </div>
          {Number(pedido.desconto) > 0 && (
            <div className="flex justify-between text-green-600 dark:text-green-400">
              <span>Desconto</span>
              <span>- {formatCurrency(pedido.desconto)}</span>
            </div>
          )}
          {pedido.tipo_atendimento === "delivery" && (
            <div className="flex justify-between text-muted-foreground">
              <span>Taxa de entrega</span>
              <span>{Number(pedido.taxa_entrega) === 0 ? "Grátis" : formatCurrency(pedido.taxa_entrega)}</span>
            </div>
          )}
          {pedido.troco_para && (
            <div className="flex justify-between text-muted-foreground">
              <span>Troco para</span>
              <span>{formatCurrency(pedido.troco_para)}</span>
            </div>
          )}
          <div className="flex justify-between border-t pt-1.5 text-base font-bold" style={{ borderColor: "var(--color-border)" }}>
            <span>Total</span>
            <span>{formatCurrency(pedido.total)}</span>
          </div>
        </div>
      </div>

      <CancelOrderDialog open={cancelarAberto} onOpenChange={setCancelarAberto} pedido={pedido} />
    </div>
  );
}
