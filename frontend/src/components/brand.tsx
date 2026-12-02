"use client";

import Image from 'next/image';
import { mediaUrl } from '@/lib/api-client';
import { nomeEmpresa, type Marca } from '@/lib/branding';
import { cn } from '@/lib/utils';

export function Brand({ config, className, imageClassName, compact = false, priority = false }: {
  config?: Marca | null;
  className?: string;
  imageClassName?: string;
  compact?: boolean;
  priority?: boolean;
}) {
  const nome = nomeEmpresa(config);
  const texto = config?.logo_tipo === 'texto';
  const parte1 = config?.logo_texto_parte1?.trim();
  const parte2 = config?.logo_texto_parte2?.trim();
  const nomeMarca = texto && (parte1 || parte2) ? [parte1, parte2].filter(Boolean).join(' ') : nome;
  if (!texto && config?.logo) return <Image src={mediaUrl(config.logo)!} alt={nome} width={220} height={56} priority={priority} className={cn('h-10 w-auto max-w-full object-contain', imageClassName)} />;
  if (compact) return <span title={nomeMarca} className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-admin-primary text-sm font-bold text-white', className)}>{Array.from(nomeMarca)[0].toLocaleUpperCase('pt-BR')}</span>;
  if (texto && (parte1 || parte2)) return <span aria-label={[parte1, parte2].filter(Boolean).join(' ')} className={cn('inline-block max-w-full break-words font-bold leading-tight', className)} style={{ fontFamily: config?.logo_fonte, fontSize: config?.logo_tamanho || 24, fontWeight: config?.logo_peso || 700 }}><span style={{ color: config?.logo_texto_cor1 }}>{parte1}</span>{parte1 && parte2 ? ' ' : ''}<span style={{ color: config?.logo_texto_cor2 }}>{parte2}</span></span>;
  return <span className={cn('inline-block max-w-full break-words text-xl font-extrabold tracking-tight', className)}>{nome}</span>;
}
