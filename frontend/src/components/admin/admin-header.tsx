"use client";

import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, Search } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AdminNotificationsBell } from "@/components/admin/admin-notifications-bell";
import { AdminThemeToggle } from "@/components/admin/admin-theme-toggle";
import { useAdminPortalContainer } from "@/components/admin/use-admin-portal-container";
import { useAdminLogout, useAdminMe } from "@/lib/queries/admin-auth";
import { useAdminUiStore } from "@/store/admin-ui";
import { ADMIN_NAV_ITEMS } from "./admin-nav-items";

function useBreadcrumb() {
  const pathname = usePathname();
  const item = ADMIN_NAV_ITEMS.find((i) => pathname === i.href || pathname.startsWith(`${i.href}/`));
  return item?.label ?? "Painel";
}

export function AdminHeader() {
  const router = useRouter();
  const breadcrumb = useBreadcrumb();
  const { data: me } = useAdminMe();
  const logout = useAdminLogout();
  const setMobileSidebarOpen = useAdminUiStore((s) => s.setMobileSidebarOpen);
  const portalContainer = useAdminPortalContainer();

  async function sair() {
    await logout.mutateAsync();
    router.push("/admin/login");
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-admin-border bg-admin-surface px-4 sm:px-6">
      <button
        type="button"
        onClick={() => setMobileSidebarOpen(true)}
        className="flex h-9 w-9 items-center justify-center rounded-lg text-admin-muted-foreground hover:bg-admin-muted md:hidden"
        aria-label="Abrir menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="flex items-center gap-2 text-sm">
        <span className="font-semibold text-admin-foreground">{breadcrumb}</span>
      </div>

      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        <div className="relative hidden sm:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-admin-muted-foreground" />
          <input
            disabled
            placeholder="Buscar (em breve)"
            className="h-9 w-52 rounded-lg border border-admin-border bg-admin-muted/60 pl-9 pr-3 text-sm text-admin-foreground placeholder:text-admin-muted-foreground outline-none disabled:cursor-not-allowed"
          />
        </div>

        <AdminNotificationsBell portalContainer={portalContainer} />

        <AdminThemeToggle />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 rounded-lg p-1 pr-2 transition-colors hover:bg-admin-muted" aria-label="Minha conta">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-admin-primary text-xs">{(me?.nome ?? "A").charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="hidden text-left text-sm leading-tight sm:block">
                <span className="block font-medium text-admin-foreground">{me?.nome?.split(" ")[0] ?? "Admin"}</span>
                {me?.cargo && <span className="block text-xs text-admin-muted-foreground">{me.cargo}</span>}
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            container={portalContainer}
            align="end"
            className="w-56 bg-admin-surface"
            style={{ borderColor: "var(--admin-border)" }}
          >
            <DropdownMenuItem disabled className="flex-col items-start opacity-60">
              <span className="font-medium">{me?.nome}</span>
              <span className="text-xs">{me?.email}</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator style={{ backgroundColor: "var(--admin-border)" }} />
            <DropdownMenuItem onClick={sair} className="text-red-500 hover:!bg-red-50 dark:hover:!bg-red-950/30">
              <LogOut className="mr-2 h-4 w-4" />
              Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
