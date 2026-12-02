"use client";

import { useEffect } from "react";
import { useConfiguracaoLoja } from "@/lib/queries/store";
import { useTheme } from 'next-themes';
import { corAcessivel, contraste } from '@/lib/contrast';

/** Aplica cor_primaria/cor_secundaria da loja como CSS vars — Personalização de cores
 * do prompt mestre, que já existia no model mas nunca era refletida na interface. */
export function ThemeColorSync() {
  const { data: config } = useConfiguracaoLoja();
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    if (!config) return;
    const root = document.documentElement;
    if (config.cor_primaria) {
      const cor = corAcessivel(config.cor_primaria, resolvedTheme==='dark');
      root.style.setProperty('--color-primary',cor);
      root.style.setProperty('--color-primary-foreground',contraste(cor,'#ffffff')>=4.5 ? '#ffffff' : '#18181b');
    }
    if (config.cor_secundaria) root.style.setProperty("--color-secondary", config.cor_secundaria);
  }, [config, resolvedTheme]);

  return null;
}
