"use client";

import useEmblaCarousel, { type UseEmblaCarouselType } from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type EmblaApi = UseEmblaCarouselType[1];
type EmblaOptions = NonNullable<Parameters<typeof useEmblaCarousel>[0]>;

const CarouselContext = createContext<{
  emblaRef: UseEmblaCarouselType[0];
  api: EmblaApi;
  canScrollPrev: boolean;
  canScrollNext: boolean;
  scrollPrev: () => void;
  scrollNext: () => void;
  selectedIndex: number;
  scrollSnaps: number[];
  scrollTo: (index: number) => void;
} | null>(null);

function useCarousel() {
  const ctx = useContext(CarouselContext);
  if (!ctx) throw new Error("useCarousel deve ser usado dentro de <Carousel>");
  return ctx;
}

export function Carousel({
  className,
  children,
  options,
}: {
  className?: string;
  children: React.ReactNode;
  options?: EmblaOptions;
}) {
  const [emblaRef, api] = useEmblaCarousel({ loop: false, align: "start", ...options });
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scrollSnaps, setScrollSnaps] = useState<number[]>([]);

  const onSelect = useCallback((emblaApi: EmblaApi) => {
    if (!emblaApi) return;
    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, []);

  useEffect(() => {
    if (!api) return;
    setScrollSnaps(api.scrollSnapList());
    onSelect(api);
    api.on("select", onSelect).on("reInit", onSelect);
  }, [api, onSelect]);

  return (
    <CarouselContext.Provider
      value={{
        emblaRef,
        api,
        canScrollPrev,
        canScrollNext,
        scrollPrev: () => api?.scrollPrev(),
        scrollNext: () => api?.scrollNext(),
        selectedIndex,
        scrollSnaps,
        scrollTo: (index) => api?.scrollTo(index),
      }}
    >
      <div className={cn("relative", className)}>{children}</div>
    </CarouselContext.Provider>
  );
}

export function CarouselContent({ className, children }: { className?: string; children: React.ReactNode }) {
  const { emblaRef } = useCarousel();
  return (
    <div ref={emblaRef} className="overflow-hidden">
      <div className={cn("flex gap-4", className)}>{children}</div>
    </div>
  );
}

export function CarouselItem({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("min-w-0 shrink-0 grow-0", className)}>{children}</div>;
}

export function CarouselControls() {
  const { canScrollPrev, canScrollNext, scrollPrev, scrollNext } = useCarousel();
  return (
    <div className="mt-3 flex justify-end gap-2">
      <button
        type="button"
        onClick={scrollPrev}
        disabled={!canScrollPrev}
        className="rounded-full border bg-surface p-2 transition-opacity hover:bg-muted disabled:opacity-30"
        aria-label="Anterior"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={scrollNext}
        disabled={!canScrollNext}
        className="rounded-full border bg-surface p-2 transition-opacity hover:bg-muted disabled:opacity-30"
        aria-label="Próximo"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

/** Setas discretas sobrepostas às laterais — usado no banner principal. */
export function CarouselOverlayArrows() {
  const { canScrollPrev, canScrollNext, scrollPrev, scrollNext } = useCarousel();
  return (
    <>
      <button
        type="button"
        onClick={scrollPrev}
        disabled={!canScrollPrev}
        className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/80 p-2 text-zinc-900 opacity-0 shadow-soft backdrop-blur transition-opacity duration-200 hover:bg-white disabled:pointer-events-none disabled:opacity-0 group-hover:opacity-100"
        aria-label="Anterior"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={scrollNext}
        disabled={!canScrollNext}
        className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/80 p-2 text-zinc-900 opacity-0 shadow-soft backdrop-blur transition-opacity duration-200 hover:bg-white disabled:pointer-events-none disabled:opacity-0 group-hover:opacity-100"
        aria-label="Próximo"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </>
  );
}

export function CarouselDots({ className }: { className?: string }) {
  const { scrollSnaps, selectedIndex, scrollTo } = useCarousel();
  if (scrollSnaps.length <= 1) return null;

  return (
    <div className={cn("absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5", className)}>
      {scrollSnaps.map((_, index) => (
        <button
          key={index}
          onClick={() => scrollTo(index)}
          aria-label={`Ir para item ${index + 1}`}
          className={cn(
            "h-1.5 rounded-full transition-all duration-200",
            index === selectedIndex ? "w-5 bg-white" : "w-1.5 bg-white/60"
          )}
        />
      ))}
    </div>
  );
}
