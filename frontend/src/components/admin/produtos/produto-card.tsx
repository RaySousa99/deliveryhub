"use client";

import { Clock, Copy, Pencil, Trash2 } from "lucide-react";
import Image from "next/image";
import { mediaUrl } from "@/lib/api-client";
import { cn, formatCurrency, percentualDesconto } from "@/lib/utils";
import type { ProdutoAdminLista } from "@/types/admin-produtos";

interface ProdutoCardProps {
  produto: ProdutoAdminLista;
  onEditar: () => void;
  onDuplicar: () => void;
  onExcluir: () => void;
}

export function ProdutoCard({ produto, onEditar, onDuplicar, onExcluir }: ProdutoCardProps) {
  const desconto = percentualDesconto(produto.preco, produto.preco_promocional);

  return (
    <div className="flex animate-in flex-col overflow-hidden rounded-2xl border border-admin-border bg-admin-surface shadow-soft fade-in transition-shadow hover:shadow-soft-lg">
      <div className="relative aspect-[4/3] w-full bg-admin-muted">
        {produto.imagem_principal ? (
          <Image src={mediaUrl(produto.imagem_principal)!} alt={produto.nome} fill className="object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-admin-muted-foreground">Sem imagem</div>
        )}
        {desconto && (
          <span className="absolute left-2 top-2 rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold text-white shadow-soft">
            {desconto}% OFF
          </span>
        )}
        <div className="absolute right-2 top-2 flex flex-col items-end gap-1">
          {produto.destaque && (
            <span className="rounded-full bg-admin-primary px-2 py-0.5 text-[10px] font-bold text-white shadow-soft">
              Destaque
            </span>
          )}
          {produto.esgotado && (
            <span className="rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-soft">Esgotado</span>
          )}
          {!produto.disponivel && (
            <span className="rounded-full bg-zinc-700 px-2 py-0.5 text-[10px] font-bold text-white shadow-soft">Inativo</span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <span className="text-xs font-semibold uppercase tracking-wide text-admin-primary">{produto.categoria_nome}</span>
        <h3 className="line-clamp-1 font-bold text-admin-foreground">{produto.nome}</h3>
        {produto.descricao_curta && (
          <p className="line-clamp-2 text-sm text-admin-muted-foreground">{produto.descricao_curta}</p>
        )}

        <div className="mt-auto flex items-end justify-between pt-2">
          <div>
            {produto.preco_promocional ? (
              <div className="flex flex-col">
                <span className="text-xs text-admin-muted-foreground line-through">{formatCurrency(produto.preco)}</span>
                <span className="font-bold text-admin-foreground">{formatCurrency(produto.preco_atual)}</span>
              </div>
            ) : (
              <span className="font-bold text-admin-foreground">{formatCurrency(produto.preco_atual)}</span>
            )}
          </div>
          <span className="flex items-center gap-1 text-xs text-admin-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            {produto.tempo_preparo_minutos} min
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 divide-x divide-admin-border border-t border-admin-border text-xs font-semibold">
        <button
          type="button"
          onClick={onEditar}
          className={cn(
            "flex items-center justify-center gap-1.5 py-2.5 text-admin-foreground transition-colors hover:bg-admin-muted"
          )}
        >
          <Pencil className="h-3.5 w-3.5" />
          Editar
        </button>
        <button
          type="button"
          onClick={onDuplicar}
          className="flex items-center justify-center gap-1.5 py-2.5 text-admin-foreground transition-colors hover:bg-admin-muted"
        >
          <Copy className="h-3.5 w-3.5" />
          Duplicar
        </button>
        <button
          type="button"
          onClick={onExcluir}
          className="flex items-center justify-center gap-1.5 py-2.5 text-red-500 transition-colors hover:bg-red-50 dark:hover:bg-red-950/30"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Excluir
        </button>
      </div>
    </div>
  );
}
