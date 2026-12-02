"use client";

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, Plus, Receipt } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { usePedidos } from '@/lib/queries/orders';
import { STATUS_COR, STATUS_LABEL, TIPO_ATENDIMENTO_LABEL, formatarDataHora } from '@/lib/pedido-labels';
import { cn, formatCurrency } from '@/lib/utils';

export default function ContaPedidosPage() {
  const [pagina,setPagina]=useState(1);
  const consulta=usePedidos(pagina);
  const pedidos=consulta.data?.results??[];

  return <div className="flex flex-col gap-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">Histórico de pedidos</h2><p className="mt-1 text-sm text-muted-foreground">{consulta.data?`${consulta.data.count} pedido${consulta.data.count===1?'':'s'} no seu histórico`:'Acompanhe suas compras e consulte os detalhes.'}</p></div><Button asChild size="sm" className="rounded-full"><Link href="/"><Plus className="h-4 w-4"/>Novo pedido</Link></Button></div>
    {consulta.isLoading ? <div className="flex flex-col gap-3"><Skeleton className="h-40 rounded-2xl"/><Skeleton className="h-40 rounded-2xl"/></div> : consulta.isError ? <div role="alert" className="rounded-2xl border bg-surface p-6 text-sm"><p>Não foi possível carregar seus pedidos.</p><Button variant="outline" className="mt-3" onClick={()=>consulta.refetch()}>Tentar novamente</Button></div> : pedidos.length===0 ? <div className="flex flex-col items-center gap-3 rounded-2xl border bg-surface p-6 text-center shadow-soft sm:p-8"><Receipt className="h-9 w-9 text-muted-foreground"/><h3 className="font-bold">Nenhum pedido ainda</h3><p className="max-w-sm text-sm text-muted-foreground">Seus pedidos aparecerão aqui assim que você fizer o primeiro.</p><Button asChild className="mt-1 rounded-full"><Link href="/">Ver cardápio</Link></Button></div> : <>
      {pedidos.map(pedido=><article key={pedido.numero} className="min-w-0 rounded-2xl border bg-surface p-4 shadow-soft sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h3 className="break-all font-bold">Pedido Nº {pedido.numero}</h3><p className="mt-1 text-xs text-muted-foreground">{formatarDataHora(pedido.criado_em)}</p></div><span className={cn('rounded-full px-3 py-1 text-xs font-semibold',STATUS_COR[pedido.status]??'bg-muted text-muted-foreground')}>{STATUS_LABEL[pedido.status]??pedido.status}</span></div>
        <p className="mt-3 break-words text-sm text-muted-foreground">{pedido.itens.slice(0,2).map(item=>`${item.quantidade}x ${item.nome_produto}`).join(' · ')}{pedido.itens.length>2?` e mais ${pedido.itens.length-2}`:''}</p>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground"><span>{TIPO_ATENDIMENTO_LABEL[pedido.tipo_atendimento]}</span><span className="break-words">{pedido.forma_pagamento_nome}</span><span>{pedido.itens.length} {pedido.itens.length===1?'item':'itens'}</span></div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3"><p className="font-bold">{formatCurrency(pedido.total)}</p><Button asChild variant="outline" size="sm" className="rounded-full"><Link href={`/conta/pedidos/${pedido.numero}`}>Ver detalhes<ArrowRight className="h-3.5 w-3.5"/></Link></Button></div>
      </article>)}
      {(consulta.data?.previous || consulta.data?.next)&&<nav aria-label="Paginação dos pedidos" className="flex flex-wrap items-center justify-between gap-3 pt-2"><Button variant="outline" size="sm" disabled={!consulta.data?.previous || consulta.isFetching} onClick={()=>setPagina(p=>p-1)}><ArrowLeft className="h-4 w-4"/>Anterior</Button><span className="text-sm text-muted-foreground">Página {pagina}</span><Button variant="outline" size="sm" disabled={!consulta.data?.next || consulta.isFetching} onClick={()=>setPagina(p=>p+1)}>Próxima<ArrowRight className="h-4 w-4"/></Button></nav>}
    </>}
  </div>;
}
