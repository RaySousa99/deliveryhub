"use client";

import { useCategorias } from "@/lib/queries/catalog";
import { Skeleton } from "@/components/ui/skeleton";

function scrollToCategoria(slug: string) {
  document.getElementById(`categoria-${slug}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function CategoryIcons() {
  const { data: categorias, isLoading } = useCategorias();

  if (!isLoading && (!categorias || categorias.length === 0)) return null;

  return (
    <div className="mx-auto flex max-w-6xl flex-wrap justify-center gap-x-12 gap-y-8 px-4 py-10">
      {isLoading
        ? Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-2">
              <Skeleton className="h-16 w-16 rounded-full" />
              <Skeleton className="h-3 w-14" />
            </div>
          ))
        : categorias!.map((categoria) => (
            <button
              key={categoria.id}
              onClick={() => scrollToCategoria(categoria.slug)}
              className="group flex flex-col items-center gap-2.5"
            >
              <span className="flex h-16 w-16 items-center justify-center text-6xl leading-none transition-transform duration-200 group-hover:scale-110 group-active:scale-95">
                {categoria.icone || "🍽️"}
              </span>
              <span className="text-base font-semibold">{categoria.nome}</span>
              {categoria.produtos_count > 0 && (
                <span className="-mt-1.5 text-xs text-muted-foreground">{categoria.produtos_count} itens</span>
              )}
            </button>
          ))}
    </div>
  );
}
