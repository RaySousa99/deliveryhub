import { AccountThemeSync } from "@/components/site/account-theme-sync";
import { CartDrawer } from "@/components/site/cart-drawer";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { MobileMenu } from "@/components/site/mobile-menu";
import { ScrollToTopButton } from "@/components/site/scroll-to-top-button";
import { WelcomeModal } from "@/components/site/welcome-modal";
import { QueryClient, HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { paginasPublicas } from '@/lib/public-data';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const base=process.env.INTERNAL_API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1';
  const client=new QueryClient();
  await Promise.allSettled([
    client.prefetchQuery({queryKey:['vitrine'],queryFn:()=>paginasPublicas(base,'/vitrine/')}),
    client.prefetchQuery({queryKey:['horarios'],queryFn:()=>paginasPublicas(base,'/horarios/')}),
  ]);
  return (
    <HydrationBoundary state={dehydrate(client)}>
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartDrawer />
      <MobileMenu />
      <ScrollToTopButton />
      <WelcomeModal />
      <AccountThemeSync />
    </div>
    </HydrationBoundary>
  );
}
