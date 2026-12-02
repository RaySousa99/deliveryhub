"use client";

import Link from 'next/link';
import { Heart, MapPin, Plus, Receipt } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '@/lib/queries/auth';
import { useEnderecos, useFavoritos } from '@/lib/queries/customers';
import { usePedidos } from '@/lib/queries/orders';
import { STATUS_LABEL, formatarDataHora } from '@/lib/pedido-labels';
import { formatCurrency } from '@/lib/utils';

export default function ContaInicioPage() {
  const {data:me}=useMe();
  const pedidos=usePedidos();
  const enderecos=useEnderecos();
  const favoritos=useFavoritos();
  const ultimoPedido=pedidos.data?.results[0];
  const enderecoPrincipal=enderecos.data?.find(e=>e.padrao)??enderecos.data?.[0];
  const atalhos=[
    {href:'/conta/pedidos',label:'Pedidos',valor:pedidos.data?.count,loading:pedidos.isLoading,icon:Receipt},
    {href:'/conta/favoritos',label:'Favoritos',valor:favoritos.data?.length,loading:favoritos.isLoading,icon:Heart},
    {href:'/conta/enderecos',label:'Endereços',valor:enderecos.data?.length,loading:enderecos.isLoading,icon:MapPin},
  ];

  return <div className="flex flex-col gap-4">
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-surface p-5 shadow-soft">
      <div className="min-w-0"><h2 className="break-words text-lg font-bold">Olá, {me?.nome.split(' ')[0]}!</h2><p className="mt-1 text-sm text-muted-foreground">Seus pedidos e preferências em um só lugar.</p></div>
      <Button asChild className="rounded-full"><Link href="/"><Plus className="h-4 w-4"/>Novo pedido</Link></Button>
    </section>
    <div className="grid grid-cols-3 gap-3">
      {atalhos.map(item=>{const Icon=item.icon;return <Link key={item.href} href={item.href} className="min-w-0 rounded-2xl border bg-surface p-3 shadow-soft transition-colors hover:border-primary sm:p-4"><div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Icon className="hidden h-3.5 w-3.5 shrink-0 sm:block"/><span>{item.label}</span></div><p className="mt-2 text-2xl font-bold">{item.loading?'—':item.valor??'—'}</p></Link>;})}
    </div>
    <section className="rounded-2xl border bg-surface p-5 shadow-soft">
      <div className="mb-4 flex items-center justify-between gap-3"><h2 className="font-bold">Último pedido</h2><Link href="/conta/pedidos" className="text-sm font-semibold text-primary hover:underline">Ver pedidos</Link></div>
      {pedidos.isLoading ? <Skeleton className="h-20 rounded-xl"/> : pedidos.isError ? <div role="alert" className="text-sm"><p>Não foi possível consultar seus pedidos.</p><button onClick={()=>pedidos.refetch()} className="mt-2 text-primary underline">Tentar novamente</button></div> : ultimoPedido ? <Link href={`/conta/pedidos/${ultimoPedido.numero}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 transition-colors hover:bg-muted"><div className="min-w-0"><p className="break-all font-semibold">Pedido Nº {ultimoPedido.numero}</p><p className="mt-1 text-xs text-muted-foreground">{formatarDataHora(ultimoPedido.criado_em)}</p></div><div><p className="font-bold">{formatCurrency(ultimoPedido.total)}</p><p className="text-xs font-medium text-primary">{STATUS_LABEL[ultimoPedido.status]??ultimoPedido.status}</p></div></Link> : <div className="flex flex-col items-center gap-2 py-5 text-center"><Receipt className="h-7 w-7 text-muted-foreground"/><p className="text-sm text-muted-foreground">Você ainda não fez nenhum pedido.</p><Link href="/" className="text-sm font-semibold text-primary hover:underline">Explorar o cardápio</Link></div>}
    </section>
    <Link href="/conta/enderecos" className="flex items-start gap-3 rounded-2xl border bg-surface p-4 text-sm transition-colors hover:bg-muted"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary"/><div className="min-w-0"><p className="font-semibold">Endereço principal</p><p className="mt-1 break-words text-muted-foreground">{enderecos.isLoading?'Carregando...':enderecoPrincipal?`${enderecoPrincipal.logradouro}, ${enderecoPrincipal.numero} — ${enderecoPrincipal.bairro}`:'Adicione um endereço para facilitar seus próximos pedidos.'}</p></div></Link>
  </div>;
}
