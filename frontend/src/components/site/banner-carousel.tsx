"use client";

import Image from "next/image";
import Link from "next/link";
import { useBanners } from "@/lib/queries/store";
import { mediaUrl } from "@/lib/api-client";
import { Carousel, CarouselContent, CarouselDots, CarouselItem, CarouselOverlayArrows } from "@/components/ui/carousel";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { cn, formatCurrency } from "@/lib/utils";
import type { Banner } from "@/types/api";

function BannerConteudo({ banner, prioridade }: { banner: Banner; prioridade: boolean }) {
  const temTexto = Boolean(banner.titulo);

  return (
    <div className="relative flex h-[220px] w-full overflow-hidden rounded-2xl bg-muted shadow-soft md:h-[340px] lg:h-[460px]">
      {temTexto && (
        <div className="relative z-10 flex w-[55%] shrink-0 flex-col justify-center gap-2 bg-gradient-to-r from-surface via-surface to-transparent py-6 pl-6 pr-10 sm:w-[45%] sm:gap-3 sm:py-8 sm:pl-10">
          {banner.subtitulo && (
            <span className="w-fit rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary">
              Promoção exclusiva
            </span>
          )}
          <h3 className="text-xl font-extrabold leading-tight tracking-tight sm:text-3xl lg:text-4xl">{banner.titulo}</h3>
          {banner.subtitulo && <p className="hidden text-sm text-muted-foreground sm:block sm:text-base">{banner.subtitulo}</p>}
          {banner.preco_promocional && (
            <div className="flex items-center gap-2">
              {banner.preco_original && (
                <span className="text-sm text-muted-foreground line-through sm:text-base">
                  {formatCurrency(banner.preco_original)}
                </span>
              )}
              <span className="text-xl font-extrabold text-primary sm:text-3xl">{formatCurrency(banner.preco_promocional)}</span>
            </div>
          )}
          <Button size="lg" asChild className="mt-1 w-fit rounded-full">
            <Link href={banner.link || "#"}>{banner.texto_botao || "Peça agora"}</Link>
          </Button>
        </div>
      )}

      <div className={temTexto ? "relative flex-1" : "absolute inset-0"}>
        <Image
          src={mediaUrl(banner.imagem)!}
          alt={banner.titulo || "Banner"}
          fill
          priority={prioridade}
          className={cn("object-cover", banner.imagem_mobile && "hidden sm:block")}
          sizes="100vw"
        />
        {banner.imagem_mobile && (
          <Image
            src={mediaUrl(banner.imagem_mobile)!}
            alt={banner.titulo || "Banner"}
            fill
            priority={prioridade}
            className="object-cover sm:hidden"
            sizes="100vw"
          />
        )}
      </div>
    </div>
  );
}

export function BannerCarousel() {
  const { data: banners, isLoading } = useBanners();

  if (isLoading) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-2">
        <Skeleton className="h-[220px] w-full rounded-2xl md:h-[340px] lg:h-[460px]" />
      </section>
    );
  }

  if (!banners || banners.length === 0) return null;

  // Um único banner: exibe normalmente, sem o wrapper de carrossel (setas/pontos não fazem
  // sentido pra um item só). Vários banners: carrossel de verdade, com loop.
  if (banners.length === 1) {
    const banner = banners[0];
    const conteudo = <BannerConteudo banner={banner} prioridade />;
    return (
      <section className="mx-auto max-w-6xl px-4 py-2">
        {!banner.titulo && banner.link ? <Link href={banner.link}>{conteudo}</Link> : conteudo}
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-2">
      <Carousel options={{ loop: true }} className="group">
        <CarouselContent>
          {banners.map((banner, index) => {
            const conteudo = <BannerConteudo banner={banner} prioridade={index === 0} />;
            return (
              <CarouselItem key={banner.id} className="w-full">
                {!banner.titulo && banner.link ? <Link href={banner.link}>{conteudo}</Link> : conteudo}
              </CarouselItem>
            );
          })}
        </CarouselContent>
        <CarouselOverlayArrows />
        <CarouselDots />
      </Carousel>
    </section>
  );
}
