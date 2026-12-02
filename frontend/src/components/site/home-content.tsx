"use client";

import { BannerCarousel } from "@/components/site/banner-carousel";
import { CategoryIcons } from "@/components/site/category-icons";
import { CategoryMenu } from "@/components/site/category-menu";
import { ProductSection } from "@/components/site/product-section";
import { PromocoesCarousel } from "@/components/site/promocoes-carousel";
import { StoreStatusBar } from "@/components/site/store-status-bar";
import { useVitrine } from "@/lib/queries/catalog";

export default function HomeContent() {
  const { data: categorias } = useVitrine();

  return (
    <div>
      <CategoryMenu />
      <BannerCarousel />
      <StoreStatusBar />
      <CategoryIcons />
      <PromocoesCarousel />

      <div id="produtos">
        {categorias?.map((categoria) => (
          <ProductSection key={categoria.id} categoria={categoria} preview={categoria.produtos_preview} />
        ))}
      </div>
    </div>
  );
}
