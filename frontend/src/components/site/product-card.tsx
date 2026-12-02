"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { Clock, Heart, Minus, Plus, UtensilsCrossed } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { mediaUrl } from "@/lib/api-client";
import { useMe } from "@/lib/queries/auth";
import { useFavoritos, useToggleFavorito } from "@/lib/queries/customers";
import { useLojaAberta } from "@/lib/store-hours";
import { cn, formatCurrency, percentualDesconto } from "@/lib/utils";
import { useCartStore, useQuantidadeSimples } from "@/store/cart";
import type { Produto } from "@/types/api";
import { ProductModal } from "./product-modal";

export function ProductCard({ produto }: { produto: Produto }) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const quantidade = useQuantidadeSimples(produto.id);
  const addQuickItem = useCartStore((s) => s.addQuickItem);
  const decrementQuickItem = useCartStore((s) => s.decrementQuickItem);
  const desconto = percentualDesconto(produto.preco, produto.preco_promocional);
  const { aberta, carregando } = useLojaAberta();
  const podeAdicionar = carregando || aberta;

  const { data: me } = useMe();
  const { data: favoritos } = useFavoritos();
  const toggleFavorito = useToggleFavorito();
  const favoritado = favoritos?.some((f) => f.produto.id === produto.id) ?? false;

  function onToggleFavorito(e: React.MouseEvent) {
    e.stopPropagation();
    if (!me) {
      router.push("/login");
      return;
    }
    toggleFavorito.mutate(produto);
  }

  return (
    <>
      <div
        id={`produto-${produto.slug}`}
        className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-surface shadow-soft transition-all duration-200 hover:-translate-y-1 hover:shadow-soft-lg dark:shadow-none dark:hover:shadow-none"
      >
        <div
          className="relative aspect-[4/3] w-full cursor-pointer overflow-hidden bg-muted text-left"
        >
          <button type="button" aria-label={`Ver detalhes de ${produto.nome}`} onClick={() => setModalOpen(true)} className="absolute inset-0 h-full w-full focus-visible:ring-2 focus-visible:ring-primary">
          {produto.imagem_principal ? (
            <Image
              src={mediaUrl(produto.imagem_principal)!}
              alt={produto.nome}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              sizes="(max-width: 768px) 50vw, 25vw"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <UtensilsCrossed className="h-8 w-8 text-muted-foreground" />
            </div>
          )}
          {desconto && (
            <Badge variant="secondary" className="absolute left-2 top-2 shadow-soft">
              {desconto}% OFF
            </Badge>
          )}
          </button>
          <button
            type="button"
            onClick={onToggleFavorito}
            aria-label={favoritado ? "Remover dos favoritos" : "Adicionar aos favoritos"}
            aria-pressed={favoritado}
            className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow-soft backdrop-blur transition-transform hover:scale-110 dark:bg-black/60"
          >
            <Heart className={cn("h-4 w-4 transition-colors", favoritado ? "fill-red-500 text-red-500" : "text-zinc-500 dark:text-zinc-300")} />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-1 p-4">
          <button type="button" onClick={() => setModalOpen(true)} className="text-left">
            <h3 className="line-clamp-1 font-semibold">{produto.nome}</h3>
            <p className="line-clamp-2 text-sm text-muted-foreground">{produto.descricao}</p>
          </button>

          {produto.tempo_preparo_minutos > 0 && (
            <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              <span>{produto.tempo_preparo_minutos} min</span>
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
            <div className="shrink-0">
              {produto.preco_promocional ? (
                <div className="flex flex-col">
                  <span className="text-xs text-muted-foreground line-through">{formatCurrency(produto.preco)}</span>
                  <span className="font-bold text-primary">{formatCurrency(produto.preco_atual)}</span>
                </div>
              ) : (
                <span className="font-bold">{formatCurrency(produto.preco_atual)}</span>
              )}
            </div>

            {quantidade === 0 ? (
              <Button
                className="h-10 rounded-full px-4"
                disabled={!podeAdicionar}
                title={podeAdicionar ? undefined : "Loja fechada no momento"}
                onClick={() =>
                  addQuickItem({
                    produtoId: produto.id,
                    nome: produto.nome,
                    imagemUrl: produto.imagem_principal ?? undefined,
                    precoUnitario: Number(produto.preco_atual),
                  })
                }
              >
                {podeAdicionar ? "Adicionar" : "Loja fechada"}
              </Button>
            ) : (
              <div className="flex items-center gap-2 rounded-full border bg-muted/60 px-1">
                <button
                  onClick={() => decrementQuickItem(produto.id)}
                  className="rounded-full p-2.5 transition-colors hover:bg-surface"
                  aria-label="Diminuir quantidade"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-[1.25rem] text-center text-sm font-semibold">{quantidade}</span>
                <button
                  onClick={() =>
                    addQuickItem({
                      produtoId: produto.id,
                      nome: produto.nome,
                      imagemUrl: produto.imagem_principal ?? undefined,
                      precoUnitario: Number(produto.preco_atual),
                    })
                  }
                  disabled={!podeAdicionar}
                  title={podeAdicionar ? undefined : "Loja fechada no momento"}
                  className="rounded-full p-2.5 transition-colors hover:bg-surface disabled:pointer-events-none disabled:opacity-40"
                  aria-label="Aumentar quantidade"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <ProductModal produto={produto} open={modalOpen} onOpenChange={setModalOpen} />
    </>
  );
}
