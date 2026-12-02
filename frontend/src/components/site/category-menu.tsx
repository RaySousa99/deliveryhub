"use client";

import { Percent } from "lucide-react";
import { useEffect, useState } from "react";
import { useCategorias, useProdutos } from "@/lib/queries/catalog";
import { cn } from "@/lib/utils";

function scrollToCategoria(slug: string) {
  document.getElementById(`categoria-${slug}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function scrollToPromocoes() {
  document.getElementById("promocoes-do-dia")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function CategoryMenu() {
  const { data: categorias } = useCategorias();
  const { data: produtosEmPromocao } = useProdutos({ emPromocao: true });
  const [ativa, setAtiva] = useState<string | null>(null);

  useEffect(() => {
    if (!categorias || categorias.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visivel = entries.find((entry) => entry.isIntersecting);
        if (visivel) setAtiva(visivel.target.id.replace("categoria-", ""));
      },
      { rootMargin: "-190px 0px -70% 0px", threshold: 0 }
    );

    const elementos = categorias
      .map((c) => document.getElementById(`categoria-${c.slug}`))
      .filter((el): el is HTMLElement => Boolean(el));
    elementos.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [categorias]);

  if (!categorias || categorias.length === 0) return null;

  return (
    <nav
      aria-label="Menu principal"
      className="sticky top-[120px] z-30 border-b bg-background sm:top-[72px]"
    >
      <div className="no-scrollbar mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-3">
        {produtosEmPromocao && produtosEmPromocao.length > 0 && (
          <button
            onClick={scrollToPromocoes}
            className="flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground"
          >
            <Percent className="h-5 w-5 text-primary" />
            Promoções
          </button>
        )}

        {categorias.map((categoria) => {
          const isAtiva = ativa === categoria.slug;
          return (
            <button
              key={categoria.id}
              onClick={() => scrollToCategoria(categoria.slug)}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm transition-all duration-200",
                isAtiva ? "bg-primary/10 font-bold text-primary" : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <span className="text-lg leading-none">{categoria.icone || "🍽️"}</span>
              {categoria.nome}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
