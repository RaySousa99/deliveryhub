import { QueryClient, HydrationBoundary, dehydrate } from '@tanstack/react-query';
import HomeContent from '@/components/site/home-content';
import { paginasPublicas } from '@/lib/public-data';

export default async function HomePage() {
  const base = process.env.INTERNAL_API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1';
  const client = new QueryClient();
  await Promise.allSettled([
    client.prefetchQuery({queryKey:['banners'],queryFn:()=>paginasPublicas(base,'/banners/?ordering=ordem')}),
    client.prefetchQuery({queryKey:['produtos',{emPromocao:true}],queryFn:()=>paginasPublicas(base,'/produtos/?em_promocao=true')}),
  ]);
  return <HydrationBoundary state={dehydrate(client)}><HomeContent /></HydrationBoundary>;
}
