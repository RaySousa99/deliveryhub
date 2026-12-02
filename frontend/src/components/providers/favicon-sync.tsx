"use client";

import { useEffect } from "react";
import { mediaUrl } from "@/lib/api-client";
import { useConfiguracaoLoja } from "@/lib/queries/store";
import { BRANDING_UPDATED_KEY, faviconPadrao } from '@/lib/branding';
import { useQueryClient } from '@tanstack/react-query';

/** Mantém o favicon e a configuração pública atualizados, inclusive entre abas. */
export function FaviconSync() {
  const { data: config } = useConfiguracaoLoja();
  const client = useQueryClient();

  useEffect(() => {
    const atualizar = (event: StorageEvent) => {
      if (event.key === BRANDING_UPDATED_KEY) client.invalidateQueries({ queryKey: ['configuracao-loja'] });
    };
    window.addEventListener('storage', atualizar);
    return () => window.removeEventListener('storage', atualizar);
  }, [client]);

  useEffect(() => {
    if (!config) return;
    const url = mediaUrl(config.favicon) || faviconPadrao(config);

    document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]').forEach(
      (link) => {
        link.href = url;
        link.removeAttribute('type');
        link.removeAttribute('sizes');
      }
    );
  }, [config]);

  return null;
}
