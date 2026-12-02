"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { ConfiguracoesFormShell } from "@/components/admin/shared/configuracoes-form-shell";
import { SucessoToast, useSucessoToast } from "@/components/admin/shared/sucesso-toast";
import { ApiError } from "@/lib/api-client";
import { useAtualizarConfiguracaoLoja, useConfiguracaoLojaAdmin } from "@/lib/queries/admin-store";

const schema = z.object({
  telefone_contato: z.string().optional(),
  whatsapp: z.string().optional(),
  instagram: z.string().optional(),
  facebook: z.string().optional(),
  tiktok: z.string().optional(),
  site: z.string().optional(),
  email_contato: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const inputClass =
  "h-10 w-full rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";
const labelClass = "mb-1.5 block text-xs font-semibold text-admin-muted-foreground";

export function AbaContato() {
  const { data: config, isLoading } = useConfiguracaoLojaAdmin();
  const atualizar = useAtualizarConfiguracaoLoja();
  const { mensagem, mostrar } = useSucessoToast();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { telefone_contato: "", whatsapp: "", instagram: "", facebook: "", tiktok: "", site: "", email_contato: "" },
  });

  useEffect(() => {
    if (config) {
      reset({
        telefone_contato: config.telefone_contato,
        whatsapp: config.whatsapp,
        instagram: config.instagram,
        facebook: config.facebook,
        tiktok: config.tiktok,
        site: config.site,
        email_contato: config.email_contato,
      });
    }
  }, [config, reset]);

  async function onSalvar(data: FormData) {
    try {
      await atualizar.mutateAsync(data);
      mostrar("Configurações atualizadas com sucesso.");
      reset(data);
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? String(error.message) : "Erro ao salvar." });
    }
  }

  if (isLoading) return <AdminSkeleton className="h-96 w-full rounded-2xl" />;

  return (
    <ConfiguracoesFormShell dirty={isDirty} salvando={atualizar.isPending} onSalvar={handleSubmit(onSalvar)} onDescartar={() => reset()}>
      <form onSubmit={handleSubmit(onSalvar)}>
        <DashboardCard interativo={false}>
          <DashboardCardHeader titulo="Contato" />
          <p className="mb-4 text-xs text-admin-muted-foreground">Essas informações aparecerão na página inicial.</p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="field-aba-contato-1">Telefone</label>
              <input id="field-aba-contato-1" {...register("telefone_contato")} className={inputClass} />
            </div>
            <div>
              <label className={labelClass} htmlFor="field-aba-contato-2">WhatsApp</label>
              <input id="field-aba-contato-2" {...register("whatsapp")} className={inputClass} placeholder="5519999990000" />
            </div>
            <div>
              <label className={labelClass} htmlFor="field-aba-contato-3">Instagram</label>
              <input id="field-aba-contato-3" {...register("instagram")} className={inputClass} placeholder="usuario (sem @)" />
            </div>
            <div>
              <label className={labelClass} htmlFor="field-aba-contato-4">Facebook</label>
              <input id="field-aba-contato-4" {...register("facebook")} className={inputClass} placeholder="usuario" />
            </div>
            <div>
              <label className={labelClass} htmlFor="field-aba-contato-5">TikTok</label>
              <input id="field-aba-contato-5" {...register("tiktok")} className={inputClass} placeholder="usuario" />
            </div>
            <div>
              <label className={labelClass} htmlFor="field-aba-contato-6">Site</label>
              <input id="field-aba-contato-6" {...register("site")} className={inputClass} placeholder="https://" />
            </div>
            <div>
              <label className={labelClass} htmlFor="field-aba-contato-7">E-mail</label>
              <input id="field-aba-contato-7" {...register("email_contato")} type="email" className={inputClass} />
            </div>
          </div>

          {errors.root && <p className="mt-3 text-sm text-red-500">{errors.root.message}</p>}
        </DashboardCard>
      </form>

      <SucessoToast mensagem={mensagem} />
    </ConfiguracoesFormShell>
  );
}
