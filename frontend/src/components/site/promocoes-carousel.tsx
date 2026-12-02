"use client";

import { useProdutos } from "@/lib/queries/catalog";
import { Skeleton } from "@/components/ui/skeleton";
import { Carousel, CarouselContent, CarouselControls, CarouselItem } from "@/components/ui/carousel";
import { ProductCard } from "./product-card";

export function PromocoesCarousel() {
  const { data: produtos, isLoading } = useProdutos({ emPromocao: true });

  if (!isLoading && (!produtos || produtos.length === 0)) return null;

  return (
    <section id="promocoes-do-dia" className="mx-auto max-w-6xl px-4 py-6 scroll-mt-48 sm:scroll-mt-32">
      <h2 className="mb-3 text-lg font-bold tracking-tight">Promoções do Dia</h2>

      {isLoading ? (
        <div className="flex gap-6 overflow-hidden">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-72 w-60 shrink-0 rounded-2xl" />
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
    </section>
  );
}
