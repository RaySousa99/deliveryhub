import { AdminSkeleton } from "@/components/admin/admin-skeleton";

/** Fallback do App Router pra troca de rota dentro do painel — aparece brevemente enquanto
 * o novo segmento carrega, antes da página assumir seu próprio skeleton (via isLoading). */
export default function AdminLoading() {
  return (
    <div className="flex flex-col gap-5">
      <AdminSkeleton className="h-9 w-48" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <AdminSkeleton key={i} className="h-28 w-full rounded-2xl" />
        ))}
      </div>
      <AdminSkeleton className="h-64 w-full rounded-2xl" />
    </div>
  );
}
