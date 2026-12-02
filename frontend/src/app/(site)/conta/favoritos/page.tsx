"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductCard } from "@/components/site/product-card";
import { useFavoritos } from "@/lib/queries/customers";

export default function ContaFavoritosPage() {
  const { data: favoritos, isLoading } = useFavoritos();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 min-[380px]:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (!favoritos || favoritos.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border bg-surface p-6 text-center shadow-soft sm:p-8">
        <Heart className="h-10 w-10 text-muted-foreground" />
        <h2 className="font-bold">Nenhum favorito ainda</h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          Toque no coração de um produto no cardápio para salvá-lo aqui e pedir com mais rapidez da próxima vez.
        </p>
        <Button asChild className="mt-2 rounded-full">
          <Link href="/">Ver cardápio</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 min-[380px]:grid-cols-2 lg:grid-cols-3">
      {favoritos.map((favorito) => (
        <ProductCard key={favorito.id} produto={favorito.produto} />
      ))}
    </div>
  );
}
