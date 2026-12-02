"use client";

import { Brand } from "@/components/brand";
import Link from "next/link";
import { Menu, MapPin, Search, ShoppingCart } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useMe, useLogout } from "@/lib/queries/auth";
import { useConfiguracaoLoja } from "@/lib/queries/store";
import { useProdutos } from "@/lib/queries/catalog";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { mediaUrl } from "@/lib/api-client";
import { formatCurrency } from "@/lib/utils";
import { useCartCount } from "@/store/cart";
import { useUiStore } from "@/store/ui";
import { ThemeToggle } from "./theme-toggle";
import { ProductModal } from './product-modal';
import type { Produto } from '@/types/api';

export function Header() {
  const { data: config } = useConfiguracaoLoja();
  const { data: me } = useMe();
  const logout = useLogout();
  const cartCount = useCartCount();
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const setMobileMenuOpen = useUiStore((s) => s.setMobileMenuOpen);

  const [searchInput, setSearchInput] = useState("");
  const [selecionado,setSelecionado]=useState<Produto|null>(null);
  const searchTerm = useDebouncedValue(searchInput, 300);
  const { data: resultados } = useProdutos({ search: searchTerm }, searchTerm.length >= 2);
  const showResultados = searchTerm.length >= 2;

  function irParaProduto(produto: Produto) {
    setSearchInput("");
    setSelecionado(produto);
  }

  return (
    <header className="sticky top-0 z-40 bg-surface">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:gap-5">
        <button
          type="button"
          className="rounded-full p-2 transition-colors hover:bg-muted md:hidden"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Abrir menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <Link href="/" className="flex min-w-0 flex-1 items-center gap-3 sm:flex-initial">
          <Brand config={config} className="min-w-0 truncate text-primary" imageClassName="h-12 min-w-0 w-auto max-w-full object-contain sm:h-14 sm:max-w-[220px]" priority />
          {config?.cidade && (
            <span className="hidden items-center gap-1 text-sm text-muted-foreground md:flex">
              <MapPin className="h-4 w-4" />
              {config.cidade} - {config.estado}
            </span>
          )}
        </Link>

        <div className="relative mx-auto hidden w-full max-w-md flex-1 sm:block">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Buscar produtos..."
            className="h-11 w-full rounded-full border bg-muted/60 pl-10 pr-4 text-sm outline-none transition-colors focus:border-primary focus:bg-surface focus:ring-2 focus:ring-primary/30"
          />
          {showResultados && (
            <div className="absolute left-0 right-0 top-14 max-h-80 overflow-y-auto rounded-2xl border bg-surface shadow-soft-lg">
              {resultados && resultados.length > 0 ? (
                resultados.map((produto) => (
                  <button
                    key={produto.id}
                    onClick={() => irParaProduto(produto)}
                    className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm transition-colors hover:bg-muted"
                  >
                    <span>{produto.nome}</span>
                    <span className="text-muted-foreground">{formatCurrency(produto.preco_atual)}</span>
                  </button>
                ))
              ) : (
                <p className="px-4 py-3 text-sm text-muted-foreground">Nenhum produto encontrado.</p>
              )}
            </div>
          )}
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1 sm:ml-0 sm:gap-2">
          <ThemeToggle />

          {me ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-full p-1 transition-colors hover:bg-muted" aria-label="Minha conta">
                  <Avatar>
                    {me.foto_perfil && <AvatarImage src={mediaUrl(me.foto_perfil)!} alt={me.nome} />}
                    <AvatarFallback>{me.nome.charAt(0).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <span className="hidden pr-1 text-sm font-medium md:inline">{me.nome.split(" ")[0]}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem disabled className="opacity-60">
                  {me.email}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/conta">Minha conta</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/conta/pedidos">Meus pedidos</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => logout.mutate()}>Sair</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">Entrar</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/cadastro">Registrar</Link>
              </Button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative rounded-full p-2 transition-colors hover:bg-muted"
            aria-label="Abrir carrinho"
          >
            <ShoppingCart className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-white shadow-soft">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="border-t px-4 py-2 sm:hidden">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Buscar produtos..."
            className="h-10 w-full rounded-full border bg-muted/60 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-primary/30"
          />
          {showResultados && <div className="absolute left-0 right-0 top-12 max-h-80 overflow-y-auto rounded-2xl border bg-surface shadow-soft-lg">
            {resultados?.length ? resultados.map(produto=><button key={produto.id} onClick={()=>irParaProduto(produto)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm hover:bg-muted"><span>{produto.nome}</span><span className="shrink-0 text-muted-foreground">{formatCurrency(produto.preco_atual)}</span></button>) : <p className="px-4 py-3 text-sm text-muted-foreground">Nenhum produto encontrado.</p>}
          </div>}
        </div>
      </div>
      {selecionado&&<ProductModal produto={selecionado} open onOpenChange={aberto=>{if(!aberto)setSelecionado(null);}} />}
    </header>
  );
}
