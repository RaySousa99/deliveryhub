"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { ConfiguracoesFormShell } from "@/components/admin/shared/configuracoes-form-shell";
import { SucessoToast, useSucessoToast } from "@/components/admin/shared/sucesso-toast";
import { ApiError } from "@/lib/api-client";
import { mediaUrl } from "@/lib/api-client";
import { useAtualizarConfiguracaoLoja, useConfiguracaoLojaAdmin } from "@/lib/queries/admin-store";
import { cn } from "@/lib/utils";
import { Brand } from '@/components/brand';

const FONTES = ["sans-serif", "serif", "monospace", "Arial", "Georgia", "Verdana", "Trebuchet MS", "Courier New"];
const PESOS: { valor: number; label: string }[] = [
  { valor: 400, label: "Normal" },
  { valor: 500, label: "Médio" },
  { valor: 600, label: "Semi-negrito" },
  { valor: 700, label: "Negrito" },
  { valor: 800, label: "Extra-negrito" },
];

const inputClass =
  "h-10 w-full rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";
const labelClass = "mb-1.5 block text-xs font-semibold text-admin-muted-foreground";

interface EstadoLocal {
  logo_tipo: "imagem" | "texto";
  logo_texto_parte1: string;
  logo_texto_parte2: string;
  logo_texto_cor1: string;
  logo_texto_cor2: string;
  logo_fonte: string;
  logo_tamanho: number;
  logo_peso: number;
}

export function AbaIdentidadeVisual() {
  const { data: config, isLoading } = useConfiguracaoLojaAdmin();
  const atualizar = useAtualizarConfiguracaoLoja();
  const { mensagem, mostrar } = useSucessoToast();
  const [erro, setErro] = useState<string | null>(null);

  const [estado, setEstado] = useState<EstadoLocal | null>(null);
  const [logoArquivo, setLogoArquivo] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [faviconArquivo, setFaviconArquivo] = useState<File | null>(null);
  const [faviconPreview, setFaviconPreview] = useState<string | null>(null);
  const [removerLogo, setRemoverLogo] = useState(false);
  const [removerFavicon, setRemoverFavicon] = useState(false);

  useEffect(() => () => { if (logoPreview?.startsWith('blob:')) URL.revokeObjectURL(logoPreview); }, [logoPreview]);
  useEffect(() => () => { if (faviconPreview?.startsWith('blob:')) URL.revokeObjectURL(faviconPreview); }, [faviconPreview]);

  useEffect(() => {
    if (!config) return;
    setEstado({
      logo_tipo: config.logo_tipo,
      logo_texto_parte1: config.logo_texto_parte1,
      logo_texto_parte2: config.logo_texto_parte2,
      logo_texto_cor1: config.logo_texto_cor1 || "#0EA5E9",
      logo_texto_cor2: config.logo_texto_cor2 || "#18181B",
      logo_fonte: config.logo_fonte || "sans-serif",
      logo_tamanho: config.logo_tamanho,
      logo_peso: config.logo_peso,
    });
    setLogoPreview(config.logo ? mediaUrl(config.logo)! : null);
    setFaviconPreview(config.favicon ? mediaUrl(config.favicon)! : null);
    setLogoArquivo(null);
    setFaviconArquivo(null);
    setRemoverLogo(false);
    setRemoverFavicon(false);
  }, [config]);

  if (isLoading || !estado) {
    return (
      <div className="flex flex-col gap-4">
        <AdminSkeleton className="h-72 w-full rounded-2xl" />
        <AdminSkeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  }

  const dirty =
    removerLogo || removerFavicon ||
    !!logoArquivo ||
    !!faviconArquivo ||
    JSON.stringify(estado) !==
      JSON.stringify({
        logo_tipo: config!.logo_tipo,
        logo_texto_parte1: config!.logo_texto_parte1,
        logo_texto_parte2: config!.logo_texto_parte2,
        logo_texto_cor1: config!.logo_texto_cor1 || "#0EA5E9",
        logo_texto_cor2: config!.logo_texto_cor2 || "#18181B",
        logo_fonte: config!.logo_fonte || "sans-serif",
        logo_tamanho: config!.logo_tamanho,
        logo_peso: config!.logo_peso,
      });

  function atualizarCampo<K extends keyof EstadoLocal>(campo: K, valor: EstadoLocal[K]) {
    setEstado((atual) => (atual ? { ...atual, [campo]: valor } : atual));
  }

  function onDescartar() {
    if (!config) return;
    setRemoverLogo(false);
    setRemoverFavicon(false);
    setEstado({
      logo_tipo: config.logo_tipo,
      logo_texto_parte1: config.logo_texto_parte1,
      logo_texto_parte2: config.logo_texto_parte2,
      logo_texto_cor1: config.logo_texto_cor1 || "#0EA5E9",
      logo_texto_cor2: config.logo_texto_cor2 || "#18181B",
      logo_fonte: config.logo_fonte || "sans-serif",
      logo_tamanho: config.logo_tamanho,
      logo_peso: config.logo_peso,
    });
    setLogoArquivo(null);
    setLogoPreview(config.logo ? mediaUrl(config.logo)! : null);
    setFaviconArquivo(null);
    setFaviconPreview(config.favicon ? mediaUrl(config.favicon)! : null);
  }

  async function onSalvar() {
    if (!estado) return;
    setErro(null);
    try {
      await atualizar.mutateAsync({
        ...estado,
        ...(logoArquivo ? { logo: logoArquivo } : {}),
        ...(faviconArquivo ? { favicon: faviconArquivo } : {}),
        ...(removerLogo ? { logo: null } : {}),
        ...(removerFavicon ? { favicon: null } : {}),
      });
      mostrar("Configurações atualizadas com sucesso.");
      setLogoArquivo(null);
      setFaviconArquivo(null);
    } catch (error) {
      setErro(error instanceof ApiError ? String(error.message) : "Erro ao salvar.");
    }
  }

  return (
    <ConfiguracoesFormShell dirty={dirty} salvando={atualizar.isPending} onSalvar={onSalvar} onDescartar={onDescartar}>
      <div className="flex flex-col gap-5">
        <DashboardCard interativo={false}>
          <DashboardCardHeader titulo="Logomarca" />
          <p className="mb-4 text-sm text-admin-muted-foreground">A logo será exibida na loja, no painel e nas telas de acesso. Sem imagem ou texto personalizado, será usado o nome cadastrado em Dados da Empresa.</p>

          <div className="mb-4 flex gap-1 rounded-lg bg-admin-muted p-1">
            {(["imagem", "texto"] as const).map((tipo) => (
              <button
                key={tipo}
                type="button"
                onClick={() => atualizarCampo("logo_tipo", tipo)}
                className={cn(
                  "flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                  estado.logo_tipo === tipo
                    ? "bg-admin-surface text-admin-foreground shadow-sm"
                    : "text-admin-muted-foreground hover:text-admin-foreground"
                )}
              >
                {tipo === "imagem" ? "Logo em Imagem" : "Logo em Texto"}
              </button>
            ))}
          </div>

          {estado.logo_tipo === "imagem" ? (
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex h-20 w-40 items-center justify-center rounded-xl border border-dashed border-admin-border bg-admin-muted/40">
                {logoPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoPreview} alt="Prévia da logo" className="max-h-16 max-w-36 object-contain" />
                ) : (
                  <span className="px-2 text-center text-sm font-bold text-admin-foreground">{config?.nome_empresa || 'DeliveryHub'}</span>
                )}
              </div>
              <label className="flex h-10 cursor-pointer items-center rounded-lg border border-admin-border px-4 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted">
                Enviar imagem
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const arquivo = e.target.files?.[0];
                    if (!arquivo) return;
                    setLogoArquivo(arquivo);
                    setRemoverLogo(false);
                    setLogoPreview(URL.createObjectURL(arquivo));
                    e.target.value = '';
                  }}
                />
              </label>
              {logoPreview && <button type="button" className="text-sm font-semibold text-red-500" onClick={() => { setLogoArquivo(null); setLogoPreview(null); setRemoverLogo(Boolean(config?.logo)); }}>Remover logo</button>}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="field-aba-identidade-visual-1">Primeira palavra</label>
                  <input id="field-aba-identidade-visual-1"
                    value={estado.logo_texto_parte1}
                    onChange={(e) => atualizarCampo("logo_texto_parte1", e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="field-aba-identidade-visual-2">Segunda palavra</label>
                  <input id="field-aba-identidade-visual-2"
                    value={estado.logo_texto_parte2}
                    onChange={(e) => atualizarCampo("logo_texto_parte2", e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Cor da primeira palavra</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={estado.logo_texto_cor1}
                      onChange={(e) => atualizarCampo("logo_texto_cor1", e.target.value)}
                      className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-admin-border bg-admin-surface"
                    />
                    <input
                      value={estado.logo_texto_cor1}
                      onChange={(e) => atualizarCampo("logo_texto_cor1", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Cor da segunda palavra</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={estado.logo_texto_cor2}
                      onChange={(e) => atualizarCampo("logo_texto_cor2", e.target.value)}
                      className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-admin-border bg-admin-surface"
                    />
                    <input
                      value={estado.logo_texto_cor2}
                      onChange={(e) => atualizarCampo("logo_texto_cor2", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelClass} htmlFor="field-aba-identidade-visual-3">Fonte</label>
                  <select id="field-aba-identidade-visual-3"
                    value={estado.logo_fonte}
                    onChange={(e) => atualizarCampo("logo_fonte", e.target.value)}
                    className={inputClass}
                  >
                    {FONTES.map((fonte) => (
                      <option key={fonte} value={fonte}>
                        {fonte}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass} htmlFor="field-aba-identidade-visual-4">Peso da fonte</label>
                  <select id="field-aba-identidade-visual-4"
                    value={estado.logo_peso}
                    onChange={(e) => atualizarCampo("logo_peso", Number(e.target.value))}
                    className={inputClass}
                  >
                    {PESOS.map((peso) => (
                      <option key={peso.valor} value={peso.valor}>
                        {peso.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass} htmlFor="field-aba-identidade-visual-5">Tamanho ({estado.logo_tamanho}px)</label>
                  <input id="field-aba-identidade-visual-5"
                    type="range"
                    min={14}
                    max={48}
                    value={estado.logo_tamanho}
                    onChange={(e) => atualizarCampo("logo_tamanho", Number(e.target.value))}
                    className="w-full accent-[var(--admin-primary)]"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-admin-border bg-admin-muted/40 p-4">
                <p className="mb-2 text-xs font-semibold text-admin-muted-foreground">Prévia em tempo real</p>
                <Brand config={{...config, ...estado}} className="text-admin-foreground" />
              </div>
            </div>
          )}
        </DashboardCard>

        <DashboardCard interativo={false}>
          <DashboardCardHeader titulo="Favicon" />
          <p className="mb-4 text-sm text-admin-muted-foreground">O ícone será aplicado às abas da loja e da administração. Sem arquivo, será usada a inicial do nome da empresa.</p>
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-xl border border-dashed border-admin-border bg-admin-muted/40">
              {faviconPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={faviconPreview} alt="Prévia do favicon" className="h-10 w-10 object-contain" />
              ) : (
                <span className="text-[10px] text-admin-muted-foreground">Sem ícone</span>
              )}
            </div>
            <div>
              <label className="flex h-10 cursor-pointer items-center rounded-lg border border-admin-border px-4 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted">
                Enviar favicon
                <input
                  type="file"
                  accept=".png,.ico,.svg,image/png,image/x-icon,image/svg+xml"
                  className="hidden"
                  onChange={(e) => {
                    const arquivo = e.target.files?.[0];
                    if (!arquivo) return;
                    setFaviconArquivo(arquivo);
                    setRemoverFavicon(false);
                    setFaviconPreview(URL.createObjectURL(arquivo));
                    e.target.value = '';
                  }}
                />
              </label>
              {faviconPreview && <button type="button" className="mt-2 text-sm font-semibold text-red-500" onClick={() => { setFaviconArquivo(null); setFaviconPreview(null); setRemoverFavicon(Boolean(config?.favicon)); }}>Remover favicon</button>}
              <p className="mt-1.5 text-xs text-admin-muted-foreground">PNG, ICO ou SVG</p>
            </div>
          </div>
        </DashboardCard>

        {erro && <p className="text-sm text-red-500">{erro}</p>}

        <p className="text-sm text-admin-muted-foreground">
          Os banners do carrossel principal agora têm página própria:{" "}
          <Link href="/admin/banners" className="font-semibold text-admin-primary hover:underline">
            ir para Banners
          </Link>
          .
        </p>
      </div>

      <SucessoToast mensagem={mensagem} />
    </ConfiguracoesFormShell>
  );
}
