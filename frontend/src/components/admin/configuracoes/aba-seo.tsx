"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { ConfiguracoesFormShell } from "@/components/admin/shared/configuracoes-form-shell";
import { SucessoToast, useSucessoToast } from "@/components/admin/shared/sucesso-toast";
import { ApiError, mediaUrl } from "@/lib/api-client";
import { useAtualizarConfiguracaoLoja, useConfiguracaoLojaAdmin } from "@/lib/queries/admin-store";

const schema = z.object({
  seo_titulo: z.string().max(70).optional(),
  seo_descricao: z.string().max(160).optional(),
  seo_palavras_chave: z.string().optional(),
  seo_autor: z.string().optional(),
  seo_idioma: z.string().optional(),
  seo_titulo_compartilhamento: z.string().max(70).optional(),
  seo_descricao_compartilhamento: z.string().max(160).optional(),
  seo_url_canonica: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const inputClass =
  "h-10 w-full rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";
const labelClass = "mb-1.5 block text-xs font-semibold text-admin-muted-foreground";

function paraValoresFormulario(config: ReturnType<typeof useConfiguracaoLojaAdmin>["data"]): FormData {
  return {
    seo_titulo: config?.seo_titulo ?? "",
    seo_descricao: config?.seo_descricao ?? "",
    seo_palavras_chave: config?.seo_palavras_chave ?? "",
    seo_autor: config?.seo_autor ?? "",
    seo_idioma: config?.seo_idioma || "pt-BR",
    seo_titulo_compartilhamento: config?.seo_titulo_compartilhamento ?? "",
    seo_descricao_compartilhamento: config?.seo_descricao_compartilhamento ?? "",
    seo_url_canonica: config?.seo_url_canonica ?? "",
  };
}

export function AbaSeo() {
  const { data: config, isLoading } = useConfiguracaoLojaAdmin();
  const atualizar = useAtualizarConfiguracaoLoja();
  const { mensagem, mostrar } = useSucessoToast();
  const [erro, setErro] = useState<string | null>(null);

  const [ogImagemArquivo, setOgImagemArquivo] = useState<File | null>(null);
  const [ogImagemPreview, setOgImagemPreview] = useState<string | null>(null);
  const [iconeArquivo, setIconeArquivo] = useState<File | null>(null);
  const [iconePreview, setIconePreview] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: paraValoresFormulario(undefined) });

  useEffect(() => {
    if (!config) return;
    reset(paraValoresFormulario(config));
    setOgImagemPreview(config.seo_og_imagem ? mediaUrl(config.seo_og_imagem)! : null);
    setIconePreview(config.seo_icone_compartilhamento ? mediaUrl(config.seo_icone_compartilhamento)! : null);
    setOgImagemArquivo(null);
    setIconeArquivo(null);
  }, [config, reset]);

  const dirty = isDirty || !!ogImagemArquivo || !!iconeArquivo;

  function onDescartar() {
    if (!config) return;
    reset(paraValoresFormulario(config));
    setOgImagemArquivo(null);
    setOgImagemPreview(config.seo_og_imagem ? mediaUrl(config.seo_og_imagem)! : null);
    setIconeArquivo(null);
    setIconePreview(config.seo_icone_compartilhamento ? mediaUrl(config.seo_icone_compartilhamento)! : null);
  }

  async function onSalvar(data: FormData) {
    setErro(null);
    try {
      await atualizar.mutateAsync({
        ...data,
        ...(ogImagemArquivo ? { seo_og_imagem: ogImagemArquivo } : {}),
        ...(iconeArquivo ? { seo_icone_compartilhamento: iconeArquivo } : {}),
      });
      mostrar("Configurações atualizadas com sucesso.");
      reset(data);
      setOgImagemArquivo(null);
      setIconeArquivo(null);
    } catch (error) {
      setErro(error instanceof ApiError ? String(error.message) : "Erro ao salvar.");
    }
  }

  if (isLoading) return <AdminSkeleton className="h-96 w-full rounded-2xl" />;

  return (
    <ConfiguracoesFormShell dirty={dirty} salvando={atualizar.isPending} onSalvar={handleSubmit(onSalvar)} onDescartar={onDescartar}>
      <form onSubmit={handleSubmit(onSalvar)} className="flex flex-col gap-5">
        <DashboardCard interativo={false}>
          <DashboardCardHeader titulo="SEO" />
          <p className="mb-4 text-xs text-admin-muted-foreground">
            Gera automaticamente as meta tags da página inicial e prepara o site para indexação por buscadores.
          </p>

          <div className="flex flex-col gap-4">
            <div>
              <label className={labelClass} htmlFor="field-aba-seo-1">Título do site</label>
              <input id="field-aba-seo-1" {...register("seo_titulo")} className={inputClass} placeholder="Ex: Sabor Express - Delivery em Rio Claro" />
              {errors.seo_titulo && <p className="mt-1 text-xs text-red-500">{errors.seo_titulo.message}</p>}
            </div>
            <div>
              <label className={labelClass} htmlFor="field-aba-seo-2">Descrição</label>
              <textarea id="field-aba-seo-2" {...register("seo_descricao")} rows={2} className={`${inputClass} h-auto resize-none py-2`} />
              {errors.seo_descricao && <p className="mt-1 text-xs text-red-500">{errors.seo_descricao.message}</p>}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="field-aba-seo-3">Palavras-chave (separadas por vírgula)</label>
                <input id="field-aba-seo-3" {...register("seo_palavras_chave")} className={inputClass} placeholder="lanches, delivery, hamburgueria" />
              </div>
              <div>
                <label className={labelClass} htmlFor="field-aba-seo-4">Autor</label>
                <input id="field-aba-seo-4" {...register("seo_autor")} className={inputClass} />
              </div>
              <div>
                <label className={labelClass} htmlFor="field-aba-seo-5">Idioma</label>
                <input id="field-aba-seo-5" {...register("seo_idioma")} className={inputClass} placeholder="pt-BR" />
              </div>
              <div>
                <label className={labelClass} htmlFor="field-aba-seo-6">URL Canônica</label>
                <input id="field-aba-seo-6" {...register("seo_url_canonica")} className={inputClass} placeholder="https://minhaloja.com.br" />
              </div>
            </div>
          </div>
        </DashboardCard>

        <DashboardCard interativo={false}>
          <DashboardCardHeader titulo="Compartilhamento (Open Graph)" />
          <div className="flex flex-col gap-4">
            <div>
              <label className={labelClass} htmlFor="field-aba-seo-7">Título para compartilhamento</label>
              <input id="field-aba-seo-7" {...register("seo_titulo_compartilhamento")} className={inputClass} placeholder="Usa o Título do site se vazio" />
            </div>
            <div>
              <label className={labelClass} htmlFor="field-aba-seo-8">Descrição para compartilhamento</label>
              <textarea id="field-aba-seo-8"
                {...register("seo_descricao_compartilhamento")}
                rows={2}
                className={`${inputClass} h-auto resize-none py-2`}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Imagem de Compartilhamento</label>
                <div className="flex h-24 items-center justify-center overflow-hidden rounded-lg border border-dashed border-admin-border bg-admin-muted/40">
                  {ogImagemPreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={ogImagemPreview} alt="Prévia OG" className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-xs text-admin-muted-foreground">Sem imagem</span>
                  )}
                </div>
                <label className="mt-1.5 flex h-9 cursor-pointer items-center justify-center rounded-lg border border-admin-border text-xs font-semibold text-admin-foreground hover:bg-admin-muted">
                  Enviar imagem
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const arquivo = e.target.files?.[0];
                      if (!arquivo) return;
                      setOgImagemArquivo(arquivo);
                      setOgImagemPreview(URL.createObjectURL(arquivo));
                    }}
                  />
                </label>
              </div>
              <div>
                <label className={labelClass}>Ícone para Compartilhamento</label>
                <div className="flex h-24 items-center justify-center overflow-hidden rounded-lg border border-dashed border-admin-border bg-admin-muted/40">
                  {iconePreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={iconePreview} alt="Prévia do ícone" className="h-14 w-14 object-contain" />
                  ) : (
                    <span className="text-xs text-admin-muted-foreground">Sem ícone</span>
                  )}
                </div>
                <label className="mt-1.5 flex h-9 cursor-pointer items-center justify-center rounded-lg border border-admin-border text-xs font-semibold text-admin-foreground hover:bg-admin-muted">
                  Enviar ícone
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const arquivo = e.target.files?.[0];
                      if (!arquivo) return;
                      setIconeArquivo(arquivo);
                      setIconePreview(URL.createObjectURL(arquivo));
                    }}
                  />
                </label>
              </div>
            </div>
          </div>
        </DashboardCard>

        {erro && <p className="text-sm text-red-500">{erro}</p>}
      </form>

      <SucessoToast mensagem={mensagem} />
    </ConfiguracoesFormShell>
  );
}
