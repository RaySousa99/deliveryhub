"use client";

import Image from "next/image";
import { UtensilsCrossed } from "lucide-react";
import { mediaUrl } from "@/lib/api-client";
import { formatCurrency } from "@/lib/utils";
import { precoItem, type CartItem } from "@/store/cart";

interface OrderSummaryProps {
  itens: CartItem[];
  subtotal: number;
  taxaEntrega: number | null;
  desconto: number;
  total: number;
  mostrarFrete: boolean;
}

export function OrderSummary({ itens, subtotal, taxaEntrega, desconto, total, mostrarFrete }: OrderSummaryProps) {
  return (
    <div className="rounded-2xl border bg-surface p-5 shadow-soft">
      <h2 className="mb-4 font-bold">Resumo do pedido</h2>

      <div className="flex flex-col gap-4">
        {itens.map((item) => (
          <div key={item.chave} className="flex gap-3">
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-muted">
              {item.imagemUrl ? (
                <Image src={mediaUrl(item.imagemUrl)!} alt={item.nome} fill className="object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <UtensilsCrossed className="h-5 w-5 text-muted-foreground" />
                </div>
              )}
            </div>
            <div className="flex flex-1 flex-col gap-0.5 text-sm">
              <div className="flex items-start justify-between gap-2">
                <span className="font-medium">
                  {item.quantidade}x {item.nome}
                </span>
                <span className="shrink-0 font-semibold">{formatCurrency(precoItem(item) * item.quantidade)}</span>
              </div>
              {item.adicionais.length > 0 && (
                <p className="text-xs text-muted-foreground">{item.adicionais.map((a) => a.nome).join(", ")}</p>
              )}
              {item.observacao && <p className="text-xs italic text-muted-foreground">&quot;{item.observacao}&quot;</p>}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-col gap-1.5 border-t pt-4 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Subtotal</span>
          <span>{formatCurrency(subtotal)}</span>
        </div>
        {mostrarFrete && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Frete</span>
            <span>{taxaEntrega === null ? "A calcular" : taxaEntrega === 0 ? "Grátis" : formatCurrency(taxaEntrega)}</span>
          </div>
        )}
        {desconto > 0 && (
          <div className="flex justify-between text-primary">
            <span>Desconto</span>
            <span>- {formatCurrency(desconto)}</span>
          </div>
        )}
        <div className="mt-1 flex justify-between border-t pt-2 text-base font-bold">
          <span>Total</span>
          <span>{formatCurrency(total)}</span>
        </div>
      </div>
    </div>
  );
}
