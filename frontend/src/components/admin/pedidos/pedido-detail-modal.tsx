"use client";

import { CreditCard, MapPin, MessageCircle, Phone, Printer, Wallet } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAdminPortalContainer } from "@/components/admin/use-admin-portal-container";
import { abrirWhatsapp } from "@/lib/whatsapp";
import { mediaUrl } from "@/lib/api-client";
import { cn, formatCurrency } from "@/lib/utils";
import {useAdminMe} from "@/lib/queries/admin-auth";
import { useAvancarStatusPedido, usePedidoAdminDetalhe } from "@/lib/queries/admin-pedidos";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { TIPO_ATENDIMENTO_LABEL } from "@/components/admin/dashboard/status-badge";
import type { EnderecoSnapshot } from "@/types/api";
import { PedidoStatusTimeline } from "./pedido-status-timeline";
import { rotuloProximaAcao, TIPO_ATENDIMENTO_COR } from "./status-labels-por-tipo";

function formatarDataHora(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

function enderecoParaLinhas(endereco: EnderecoSnapshot | null) {
  if (!endereco) return [];
  return [
    `${endereco.logradouro}, ${endereco.numero}${endereco.complemento ? ` - ${endereco.complemento}` : ""}`,
    endereco.bairro,
    [endereco.cidade, endereco.estado].filter(Boolean).join("/"),
    endereco.cep,
    endereco.referencia ? `Referência: ${endereco.referencia}` : null,
  ].filter(Boolean) as string[];
}

function enderecoParaTexto(endereco: EnderecoSnapshot | null) {
  if (!endereco) return "";
  return `${endereco.logradouro}, ${endereco.numero}, ${endereco.bairro}, ${endereco.cidade} - ${endereco.estado}, ${endereco.cep}`;
}

interface PedidoDetailModalProps {
  numero: string | null;
  onClose: () => void;
}

export function PedidoDetailModal({ numero, onClose }: PedidoDetailModalProps) {
  const {data:me}=useAdminMe();
  const podeAvancar=me?.acessos?.includes("pedidos_avancar")??false;
  const portalContainer = useAdminPortalContainer();
  const { data: pedido, isLoading } = usePedidoAdminDetalhe(numero);
  const avancarStatus = useAvancarStatusPedido();
  const confirmacaoAutomaticaDisparada = useRef<string | null>(null);

  useEffect(() => {
    if (!pedido||!podeAvancar) return;
    if (pedido.status !== "recebido") return;
    if (confirmacaoAutomaticaDisparada.current === pedido.numero) return;

    confirmacaoAutomaticaDisparada.current = pedido.numero;
    avancarStatus.mutate(pedido.numero);
  }, [pedido, avancarStatus,podeAvancar]);

  function imprimir(largura: "58" | "80") {
    if (!numero) return;
    window.open(`/admin/imprimir/${numero}?largura=${largura}`, "_blank", "noopener,noreferrer");
  }

  const proximaAcao = pedido ? rotuloProximaAcao(pedido.status, pedido.tipo_atendimento) : null;

  return (
    <Dialog open={!!numero} onOpenChange={(aberto) => !aberto && onClose()}>
      <DialogContent container={portalContainer} className="max-w-3xl bg-admin-surface p-0 text-admin-foreground">
        {isLoading || !pedido ? (
          <div className="flex flex-col gap-4 p-6">
            <DialogTitle className="sr-only">Carregando pedido</DialogTitle>
            <AdminSkeleton className="h-8 w-40" />
            <AdminSkeleton className="h-24 w-full" />
            <AdminSkeleton className="h-40 w-full" />
          </div>
        ) : (
          <div className="flex max-h-[85vh] flex-col">
            <div className="flex items-center gap-3 border-b border-admin-border px-6 py-4">
              <DialogTitle className="text-lg font-bold text-admin-foreground">Pedido #{pedido.numero}</DialogTitle>
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 text-xs font-bold",
                  TIPO_ATENDIMENTO_COR[pedido.tipo_atendimento]
                )}
              >
                {TIPO_ATENDIMENTO_LABEL[pedido.tipo_atendimento] ?? pedido.tipo_atendimento}
              </span>
              <span className="ml-auto text-xs text-admin-muted-foreground">{formatarDataHora(pedido.criado_em)}</span>
            </div>

            <div className="grid flex-1 grid-cols-1 gap-6 overflow-y-auto px-6 py-5 lg:grid-cols-5">
              <div className="flex flex-col gap-5 lg:col-span-3">
                <section className="rounded-xl border border-admin-border p-4">
                  <h3 className="mb-3 text-sm font-bold text-admin-foreground">Cliente</h3>
                  <p className="font-medium text-admin-foreground">{pedido.nome_contato}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-admin-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5" />
                      {pedido.telefone_contato}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MessageCircle className="h-3.5 w-3.5" />
                      {pedido.telefone_contato}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      abrirWhatsapp(pedido.telefone_contato, `Olá ${pedido.nome_contato}, sobre o seu pedido #${pedido.numero}:`)
                    }
                    className="mt-3 flex h-9 items-center gap-2 rounded-lg bg-green-600 px-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Abrir conversa no WhatsApp
                  </button>
                </section>

                {pedido.tipo_atendimento === "delivery" && pedido.endereco_entrega && (
                  <section className="rounded-xl border border-admin-border p-4">
                    <h3 className="mb-3 text-sm font-bold text-admin-foreground">Endereço de Entrega</h3>
                    <div className="space-y-0.5 text-sm text-admin-muted-foreground">
                      {enderecoParaLinhas(pedido.endereco_entrega).map((linha) => (
                        <p key={linha}>{linha}</p>
                      ))}
                    </div>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        enderecoParaTexto(pedido.endereco_entrega)
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 flex h-9 items-center gap-2 rounded-lg border border-admin-border px-3 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
                    >
                      <MapPin className="h-4 w-4" />
                      Abrir no Google Maps
                    </a>
                  </section>
                )}

                <section className="rounded-xl border border-admin-border p-4">
                  <h3 className="mb-3 text-sm font-bold text-admin-foreground">Produtos</h3>
                  <div className="flex flex-col divide-y divide-admin-border">
                    {pedido.itens.map((item) => (
                      <div key={item.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-admin-muted">
                          {item.produto_imagem && (
                            <Image src={mediaUrl(item.produto_imagem)!} alt={item.nome_produto} fill className="object-cover" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold text-admin-foreground">
                              {item.quantidade}x {item.nome_produto}
                            </p>
                            <span className="shrink-0 text-sm font-semibold text-admin-foreground">
                              {formatCurrency(item.subtotal)}
                            </span>
                          </div>
                          {item.adicionais.length > 0 && (
                            <p className="mt-0.5 text-xs text-admin-muted-foreground">
                              + {item.adicionais.map((a) => `${a.quantidade}x ${a.nome}`).join(", ")}
                            </p>
                          )}
                          {item.ingredientes_removidos.length > 0 && (
                            <p className="mt-0.5 text-xs text-red-500">Sem: {item.ingredientes_removidos.join(", ")}</p>
                          )}
                          {item.observacao && (
                            <p className="mt-0.5 text-xs italic text-admin-muted-foreground">&ldquo;{item.observacao}&rdquo;</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {pedido.observacao && (
                  <section className="rounded-xl border border-admin-border p-4">
                    <h3 className="mb-2 text-sm font-bold text-admin-foreground">Observações Gerais</h3>
                    <p className="text-sm text-admin-muted-foreground">{pedido.observacao}</p>
                  </section>
                )}
              </div>

              <div className="flex flex-col gap-5 lg:col-span-2">
                <section className="rounded-xl border border-admin-border p-4">
                  <h3 className="mb-3 text-sm font-bold text-admin-foreground">Resumo Financeiro</h3>
                  <div className="flex flex-col gap-1.5 text-sm">
                    <div className="flex justify-between text-admin-muted-foreground">
                      <span>Subtotal</span>
                      <span>{formatCurrency(pedido.subtotal)}</span>
                    </div>
                    {pedido.tipo_atendimento === "delivery" && (
                      <div className="flex justify-between text-admin-muted-foreground">
                        <span>Frete</span>
                        <span>{formatCurrency(pedido.taxa_entrega)}</span>
                      </div>
                    )}
                    {Number(pedido.desconto) > 0 && (
                      <div className="flex justify-between text-green-600 dark:text-green-400">
                        <span>Desconto</span>
                        <span>- {formatCurrency(pedido.desconto)}</span>
                      </div>
                    )}
                    <div className="mt-1 flex justify-between border-t border-admin-border pt-2 text-base font-bold text-admin-foreground">
                      <span>Total</span>
                      <span>{formatCurrency(pedido.total)}</span>
                    </div>
                  </div>
                </section>

                <section className="rounded-xl border border-admin-border p-4">
                  <h3 className="mb-3 text-sm font-bold text-admin-foreground">Forma de Pagamento</h3>
                  <div className="flex items-center gap-2 text-sm font-medium text-admin-foreground">
                    <Wallet className="h-4 w-4 text-admin-muted-foreground" />
                    {pedido.forma_pagamento_nome}
                  </div>
                  {pedido.forma_pagamento_tipo === "dinheiro" && (
                    <p className="mt-2 text-sm text-admin-muted-foreground">
                      {pedido.troco_para ? `Troco para ${formatCurrency(pedido.troco_para)}` : "Sem necessidade de troco"}
                    </p>
                  )}
                  {(pedido.forma_pagamento_tipo === "credito" || pedido.forma_pagamento_tipo === "debito") && (
                    <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-admin-primary">
                      <CreditCard className="h-4 w-4" />
                      Levar maquininha
                    </p>
                  )}
                </section>

                <section className="rounded-xl border border-admin-border p-4">
                  <h3 className="mb-3 text-sm font-bold text-admin-foreground">Linha do Tempo</h3>
                  <PedidoStatusTimeline pedido={pedido} />
                </section>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 border-t border-admin-border px-6 py-4">
              {pedido.tipo_atendimento !== "local" && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => imprimir("58")}
                    className="flex h-11 items-center gap-2 rounded-lg border border-admin-border px-3.5 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
                  >
                    <Printer className="h-4 w-4" />
                    Imprimir 58mm
                  </button>
                  <button
                    type="button"
                    onClick={() => imprimir("80")}
                    className="flex h-11 items-center gap-2 rounded-lg border border-admin-border px-3.5 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
                  >
                    <Printer className="h-4 w-4" />
                    Imprimir 80mm
                  </button>
                </div>
              )}

              <div className="ml-auto">
                {proximaAcao ? (
                  <button
                    type="button"
                    disabled={avancarStatus.isPending||!podeAvancar}
                    onClick={() => avancarStatus.mutate(pedido.numero)}
                    className="flex h-11 items-center gap-2 rounded-lg bg-admin-primary px-5 text-sm font-bold text-admin-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
                  >
                    {proximaAcao}
                  </button>
                ) : (
                  <span className="text-sm font-semibold text-admin-muted-foreground">
                    {pedido.status === "cancelado" ? "Pedido cancelado" : "Pedido finalizado"}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
