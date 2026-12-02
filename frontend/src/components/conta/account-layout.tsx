"use client";

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowLeft, Heart, LayoutDashboard, LogOut, MapPin, Receipt, Settings, ShieldCheck } from 'lucide-react';
import { useLogout, useMe } from '@/lib/queries/auth';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { mediaUrl } from '@/lib/api-client';
import { cn } from '@/lib/utils';

const itens=[
  {href:'/conta',label:'Visão geral',title:'Minha conta',icon:LayoutDashboard},
  {href:'/conta/pedidos',label:'Meus pedidos',title:'Meus pedidos',icon:Receipt},
  {href:'/conta/enderecos',label:'Endereços',title:'Meus endereços',icon:MapPin},
  {href:'/conta/favoritos',label:'Favoritos',title:'Meus favoritos',icon:Heart},
  {href:'/conta/perfil',label:'Configurações',title:'Configurações da conta',icon:Settings},
  {href:'/conta/seguranca',label:'Segurança',title:'Segurança da conta',icon:ShieldCheck},
];

export function AccountLayout({children}:{children:React.ReactNode}) {
  const {data:me,isLoading,isError,refetch}=useMe();
  const pathname=usePathname();
  const router=useRouter();
  const logout=useLogout();
  const [erroSaida,setErroSaida]=useState('');
  const ativo=(href:string)=>href==='/conta' ? pathname===href : pathname===href || pathname.startsWith(href+'/');
  const pagina=itens.find(item=>ativo(item.href))??itens[0];

  useEffect(()=>{if(!isLoading && !isError && !me)router.replace('/login');},[isLoading,isError,me,router]);

  async function sair() {
    setErroSaida('');
    try {await logout.mutateAsync();router.replace('/login');}
    catch {setErroSaida('Não foi possível sair. Tente novamente.');}
  }

  if(isError)return <div className="mx-auto max-w-6xl px-4 py-8" role="alert"><p>Não foi possível carregar sua conta.</p><button onClick={()=>refetch()} className="mt-2 text-primary underline">Tentar novamente</button></div>;
  if(isLoading || !me)return <div className="mx-auto w-full max-w-6xl px-4 py-6" aria-label="Carregando sua conta"><Skeleton className="mb-5 h-7 w-44"/><div className="grid gap-5 md:grid-cols-[224px_minmax(0,1fr)]"><Skeleton className="h-48 rounded-2xl"/><Skeleton className="h-64 rounded-2xl"/></div></div>;

  return <div data-testid="account-shell" className="mx-auto w-full max-w-6xl px-4 py-6 sm:py-8">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{pagina.title}</h1>
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4"/>Voltar à loja</Link>
    </div>
    <div className="grid items-start gap-5 md:grid-cols-[224px_minmax(0,1fr)]">
      <aside className="min-w-0 rounded-2xl border bg-surface p-2 shadow-soft md:sticky md:top-24 md:p-3">
        <div className="mb-3 hidden items-center gap-3 border-b px-2 pb-4 pt-1 md:flex">
          <Avatar className="h-10 w-10 shrink-0">{me.foto_perfil&&<AvatarImage src={mediaUrl(me.foto_perfil)!} alt={me.nome}/>}<AvatarFallback>{me.nome.charAt(0).toUpperCase()}</AvatarFallback></Avatar>
          <div className="min-w-0"><p className="truncate text-sm font-semibold">{me.nome}</p><p className="truncate text-xs text-muted-foreground">{me.email}</p></div>
        </div>
        <nav aria-label="Menu da conta" className="grid grid-cols-2 gap-1 sm:grid-cols-3 md:flex md:flex-col">
          {itens.map(item=>{const Icon=item.icon;return <Link key={item.href} href={item.href} aria-current={ativo(item.href)?'page':undefined} className={cn('flex min-h-11 min-w-0 items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors sm:text-sm',ativo(item.href)?'bg-primary text-primary-foreground':'text-muted-foreground hover:bg-muted hover:text-foreground')}><Icon className="h-4 w-4 shrink-0"/><span className="truncate">{item.label}</span></Link>;})}
        </nav>
        <button type="button" onClick={sair} disabled={logout.isPending} className="mt-2 flex min-h-10 w-full items-center gap-2 rounded-xl border-t px-3 py-2.5 text-left text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/30"><LogOut className="h-4 w-4"/>{logout.isPending?'Saindo...':'Sair da conta'}</button>
        {erroSaida&&<p role="alert" className="px-2 text-xs text-red-600">{erroSaida}</p>}
      </aside>
      <div data-testid="account-content" className="min-w-0">{children}</div>
    </div>
  </div>;
}
