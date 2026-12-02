"use client";

import { Minus, Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAdminPortalContainer } from "@/components/admin/use-admin-portal-container";
import { ApiError } from "@/lib/api-client";
import { useCriarPedidoManual } from "@/lib/queries/admin-clientes";
import { useProdutosAdmin } from "@/lib/queries/admin-produtos";
import { useFormasPagamento } from "@/lib/queries/payments";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { cn, formatCurrency } from "@/lib/utils";
import type { ClienteAdminDetalhe } from "@/types/admin-clientes";

const inputClass =
  "h-10 w-full rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";

interface ItemCarrinho {
  produto_id: number;
  nome: string;
  preco: number;
  quantidade: number;
}

interface PedidoManualModalProps {
  cliente: ClienteAdminDetalhe | null;
  onClose: () => void;
}

export function PedidoManualModal({ cliente, onClose }: PedidoManualModalProps) {
  const portalContainer = useAdminPortalContainer();
  const criarPedido = useCriarPedidoManual();
  const { data: formasPagamento } = useFormasPagamento();

  const [busca, setBusca] = useState("");
  const buscaDebounced = useDebouncedValue(busca, 350);
  const { data: resultadoBusca } = useProdutosAdmin({ busca: buscaDebounced || undefined });

  const [itens, setItens] = useState<ItemCarrinho[]>([]);
  const [tipoAtendimento, setTipoAtendimento] = useState<"delivery" | "retirada" | "local">("retirada");
  const [formaPagamentoId, setFormaPagamentoId] = useState<number | "">("");
  const [enderecoId, setEnderecoId] = useState<number | "">("");
  const [trocoPara, setTrocoPara] = useState("");
  const [observacao, setObservacao] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  const formaSelecionada = formasPagamento?.find((f) => f.id === formaPagamentoId);
  const total = itens.reduce((soma, item) => soma + item.preco * item.quantidade, 0);

  function fechar() {
    setItens([]);
    setBusca("");
    setTipoAtendimento("retirada");
    setFormaPagamentoId("");
    setEnderecoId("");
    setTrocoPara("");
    setObservacao("");
    setErro(null);
    onClose();
  }

  function adicionarItem(produtoId: number, nome: string, preco: string) {
    setItens((atual) => {
      const existente = atual.find((i) => i.produto_id === produtoId);
      if (existente) {
        return atual.map((i) => (i.produto_id === produtoId ? { ...i, quantidade: i.quantidade + 1 } : i));
      }
      return [...atual, { produto_id: produtoId, nome, preco: Number(preco), quantidade: 1 }];
    });
  }

  function alterarQuantidade(produtoId: number, delta: number) {
    setItens((atual) =>
      atual
        .map((i) => (i.produto_id === produtoId ? { ...i, quantidade: i.quantidade + delta } : i))
        .filter((i) => i.quantidade > 0)
    );
  }

  async function onConfirmar() {
    if (!cliente) return;
    setErro(null);

    if (itens.length === 0) {
      setErro("Adicione pelo menos um produto.");
      return;
    }
    if (!formaPagamentoId) {
      setErro("Selecione a forma de pagamento.");
      return;
    }

    const endereco = cliente.enderecos.find((e) => e.id === enderecoId);
    if (tipoAtendimento === "delivery" && !endereco) {
      setErro("Selecione um endereço de entrega.");
      return;
    }

    try {
      await criarPedido.mutateAsync({
        id: cliente.id,
        payload: {
          tipo_atendimento: tipoAtendimento,
          itens: itens.map((i) => ({ produto_id: i.produto_id, quantidade: i.quantidade })),
          forma_pagamento_id: Number(formaPagamentoId),
          troco_para: trocoPara ? Number(trocoPara) : undefined,
          observacao: observacao || undefined,
          ...(endereco && {
            endereco: {
              cep: endereco.cep,
              logradouro: endereco.logradouro,
              numero: endereco.numero,
              complemento: endereco.complemento,
              bairro: endereco.bairro,
              cidade: endereco.cidade,
              estado: endereco.estado,
              referencia: endereco.referencia,
            },
          }),
        },
      });
      fechar();
    } catch (error) {
      setErro(error instanceof ApiError ? String(error.message) : "Erro ao criar pedido.");
    }
  }

  return (
    <Dialog open={!!cliente} onOpenChange={(open) => !open && fechar()}>
      <DialogContent container={portalContainer} className="max-w-2xl bg-admin-surface p-0 text-admin-foreground">
        <div className="flex max-h-[85vh] flex-col">
          <div className="border-b border-admin-border px-6 py-4">
            <DialogTitle className="text-admin-foreground">Novo Pedido Manual — {cliente?.nome}</DialogTitle>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-5">
            <div className="relative mb-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-admin-muted-foreground" />
              <input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar produto pelo nome"
                className={`${inputClass} pl-9`}
              />
            </div>

            {busca && (
              <div className="mb-4 flex max-h-40 flex-col divide-y divide-admin-border overflow-y-auto rounded-lg border border-admin-border">
                {resultadoBusca?.results.length === 0 && (
                  <p className="px-3 py-2 text-sm text-admin-muted-foreground">Nenhum produto encontrado.</p>
                )}
                {resultadoBusca?.results.map((produto) => (
                  <button
                    key={produto.id}
                    type="button"
                    onClick={() => adicionarItem(produto.id, produto.nome, produto.preco_atual)}
                    className="flex items-center justify-between px-3 py-2 text-left text-sm hover:bg-admin-muted"
                  >
                    <span className="text-admin-foreground">{produto.nome}</span>
                    <span className="text-admin-muted-foreground">{formatCurrency(produto.preco_atual)}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-col divide-y divide-admin-border rounded-lg border border-admin-border">
              {itens.length === 0 ? (
                <p className="px-3 py-4 text-center text-sm text-admin-muted-foreground">Nenhum item adicionado.</p>
              ) : (
                itens.map((item) => (
                  <div key={item.produto_id} className="flex items-center justify-between gap-3 px-3 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-admin-foreground">{item.nome}</p>
                      <p className="text-xs text-admin-muted-foreground">{formatCurrency(item.preco)} cada</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => alterarQuantidade(item.produto_id, -1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-admin-border text-admin-foreground hover:bg-admin-muted"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-5 text-center text-sm font-semibold text-admin-foreground">{item.quantidade}</span>
                      <button
                        type="button"
                        onClick={() => alterarQuantidade(item.produto_id, 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-admin-border text-admin-foreground hover:bg-admin-muted"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => alterarQuantidade(item.produto_id, -item.quantidade)}
                        className="ml-1 flex h-7 w-7 items-center justify-center rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-pedido-manual-modal-1">Tipo de atendimento</label>
                <select id="field-pedido-manual-modal-1"
                  value={tipoAtendimento}
                  onChange={(e) => setTipoAtendimento(e.target.value as typeof tipoAtendimento)}
                  className={inputClass}
                >
                  <option value="retirada">Retirada</option>
                  <option value="delivery">Entrega</option>
                  <option value="local">Consumo Local</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-pedido-manual-modal-2">Forma de pagamento</label>
                <select id="field-pedido-manual-modal-2"
                  value={formaPagamentoId}
                  onChange={(e) => setFormaPagamentoId(e.target.value ? Number(e.target.value) : "")}
                  className={inputClass}
                >
                  <option value="">Selecione</option>
                  {formasPagamento?.map((forma) => (
                    <option key={forma.id} value={forma.id}>
                      {forma.nome_exibicao}
                    </option>
                  ))}
                </select>
              </div>

              {tipoAtendimento === "delivery" && (
                <div className="col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-pedido-manual-modal-3">Endereço de entrega</label>
                  <select id="field-pedido-manual-modal-3"
                    value={enderecoId}
                    onChange={(e) => setEnderecoId(e.target.value ? Number(e.target.value) : "")}
                    className={inputClass}
                  >
                    <option value="">Selecione</option>
                    {cliente?.enderecos.map((endereco) => (
                      <option key={endereco.id} value={endereco.id}>
                        {endereco.logradouro}, {endereco.numero} — {endereco.bairro}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {formaSelecionada?.tipo === "dinheiro" && (
                <div className="col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-pedido-manual-modal-4">Troco para (opcional)</label>
                  <input id="field-pedido-manual-modal-4"
                    type="number"
                    step="0.01"
                    value={trocoPara}
                    onChange={(e) => setTrocoPara(e.target.value)}
                    className={inputClass}
                  />
                </div>
              )}

              <div className="col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-pedido-manual-modal-5">Observações</label>
                <textarea id="field-pedido-manual-modal-5"
                  value={observacao}
                  onChange={(e) => setObservacao(e.target.value)}
                  rows={2}
                  className={cn(inputClass, "h-auto resize-none py-2")}
                />
              </div>
            </div>

            {erro && <p className="mt-3 text-sm text-red-500">{erro}</p>}
          </div>

          <div className="flex items-center justify-between border-t border-admin-border px-6 py-4">
            <span className="text-lg font-bold text-admin-foreground">{formatCurrency(total)}</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={fechar}
                className="flex h-10 items-center rounded-lg border border-admin-border px-4 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={criarPedido.isPending}
                onClick={onConfirmar}
                className="flex h-10 items-center rounded-lg bg-admin-primary px-5 text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {criarPedido.isPending ? "Criando..." : "Confirmar Pedido"}
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
