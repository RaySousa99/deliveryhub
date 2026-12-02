"use client";

import { Pencil, Plus } from "lucide-react";
import { useCategoriasAdmin } from "@/lib/queries/admin-categorias";
import { cn } from "@/lib/utils";
import type { CategoriaAdmin } from "@/types/admin-produtos";

interface ProdutosHeaderProps {
  categoriaAtiva: string | null;
  onChangeCategoria: (slug: string | null) => void;
  onNovaCategoria: () => void;
  onEditarCategoria: (categoria: CategoriaAdmin) => void;
  onNovoProduto: () => void;
}

export function ProdutosHeader({
  categoriaAtiva,
  onChangeCategoria,
  onNovaCategoria,
  onEditarCategoria,
  onNovoProduto,
}: ProdutosHeaderProps) {
  const { data: categorias } = useCategoriasAdmin();
  const totalProdutos = categorias?.reduce((soma, c) => soma + c.produtos_count, 0) ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-admin-foreground">Produtos</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onNovaCategoria}
            className="flex h-10 items-center gap-2 rounded-lg border border-admin-border bg-admin-surface px-3.5 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
          >
            <Plus className="h-4 w-4" />
            Nova Categoria
          </button>
          <button
            type="button"
            onClick={onNovoProduto}
            className="flex h-10 items-center gap-2 rounded-lg bg-admin-primary px-3.5 text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Novo Produto
          </button>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => onChangeCategoria(null)}
          className={cn(
            "flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors",
            categoriaAtiva === null
              ? "border-admin-primary bg-admin-primary/10 text-admin-primary"
              : "border-admin-border text-admin-muted-foreground hover:bg-admin-muted"
          )}
        >
          🍽️ Todos ({totalProdutos})
        </button>
        {categorias?.map((categoria) => (
          <div
            key={categoria.id}
            className={cn(
              "group flex shrink-0 items-center gap-1 rounded-full border pl-3.5 pr-1.5 py-1 text-sm font-semibold transition-colors",
              categoriaAtiva === categoria.slug
                ? "border-admin-primary bg-admin-primary/10 text-admin-primary"
                : "border-admin-border text-admin-muted-foreground hover:bg-admin-muted"
            )}
          >
            <button type="button" onClick={() => onChangeCategoria(categoria.slug)} className="py-1">
              {categoria.icone || "🍽️"} {categoria.nome} ({categoria.produtos_count})
            </button>
            <button
              type="button"
              onClick={() => onEditarCategoria(categoria)}
              className="flex h-6 w-6 items-center justify-center rounded-full text-admin-muted-foreground opacity-0 transition-opacity hover:bg-admin-muted group-hover:opacity-100"
              aria-label={`Editar categoria ${categoria.nome}`}
            >
              <Pencil className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
