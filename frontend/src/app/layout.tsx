import type { Metadata, Viewport } from "next";
import { PwaRegistration } from "@/components/providers/pwa-registration";
import NextTopLoader from "nextjs-toploader";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { QueryProvider } from "@/components/providers/query-provider";
import { ThemeColorSync } from "@/components/providers/theme-color-sync";
import { FaviconSync } from "@/components/providers/favicon-sync";
import "./globals.css";
import { QueryClient, dehydrate } from '@tanstack/react-query';
import { headers } from 'next/headers';
import { faviconPadrao } from '@/lib/branding';

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

const TEMA_PARA_PROVIDER: Record<string, { defaultTheme: string; enableSystem: boolean }> = {
  claro: { defaultTheme: "light", enableSystem: false },
  escuro: { defaultTheme: "dark", enableSystem: false },
  automatico: { defaultTheme: "system", enableSystem: true },
};

interface ConfiguracaoLojaPublica {
  favicon?: string | null;
  nome_empresa?: string;
  tema_padrao?: string;
  seo_titulo?: string;
  seo_descricao?: string;
  seo_palavras_chave?: string;
  seo_autor?: string;
  seo_idioma?: string;
  seo_titulo_compartilhamento?: string;
  seo_descricao_compartilhamento?: string;
  seo_url_canonica?: string;
  seo_og_imagem?: string | null;
  seo_icone_compartilhamento?: string | null;
}

function baseUrlApi() {
  return process.env.INTERNAL_API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";
}

function urlAbsoluta(caminho: string | null | undefined) {
  if (!caminho) return undefined;
  if (caminho.startsWith("http")) return caminho;
  const origem = baseUrlApi().replace(/\/api\/v1\/?$/, "");
  return `${origem}${caminho}`;
}

async function buscarConfiguracaoLoja(): Promise<ConfiguracaoLojaPublica | null> {
  try {
    const resposta = await fetch(`${baseUrlApi()}/configuracao/`, { cache: "no-store", signal:AbortSignal.timeout(8000) });
    if (!resposta.ok) return null;
    return (await resposta.json()) as ConfiguracaoLojaPublica;
  } catch {
    // Backend indisponível no momento do build/request — nunca deve impedir o site de
    // renderizar; layout e metadata caem nos padrões estáticos abaixo.
    return null;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const config = await buscarConfiguracaoLoja();

  const titulo = config?.seo_titulo || config?.nome_empresa || "DeliveryHub";
  const descricao = config?.seo_descricao || "Sistema de delivery e gestão comercial";
  const tituloCompartilhamento = config?.seo_titulo_compartilhamento || titulo;
  const descricaoCompartilhamento = config?.seo_descricao_compartilhamento || descricao;
  const ogImagem = urlAbsoluta(config?.seo_og_imagem);
  const icone = urlAbsoluta(config?.favicon) || faviconPadrao(config);

  return {
    title: titulo,
    description: descricao,
    keywords: config?.seo_palavras_chave || undefined,
    authors: config?.seo_autor ? [{ name: config.seo_autor }] : undefined,
    manifest: "/manifest.json",
    icons: { icon: icone, shortcut: icone, apple: icone },
    alternates: config?.seo_url_canonica ? { canonical: config.seo_url_canonica } : undefined,
    openGraph: {
      title: tituloCompartilhamento,
      description: descricaoCompartilhamento,
      images: ogImagem ? [ogImagem] : undefined,
    },
    robots: { index: true, follow: true },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce=(await headers()).get('x-nonce')??undefined;
  const config = await buscarConfiguracaoLoja();
  const queryClient = new QueryClient();
  if (config) queryClient.setQueryData(['configuracao-loja'], config);
  const { defaultTheme, enableSystem } = TEMA_PARA_PROVIDER[config?.tema_padrao ?? "claro"] ?? TEMA_PARA_PROVIDER.claro;
  const idioma = config?.seo_idioma || "pt-BR";

  return (
    <html lang={idioma} suppressHydrationWarning>
      <body>
        <ThemeProvider nonce={nonce} attribute="class" defaultTheme={defaultTheme} enableSystem={enableSystem}>
          <QueryProvider initialState={dehydrate(queryClient)}>
            <NextTopLoader color="var(--color-primary)" height={3} showSpinner={false} shadow={false} />
            <ThemeColorSync />
            <FaviconSync />
            <PwaRegistration />
            {children}
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
