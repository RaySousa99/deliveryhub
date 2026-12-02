"use client";

import Link from "next/link";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useMe, useLogout } from "@/lib/queries/auth";
import { useCategorias } from "@/lib/queries/catalog";
import { useUiStore } from "@/store/ui";
import { ThemeToggle } from "./theme-toggle";

export function MobileMenu() {
  const isOpen = useUiStore((s) => s.isMobileMenuOpen);
  const setOpen = useUiStore((s) => s.setMobileMenuOpen);
  const { data: categorias } = useCategorias();
  const { data: me } = useMe();
  const logout = useLogout();

  function irParaCategoria(slug: string) {
    setOpen(false);
    setTimeout(() => document.getElementById(`categoria-${slug}`)?.scrollIntoView({ behavior: "smooth" }), 150);
  }

  return (
    <Sheet open={isOpen} onOpenChange={setOpen}>
      <SheetContent side="left" className="gap-6">
        <SheetHeader className="flex-row items-center justify-between">
          <SheetTitle>Menu</SheetTitle>
          <ThemeToggle />
        </SheetHeader>

        {!me ? (
          <div className="flex flex-col gap-3">
            <Button size="lg" className="h-12 rounded-full text-base" asChild onClick={() => setOpen(false)}>
              <Link href="/login">Entrar</Link>
            </Button>
            <Button size="lg" variant="outline" className="h-12 rounded-full text-base" asChild onClick={() => setOpen(false)}>
              <Link href="/cadastro">Registrar</Link>
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-between rounded-2xl bg-muted p-4">
            <div className="flex items-center gap-3">
              <Avatar className="h-11 w-11">
                <AvatarFallback>{me.nome.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-semibold">{me.nome}</p>
                <p className="text-xs text-muted-foreground">{me.email}</p>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={() => logout.mutate()}>
              Sair
            </Button>
          </div>
        )}

        <nav className="flex flex-col gap-1.5">
          {categorias?.map((categoria) => (
            <button
              key={categoria.id}
              onClick={() => irParaCategoria(categoria.slug)}
              className="flex items-center gap-3 rounded-xl px-3 py-3.5 text-left text-base font-medium transition-colors hover:bg-muted"
            >
              {categoria.icone && <span className="text-xl">{categoria.icone}</span>}
              {categoria.nome}
            </button>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
