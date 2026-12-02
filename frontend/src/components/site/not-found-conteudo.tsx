"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LayoutDashboard, Home, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NotFoundIllustration } from "@/components/site/not-found-illustration";
import { useAdminMe } from "@/lib/queries/admin-auth";

export function NotFoundConteudo() {
  const router = useRouter();
  const { data: admin } = useAdminMe();

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 py-16 text-center">
      <NotFoundIllustration className="h-40 w-40 text-primary" />
      <h1 className="mt-4 text-2xl font-extrabold tracking-tight">Página não encontrada</h1>
      <p className="mt-2 text-muted-foreground">
        O link que você seguiu pode estar quebrado, ou a página pode ter sido removida.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <Button variant="outline" onClick={() => router.back()} className="rounded-full">
          <ArrowLeft className="h-4 w-4" />
          Página anterior
        </Button>
        <Button asChild className="rounded-full">
          <Link href="/">
            <Home className="h-4 w-4" />
            Página inicial
          </Link>
        </Button>
        {admin && (
          <Button asChild variant="secondary" className="rounded-full">
            <Link href="/admin/dashboard">
              <LayoutDashboard className="h-4 w-4" />
              Ir para o Dashboard
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}
