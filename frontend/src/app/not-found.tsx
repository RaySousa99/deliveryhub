import { AccountThemeSync } from "@/components/site/account-theme-sync";
import { CartDrawer } from "@/components/site/cart-drawer";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { MobileMenu } from "@/components/site/mobile-menu";
import { NotFoundConteudo } from "@/components/site/not-found-conteudo";
import { ScrollToTopButton } from "@/components/site/scroll-to-top-button";
import { WelcomeModal } from "@/components/site/welcome-modal";

/** Fallback pra qualquer URL que não bate com NENHUMA rota do sistema — o Next só usa o
 * not-found.tsx de dentro de um grupo de rotas quando a URL bate parcialmente com aquele
 * grupo; uma URL totalmente aleatória cai aqui, na raiz, que por isso replica o mesmo
 * "chrome" do site (Header/Footer/carrinho) que normalmente vem de app/(site)/layout.tsx. */
export default function RootNotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <NotFoundConteudo />
      </main>
      <Footer />
      <CartDrawer />
      <MobileMenu />
      <ScrollToTopButton />
      <WelcomeModal />
      <AccountThemeSync />
    </div>
  );
}
