"use client";

import { Brand } from "@/components/brand";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useConfiguracaoLoja } from "@/lib/queries/store";
import { useAdminUiStore } from "@/store/admin-ui";
import { cn } from "@/lib/utils";
import { ADMIN_NAV_ITEMS } from "./admin-nav-items";
import { useAdminMe } from '@/lib/queries/admin-auth';
import { podeAbrir } from '@/lib/admin-access';
import { useAdminPortalContainer } from "./use-admin-portal-container";

function SidebarNav({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const {data:me}=useAdminMe();
  const pathname = usePathname();
  const { data: config } = useConfiguracaoLoja();

  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex items-center px-4 py-5", collapsed && "justify-center px-2")}>
        <Brand config={config} compact={collapsed} className="text-sm font-bold text-white" imageClassName={collapsed ? "h-8 w-8 rounded-lg bg-white/95 p-1 object-contain" : "h-8 w-auto max-w-[200px] object-contain object-left"} priority />
      </div>

      <nav className="flex flex-1 flex-col gap-1 px-2">
        {ADMIN_NAV_ITEMS.filter((item)=>me&&podeAbrir(me,item.href)).map((item) => {
          const ativo = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              title={collapsed ? item.label : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                collapsed && "justify-center px-0",
                ativo ? "bg-admin-primary text-white" : "text-admin-sidebar-muted hover:bg-white/5 hover:text-white"
              )}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function AdminSidebarDesktop() {
  const { sidebarCollapsed, toggleSidebarCollapsed } = useAdminUiStore();

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-white/10 bg-admin-sidebar transition-all duration-200 md:flex",
        sidebarCollapsed ? "w-[72px]" : "w-64"
      )}
    >
      <SidebarNav collapsed={sidebarCollapsed} />
      <button
        type="button"
        onClick={toggleSidebarCollapsed}
        className="mx-2 mb-4 flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium text-admin-sidebar-muted transition-colors hover:bg-white/5 hover:text-white"
        aria-label={sidebarCollapsed ? "Expandir menu" : "Recolher menu"}
      >
        {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        {!sidebarCollapsed && "Recolher"}
      </button>
    </aside>
  );
}

export function AdminSidebarMobile() {
  const { mobileSidebarOpen, setMobileSidebarOpen } = useAdminUiStore();
  const portalContainer = useAdminPortalContainer();

  return (
    <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
      <SheetContent
        container={portalContainer}
        side="left"
        className="w-64 border-white/10 bg-admin-sidebar p-0"
        style={{ borderColor: "var(--admin-border)" }}
      >
        <SidebarNav collapsed={false} onNavigate={() => setMobileSidebarOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}
