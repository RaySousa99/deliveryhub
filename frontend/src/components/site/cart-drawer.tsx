"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingCart, Trash2, UtensilsCrossed } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { mediaUrl } from "@/lib/api-client";
import { formatCurrency } from "@/lib/utils";
import { precoItem, useCartStore, useCartSubtotal } from "@/store/cart";
import { useUiStore } from "@/store/ui";

export function CartDrawer() {
  const isOpen = useUiStore((s) => s.isCartOpen);
  const setOpen = useUiStore((s) => s.setCartOpen);
  const items = useCartStore((s) => s.items);
  const updateQuantidade = useCartStore((s) => s.updateQuantidade);
  const removeItem = useCartStore((s) => s.removeItem);
  const subtotal = useCartSubtotal();

  return (
    <Sheet open={isOpen} onOpenChange={setOpen}>
      <SheetContent side="right">
        <SheetHeader>
          <SheetTitle>Seu carrinho</SheetTitle>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center text-muted-foreground">
            <ShoppingCart className="h-10 w-10" />
            <p className="text-sm">Seu carrinho está vazio.</p>
          </div>
        ) : (
          <>
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto">
              {items.map((item) => (
                <div key={item.chave} className="flex gap-3 border-b pb-4">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-muted">
                    {item.imagemUrl ? (
                      <Image src={mediaUrl(item.imagemUrl)!} alt={item.nome} fill className="object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <UtensilsCrossed className="h-5 w-5 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold">{item.nome}</p>
                      <button onClick={() => removeItem(item.chave)} aria-label="Remover item">
                        <Trash2 className="h-4 w-4 text-muted-foreground transition-colors hover:text-red-500" />
                      </button>
                    </div>
                    {item.adicionais.length > 0 && (
                      <p className="text-xs text-muted-foreground">{item.adicionais.map((a) => a.nome).join(", ")}</p>
                    )}
                    {item.observacao && (
                      <p className="text-xs italic text-muted-foreground">&quot;{item.observacao}&quot;</p>
                    )}
                    <div className="mt-1 flex items-center justify-between">
                      <div className="flex items-center gap-2 rounded-full border bg-muted/60 px-1">
                        <button
                          onClick={() => updateQuantidade(item.chave, item.quantidade - 1)}
                          className="rounded-full p-2 transition-colors hover:bg-surface"
                          aria-label="Diminuir"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-[1rem] text-center text-xs font-semibold">{item.quantidade}</span>
                        <button
                          onClick={() => updateQuantidade(item.chave, item.quantidade + 1)}
                          className="rounded-full p-2 transition-colors hover:bg-surface"
                          aria-label="Aumentar"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold">{formatCurrency(precoItem(item) * item.quantidade)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2 border-t pt-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Frete</span>
                <span className="text-muted-foreground">Calculado no checkout</span>
              </div>
              <div className="flex justify-between text-base font-semibold">
                <span>Total</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <Button size="lg" className="mt-2 rounded-full" asChild onClick={() => setOpen(false)}>
                <Link href="/checkout">Finalizar Pedido</Link>
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
