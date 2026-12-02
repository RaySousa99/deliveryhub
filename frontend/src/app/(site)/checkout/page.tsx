"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { AddressForm } from "@/components/checkout/address-form";
import { CashChangePicker } from "@/components/checkout/cash-change-picker";
import { CouponInput } from "@/components/checkout/coupon-input";
import { OrderSummary } from "@/components/checkout/order-summary";
import { OrderTypeSelector } from "@/components/checkout/order-type-selector";
import { PaymentMethodCards } from "@/components/checkout/payment-method-cards";
import { StoreClosedDialog } from "@/components/checkout/store-closed-dialog";
import { ApiError } from "@/lib/api-client";
import { useMe } from "@/lib/queries/auth";
import { useCotacaoEntrega, useConfiguracaoEntrega } from "@/lib/queries/delivery";
import { useCriarPedido } from "@/lib/queries/orders";
import { useFormasPagamento } from "@/lib/queries/payments";
import { useLojaAberta } from "@/lib/store-hours";
import { useCartStore, useCartSubtotal } from "@/store/cart";
import type { CupomValidado, EnderecoEntrada, PedidoEntrada } from "@/types/api";
import { AuthChoice } from "./auth-choice";

export default function CheckoutPage() {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const subtotal = useCartSubtotal();
  const clearCart = useCartStore((s) => s.clear);

  const { data: me, isLoading: carregandoMe } = useMe();
  const { data: formasPagamento } = useFormasPagamento();
  const criarPedido = useCriarPedido();
  const { aberta: lojaAberta, proximaAbertura } = useLojaAberta();
  const [lojaFechadaModalAberto, setLojaFechadaModalAberto] = useState(false);

  const [convidadoConfirmado, setConvidadoConfirmado] = useState(false);
  const [nomeContato, setNomeContato] = useState("");
  const [telefoneContato, setTelefoneContato] = useState("");
  const [tipoAtendimento, setTipoAtendimento] = useState<"delivery" | "retirada" | "local">("delivery");
  const [endereco, setEndereco] = useState<EnderecoEntrada>({ logradouro: "", numero: "", bairro: "" });
  const [formaPagamentoId, setFormaPagamentoId] = useState<number | null>(null);
  const [precisaTroco, setPrecisaTroco] = useState<boolean | null>(null);
  const [trocoPara, setTrocoPara] = useState("");
  const [cupomAplicado, setCupomAplicado] = useState<CupomValidado | null>(null);
  const [observacao, setObservacao] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const entrega = useConfiguracaoEntrega();
  const entregaDisponivel = entrega.data?.disponivel ?? false;
  useEffect(() => {
    if ((entrega.data || entrega.isError) && !entregaDisponivel && tipoAtendimento === "delivery") setTipoAtendimento("retirada");
  }, [entrega.data, entrega.isError, entregaDisponivel, tipoAtendimento]);
  useEffect(() => { setCupomAplicado(null); }, [items, tipoAtendimento]);

  const nome = me?.nome ?? nomeContato;
  const telefone = me?.telefone ?? telefoneContato;
  const liberadoParaContinuar = Boolean(me) || convidadoConfirmado;

  const cotacao = useCotacaoEntrega(subtotal, endereco, tipoAtendimento === "delivery" && entregaDisponivel);
  const taxaEntregaEstimada = tipoAtendimento !== "delivery" ? 0 : cotacao.data ? Number(cotacao.data.taxa_entrega) : null;

  const formaSelecionada = formasPagamento?.find((f) => f.id === formaPagamentoId);

  const descontoAplicado = useMemo(() => {
    if (!cupomAplicado) return 0;
    if (cupomAplicado.tipo_desconto === "frete_gratis") return 0;
    return Number(cupomAplicado.desconto);
  }, [cupomAplicado]);

  const freteComCupom =
    cupomAplicado?.tipo_desconto === "frete_gratis" ? 0 : (taxaEntregaEstimada ?? 0);
  const total = Math.max(subtotal - descontoAplicado + freteComCupom, 0);

  async function finalizarPedido() {
    if (!lojaAberta) {
      setLojaFechadaModalAberto(true);
      return;
    }

    setErro(null);
    if (tipoAtendimento === "delivery" && !entregaDisponivel) {
      setErro("A entrega está indisponível. Escolha retirada ou consumo no local.");
      return;
    }

    if (!nome.trim() || !telefone.trim()) {
      setErro("Preencha seu nome e WhatsApp.");
      return;
    }
    if (tipoAtendimento === "delivery" && (!endereco.logradouro.trim() || !endereco.numero.trim() || !endereco.bairro.trim() || (endereco.cep ?? "").replace(/\D/g, "").length !== 8)) {
      setErro("Preencha o endereço de entrega.");
      return;
    }
    if (!formaPagamentoId) {
      setErro("Escolha uma forma de pagamento.");
      return;
    }
    if (tipoAtendimento === "delivery" && (cotacao.error || !cotacao.data || cotacao.isFetching)) {
      setErro(cotacao.error instanceof Error ? cotacao.error.message : "Aguarde a confirmação do endereço e do frete.");
      return;
    }
    if (formaSelecionada?.tipo === "dinheiro" && precisaTroco && !trocoPara) {
      setErro("Informe o valor para o troco.");
      return;
    }

    const payload: PedidoEntrada = {
      nome_contato: nome,
      telefone_contato: telefone,
      tipo_atendimento: tipoAtendimento,
      itens: items.map((item) => ({
        produto_id: item.produtoId,
        quantidade: item.quantidade,
        adicionais: item.adicionais.map((a) => ({ item_adicional_id: a.itemAdicionalId, quantidade: a.quantidade })),
        ingredientes_removidos_ids: item.ingredientesRemovidosIds,
        observacao: item.observacao,
      })),
      forma_pagamento_id: formaPagamentoId,
      observacao,
    };

    if (tipoAtendimento === "delivery") {
      payload.endereco = endereco;
    }
    if (formaSelecionada?.tipo === "dinheiro" && precisaTroco) {
      payload.troco_para = Number(trocoPara);
    }
    if (cupomAplicado) {
      payload.cupom_codigo = cupomAplicado.codigo;
    }

    try {
      const pedido = await criarPedido.mutateAsync(payload);
      clearCart();
      router.push(`/pedido/${pedido.numero}`);
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível finalizar o pedido. Tente novamente.");
    }
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-2xl font-bold">Seu carrinho está vazio</h1>
        <p className="text-sm text-muted-foreground">Adicione produtos ao carrinho antes de finalizar o pedido.</p>
        <Button asChild className="rounded-full">
          <Link href="/">Ver cardápio</Link>
        </Button>
      </div>
    );
  }

  if (carregandoMe) return null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 pb-32 lg:pb-8">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Finalizar pedido</h1>

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-6">
          {!me && (
            <section className="rounded-2xl border p-5">
              <AuthChoice
                nomeContato={nomeContato}
                telefoneContato={telefoneContato}
                onNomeChange={setNomeContato}
                onTelefoneChange={setTelefoneContato}
                confirmado={convidadoConfirmado}
                onConfirmar={() => setConvidadoConfirmado(true)}
              />
            </section>
          )}

          {liberadoParaContinuar && (
            <>
              <section className="rounded-2xl border p-5">
                <h2 className="mb-3 font-bold">Como deseja receber seu pedido?</h2>
                <OrderTypeSelector value={tipoAtendimento} onChange={setTipoAtendimento} entregaDisponivel={entregaDisponivel} />
              </section>

              {tipoAtendimento === "delivery" && (
                <section className="rounded-2xl border p-5">
                  <h2 className="mb-3 font-bold">Endereço de entrega</h2>
                  <AddressForm value={endereco} onChange={setEndereco} logado={Boolean(me)} />
                  {cotacao.isFetching && <p className="mt-3 text-sm text-muted-foreground">Conferindo CEP e taxa de entrega...</p>}
                  {cotacao.error && <p role="alert" className="mt-3 text-sm text-red-500">{cotacao.error.message}</p>}
                </section>
              )}

              <section className="rounded-2xl border p-5">
                <h2 className="mb-3 font-bold">Forma de pagamento</h2>
                {formasPagamento && (
                  <PaymentMethodCards formas={formasPagamento} value={formaPagamentoId} onChange={setFormaPagamentoId} />
                )}

                {formaSelecionada?.tipo === "dinheiro" && (
                  <div className="mt-4">
                    <CashChangePicker
                      precisaTroco={precisaTroco}
                      onPrecisaTrocoChange={setPrecisaTroco}
                      trocoPara={trocoPara}
                      onTrocoParaChange={setTrocoPara}
                    />
                  </div>
                )}

                {(formaSelecionada?.tipo === "credito" || formaSelecionada?.tipo === "debito") && (
                  <p className="mt-4 rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
                    Será necessário levar a maquininha.
                  </p>
                )}

                {formaSelecionada?.tipo === "pix" && (
                  <p className="mt-4 rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
                    Após finalizar o pedido, pague pelo PIX usando o QR Code ou o código copia e cola. Depois, envie o comprovante pelo WhatsApp da loja. O pedido será confirmado após a conferência do pagamento.
                  </p>
                )}
              </section>

              <section className="rounded-2xl border p-5">
                <h2 className="mb-3 font-bold">Cupom de desconto</h2>
                <CouponInput
                  subtotal={subtotal}
                  tipoAtendimento={tipoAtendimento}
                  cupomAplicado={cupomAplicado}
                  onAplicar={setCupomAplicado}
                  onRemover={() => setCupomAplicado(null)}
                />
              </section>

              <section className="rounded-2xl border p-5">
                <h2 className="mb-3 font-bold">Observações</h2>
                <textarea
                  value={observacao}
                  onChange={(e) => setObservacao(e.target.value)}
                  placeholder="Ex: sem cebola, entregar na portaria, não tocar a campainha..."
                  rows={3}
                  className="w-full resize-none rounded-xl border bg-muted/40 p-3 text-sm outline-none focus:ring-2 focus:ring-primary/30"
                />
              </section>
            </>
          )}
        </div>

        <div className="hidden lg:block">
          <div className="sticky top-24 flex flex-col gap-4">
            <OrderSummary
              itens={items}
              subtotal={subtotal}
              taxaEntrega={freteComCupom}
              desconto={descontoAplicado}
              total={total}
              mostrarFrete={tipoAtendimento === "delivery"}
            />
            {erro && <p className="text-sm text-red-500">{erro}</p>}
            <Button
              size="lg"
              className="rounded-full"
              disabled={!liberadoParaContinuar || criarPedido.isPending}
              onClick={finalizarPedido}
            >
              {criarPedido.isPending ? "Enviando pedido..." : "Finalizar Pedido"}
            </Button>
          </div>
        </div>
      </div>

      {liberadoParaContinuar && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-surface p-4 shadow-soft-lg lg:hidden">
          {erro && <p className="mb-2 text-center text-xs text-red-500">{erro}</p>}
          <Button
            size="lg"
            className="w-full rounded-full"
            disabled={criarPedido.isPending}
            onClick={finalizarPedido}
          >
            {criarPedido.isPending ? "Enviando pedido..." : `Finalizar Pedido · R$ ${total.toFixed(2).replace(".", ",")}`}
          </Button>
        </div>
      )}

      <StoreClosedDialog
        open={lojaFechadaModalAberto}
        onOpenChange={setLojaFechadaModalAberto}
        proximaAbertura={proximaAbertura}
      />
    </div>
  );
}
