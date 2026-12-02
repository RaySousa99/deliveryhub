"use client";

import { Heart } from "lucide-react";
import Image from "next/image";
import { mediaUrl } from "@/lib/api-client";
import type { ClienteAdminDetalhe } from "@/types/admin-clientes";

export function AbaFavoritos({ cliente }: { cliente: ClienteAdminDetalhe }) {
  if (cliente.produtos_favoritos.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-10 text-center">
        <Heart className="h-8 w-8 text-admin-muted-foreground" />
        <p className="text-sm text-admin-muted-foreground">Ainda não há produtos comprados por este cliente.</p>
      </div>
    );
  }

  return (
    <div>
      <p className="mb-3 text-xs text-admin-muted-foreground">Produtos mais comprados por este cliente.</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {cliente.produtos_favoritos.map((produto) => (
          <div key={produto.produto_id} className="flex items-center gap-2.5 rounded-xl border border-admin-border p-2.5">
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-admin-muted">
              {produto.imagem && <Image src={mediaUrl(produto.imagem)!} alt={produto.nome} fill className="object-cover" />}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-admin-foreground">{produto.nome}</p>
              <p className="text-xs text-admin-muted-foreground">{produto.quantidade_total}x comprado</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
