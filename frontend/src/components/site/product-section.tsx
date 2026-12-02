"use client";

import { useEffect, useRef, useState } from "react";
import { useProdutos } from "@/lib/queries/catalog";
import { Skeleton } from "@/components/ui/skeleton";
import { Carousel, CarouselContent, CarouselControls, CarouselItem } from "@/components/ui/carousel";
import type { Categoria, Produto } from "@/types/api";
import { ProductCard } from "./product-card";

export function ProductSection({ categoria, preview }: { categoria: Categoria; preview: Produto[] }) {
  const [expandido, setExpandido] = useState(false);
  const [visivel, setVisivel] = useState(false);
  const section = useRef<HTMLElement>(null);
  const consulta = useProdutos({ categoriaSlug: categoria.slug }, expandido);
  const produtos = expandido ? consulta.data ?? preview : preview;
  const isLoading = expandido && consulta.isFetching && !consulta.data;
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {setVisivel(true);observer.disconnect();}
    }, {rootMargin:'500px'});
    if (section.current) observer.observe(section.current);
    return () => observer.disconnect();
  }, []);

  if (!isLoading && (!produtos || produtos.length === 0)) return null;

  return (
    <section ref={section} id={`categoria-${categoria.slug}`} className="mx-auto min-h-[420px] max-w-6xl px-4 py-8 scroll-mt-48 sm:scroll-mt-32">
      <div className="mb-4 flex items-end justify-between">
        <h2 className="text-xl font-bold tracking-tight">{categoria.nome}</h2>
        {categoria.produtos_count > 4 && (
          <button
            onClick={() => setExpandido((v) => !v)}
            className="text-sm font-semibold text-primary transition-opacity hover:opacity-70"
          >
            {expandido ? "Ver menos" : "Ver todos"}
          </button>
        )}
      </div>

      {(!visivel || isLoading) ? (
        <div className="flex gap-6 overflow-hidden">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-72 w-60 shrink-0 rounded-2xl" />
          ))}
        </div>
      ) : expandido ? (
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {produtos!.map((produto) => (
            <ProductCard key={produto.id} produto={produto} />
          ))}
        </div>
      ) : (
        <Carousel>
          <CarouselContent className="gap-6">
            {produtos!.map((produto) => (
              <CarouselItem key={produto.id} className="w-[47%] sm:w-[31%] lg:w-[23%]">
                <ProductCard produto={produto} />
              </CarouselItem>
            ))}
          </CarouselContent>
          {produtos!.length > 1 && <CarouselControls />}
        </Carousel>
      )}
      {consulta.error && <p role="alert" className="mt-3 text-sm text-red-600">Não foi possível carregar os produtos. <button onClick={() => consulta.refetch()} className="underline">Tentar novamente</button></p>}
    </section>
  );
}
