import type { ConfiguracaoLoja } from '@/types/api';

export type Marca = Partial<Pick<ConfiguracaoLoja, 'nome_empresa' | 'logo' | 'favicon' | 'logo_tipo' | 'logo_texto_parte1' | 'logo_texto_parte2' | 'logo_texto_cor1' | 'logo_texto_cor2' | 'logo_fonte' | 'logo_tamanho' | 'logo_peso'>>;

export const BRANDING_UPDATED_KEY = 'deliveryhub:configuracao-atualizada';

export function nomeEmpresa(config?: Marca | null) {
  return config?.nome_empresa?.trim() || 'DeliveryHub';
}

export function faviconPadrao(config?: Marca | null) {
  const inicial = Array.from(nomeEmpresa(config))[0].toLocaleUpperCase('pt-BR');
  const texto = inicial.replace(/[&<>"']/g, caractere => `&#${caractere.codePointAt(0)};`);
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#18181b"/><text x="32" y="44" text-anchor="middle" font-family="Arial,sans-serif" font-size="42" font-weight="700" fill="white">${texto}</text></svg>`)}`;
}
