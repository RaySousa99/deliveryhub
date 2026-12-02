import { useQuery } from '@tanstack/react-query';
import { adminApiClient } from '@/lib/admin-api-client';

export interface ConfiguracaoEmail {
  remetente: string;
  configurado: boolean;
  origem: 'painel' | 'ambiente' | 'nenhuma';
  validado_em: string | null;
  destinatario_teste: string;
}

export interface ConfiguracaoEmailEntrada { remetente: string; senha_aplicativo?: string }
export const EMAIL_QUERY_KEY = ['admin', 'email-configuracao'] as const;
const endpoint = '/accounts/admin/configuracoes/email/';

export function useConfiguracaoEmail() {
  return useQuery({queryKey: EMAIL_QUERY_KEY, queryFn: () => adminApiClient.get<ConfiguracaoEmail>(endpoint), staleTime: 60_000, refetchOnWindowFocus: false});
}

// Credenciais ficam apenas na chamada e no formulário; não no cache de mutations.
export const salvarConfiguracaoEmail = (dados: ConfiguracaoEmailEntrada) => adminApiClient.patch<ConfiguracaoEmail>(endpoint, dados);
export const testarConfiguracaoEmail = (dados: ConfiguracaoEmailEntrada) => adminApiClient.post<{detail: string}>(`${endpoint}testar/`, dados);
export const removerConfiguracaoEmail = () => adminApiClient.delete<ConfiguracaoEmail>(endpoint);
