"use client";

import { PackageSearch } from "lucide-react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import type { ProdutoAdminLista } from "@/types/admin-produtos";
import { ProdutoCard } from "./produto-card";

interface ProdutosGridProps {
  produtos: ProdutoAdminLista[];
  carregando: boolean;
  onEditar: (produto: ProdutoAdminLista) => void;
  onDuplicar: (produto: ProdutoAdminLista) => void;
  onExcluir: (produto: ProdutoAdminLista) => void;
}

export function ProdutosGrid({ produtos, carregando, onEditar, onDuplicar, onExcluir }: ProdutosGridProps) {
  if (carregando && produtos.length === 0) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <AdminSkeleton key={i} className="h-80 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  if (produtos.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-admin-border py-16 text-center">
        <PackageSearch className="h-10 w-10 text-admin-muted-foreground" />
        <p className="text-sm text-admin-muted-foreground">Nenhum produto encontrado.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {produtos.map((produto) => (
        <ProdutoCard
          key={produto.id}
          produto={produto}
          onEditar={() => onEditar(produto)}
          onDuplicar={() => onDuplicar(produto)}
          onExcluir={() => onExcluir(produto)}
        />
      ))}
    </div>
  );
}
