"use client";

import { useRouter, usePathname } from "next/navigation";
import { podeAbrir } from '@/lib/admin-access';
import { useEffect } from "react";
import { AdminHeader } from "@/components/admin/admin-header";
import { AdminSidebarDesktop, AdminSidebarMobile } from "@/components/admin/admin-sidebar";
import { useAdminMe } from "@/lib/queries/admin-auth";
import { useAdminUiStore } from "@/store/admin-ui";
import { cn } from "@/lib/utils";

export default function AdminPainelLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname=usePathname();
  const { data: me, isLoading } = useAdminMe();
  const sidebarCollapsed = useAdminUiStore((s) => s.sidebarCollapsed);

  useEffect(() => {
    if (!isLoading && !me) {
      router.replace("/admin/login");
    }
  }, [isLoading, me, router]);

  if (isLoading || !me) {
    return <div className="min-h-screen bg-admin-background" />;
  }

  return (
    <div className="min-h-screen bg-admin-background">
      <div className="admin-print-hide">
        <AdminSidebarDesktop />
        <AdminSidebarMobile />
      </div>

      <div className={cn("transition-all duration-200", sidebarCollapsed ? "md:pl-[72px]" : "md:pl-64")}>
        <div className="admin-print-hide">
          <AdminHeader />
        </div>
        <main className="p-4 sm:p-6">{podeAbrir(me,pathname)?children:<div role="alert"><h1 className="text-xl font-semibold">Acesso restrito</h1><p>Seu cargo não permite acessar esta área. Escolha uma opção disponível no menu.</p></div>}</main>
      </div>
    </div>
  );
}
