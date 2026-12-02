"use client";

import Image from "next/image";
import { Minus, Plus, UtensilsCrossed } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useProdutoDetail } from "@/lib/queries/catalog";
import { mediaUrl } from "@/lib/api-client";
import { useLojaAberta } from "@/lib/store-hours";
import { cn, formatCurrency } from "@/lib/utils";
import { useCartStore } from "@/store/cart";
import { useUiStore } from "@/store/ui";
import type { Produto } from "@/types/api";

interface ProductModalProps {
  produto: Produto;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProductModal({ produto, open, onOpenChange }: ProductModalProps) {
  const { data: detail, isLoading } = useProdutoDetail(open ? produto.slug : null);
  const addItem = useCartStore((s) => s.addItem);
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const { aberta, carregando: carregandoHorario } = useLojaAberta();
  const podeAdicionar = carregandoHorario || aberta;

  const [quantidade, setQuantidade] = useState(1);
  const [selecoes, setSelecoes] = useState<Record<number, number[]>>({});
  const [removidos, setRemovidos] = useState<number[]>([]);
  const [observacao, setObservacao] = useState("");

  useEffect(() => {
    if (open) {
      setQuantidade(1);
      setSelecoes({});
      setRemovidos([]);
      setObservacao("");
    }
  }, [open, produto.id]);

  const grupos = useMemo(() => detail?.grupos_adicionais ?? [], [detail?.grupos_adicionais]);

  const precoAdicionais = useMemo(() => {
    let total = 0;
    for (const grupo of grupos) {
      const selecionados = selecoes[grupo.id] ?? [];
      for (const itemId of selecionados) {
        const item = grupo.itens.find((i) => i.id === itemId);
        if (item) total += Number(item.preco_adicional);
      }
    }
    return total;
  }, [grupos, selecoes]);

  const precoBase = Number(detail?.preco_atual ?? produto.preco_atual);
  const precoUnitario = precoBase + precoAdicionais;

  const gruposPendentes = grupos.filter((grupo) => {
    if (!grupo.obrigatorio) return false;
    const selecionados = selecoes[grupo.id] ?? [];
    return selecionados.length < Math.max(grupo.quantidade_minima, 1);
  });

  function selecionarUnica(grupoId: number, itemId: number) {
    setSelecoes((prev) => ({ ...prev, [grupoId]: [itemId] }));
  }

  function alternarMultipla(grupoId: number, itemId: number, max: number) {
    setSelecoes((prev) => {
      const atuais = prev[grupoId] ?? [];
      if (atuais.includes(itemId)) {
        return { ...prev, [grupoId]: atuais.filter((id) => id !== itemId) };
      }
      if (atuais.length >= max) return prev;
      return { ...prev, [grupoId]: [...atuais, itemId] };
    });
  }

  function alternarRemovido(ingredienteId: number) {
    setRemovidos((prev) =>
      prev.includes(ingredienteId) ? prev.filter((id) => id !== ingredienteId) : [...prev, ingredienteId]
    );
  }

  function adicionarAoCarrinho() {
    if (!detail || gruposPendentes.length > 0) return;

    const adicionais = grupos.flatMap((grupo) =>
      (selecoes[grupo.id] ?? []).map((itemId) => {
        const item = grupo.itens.find((i) => i.id === itemId)!;
        return {
          itemAdicionalId: item.id,
          nome: item.nome,
          precoAdicional: Number(item.preco_adicional),
          quantidade: 1,
        };
      })
    );

    addItem({
      produtoId: produto.id,
      nome: produto.nome,
      imagemUrl: produto.imagem_principal ?? undefined,
      precoUnitario: precoBase,
      quantidade,
      adicionais,
      ingredientesRemovidosIds: removidos,
      observacao,
    });

    onOpenChange(false);
    setCartOpen(true);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <div className="relative -mx-6 -mt-6 mb-4 aspect-video w-[calc(100%+3rem)] bg-muted">
          {produto.imagem_principal ? (
            <Image src={mediaUrl(produto.imagem_principal)!} alt={produto.nome} fill className="rounded-t-2xl object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <UtensilsCrossed className="h-10 w-10 text-muted-foreground" />
            </div>
          )}
        </div>

        <DialogTitle>{produto.nome}</DialogTitle>
        <p className="text-sm text-muted-foreground">{produto.descricao}</p>

        {isLoading ? (
          <div className="mt-4 flex flex-col gap-2">
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-2/3" />
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {detail?.ingredientes && detail.ingredientes.length > 0 && (
              <div>
                <h4 className="mb-2 text-sm font-semibold">Ingredientes</h4>
                <div className="flex flex-wrap gap-2">
                  {detail.ingredientes.map((ingrediente) => {
                    const removido = removidos.includes(ingrediente.id);
                    return (
                      <button
                        key={ingrediente.id}
                        onClick={() => alternarRemovido(ingrediente.id)}
                        className={cn(
                          "rounded-full border px-3 py-1.5 text-xs transition-colors",
                          removido ? "border-red-400 text-red-500 line-through" : "hover:border-primary"
                        )}
                      >
                        {removido ? `Sem ${ingrediente.nome}` : ingrediente.nome}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {grupos.map((grupo) => (
              <div key={grupo.id}>
                <div className="mb-2 flex items-center justify-between">
                  <h4 className="text-sm font-semibold">{grupo.nome}</h4>
                  {grupo.obrigatorio && <span className="text-xs font-medium text-primary">Obrigatório</span>}
                </div>
                <div className="flex flex-col gap-2">
                  {grupo.itens.map((item) => {
                    const selecionado = (selecoes[grupo.id] ?? []).includes(item.id);
                    return (
                      <label
                        key={item.id}
                        className={cn(
                          "flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2.5 text-sm transition-colors",
                          selecionado ? "border-primary bg-primary/5" : "hover:bg-muted"
                        )}
                      >
                        <span className="flex items-center gap-2">
                          <input
                            type={grupo.tipo_selecao === "unica" ? "radio" : "checkbox"}
                            name={`grupo-${grupo.id}`}
                            checked={selecionado}
                            onChange={() =>
                              grupo.tipo_selecao === "unica"
                                ? selecionarUnica(grupo.id, item.id)
                                : alternarMultipla(grupo.id, item.id, grupo.quantidade_maxima)
                            }
                            disabled={!item.disponivel}
                            className="accent-[var(--color-primary)]"
                          />
                          {item.nome}
                        </span>
                        {Number(item.preco_adicional) > 0 && (
                          <span className="text-muted-foreground">+ {formatCurrency(item.preco_adicional)}</span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}

            <div>
              <h4 className="mb-2 text-sm font-semibold">Observações</h4>
              <textarea
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                placeholder="Ex: capricha no molho"
                rows={2}
                className="w-full resize-none rounded-xl border bg-muted/40 p-3 text-sm outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="flex items-center justify-between border-t pt-4">
              <div className="flex items-center gap-3 rounded-full border bg-muted/60 px-2 py-1">
                <button
                  onClick={() => setQuantidade((q) => Math.max(1, q - 1))}
                  className="rounded-full p-1.5 transition-colors hover:bg-surface"
                  aria-label="Diminuir quantidade"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-[1.5rem] text-center font-semibold">{quantidade}</span>
                <button
                  onClick={() => setQuantidade((q) => q + 1)}
                  className="rounded-full p-1.5 transition-colors hover:bg-surface"
                  aria-label="Aumentar quantidade"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <Button
                onClick={adicionarAoCarrinho}
                disabled={gruposPendentes.length > 0 || !podeAdicionar}
                size="lg"
                className="rounded-full"
              >
                {podeAdicionar ? `Adicionar · ${formatCurrency(precoUnitario * quantidade)}` : "Loja fechada no momento"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
