"use client";

import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { useFormasPagamentoAdmin } from "@/lib/queries/admin-payments";
import { FormaPagamentoCard } from "./forma-pagamento-card";

export function AbaPagamento() {
  const { data: formas, isLoading } = useFormasPagamentoAdmin();

  if (isLoading || !formas) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <AdminSkeleton key={i} className="h-24 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {formas.map((forma) => (
        <FormaPagamentoCard key={forma.id} forma={forma} />
      ))}
    </div>
  );
}
