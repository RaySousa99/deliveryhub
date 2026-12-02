import { Skeleton } from "@/components/ui/skeleton";

/** Fallback do App Router pra troca de rota dentro do site — aparece brevemente enquanto o
 * novo segmento carrega, antes da página assumir seu próprio skeleton (via isLoading). */
export default function SiteLoading() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8">
      <Skeleton className="h-10 w-1/3 rounded-full" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-56 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
