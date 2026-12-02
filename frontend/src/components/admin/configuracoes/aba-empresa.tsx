"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {buscarCep as consultarCep} from "@/lib/cep";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { ConfiguracoesFormShell } from "@/components/admin/shared/configuracoes-form-shell";
import { SucessoToast, useSucessoToast } from "@/components/admin/shared/sucesso-toast";
import { ApiError } from "@/lib/api-client";
import { useAtualizarConfiguracaoLoja, useConfiguracaoLojaAdmin } from "@/lib/queries/admin-store";
import { cn } from "@/lib/utils";

const schema = z.object({
  nome_empresa: z.string().min(1, "Informe o nome"),
  tipo_pessoa: z.enum(["fisica", "juridica"]),
  cpf: z.string().optional(),
  cnpj: z.string().optional(),
  site: z.string().optional(),
  descricao_curta: z.string().optional(),
  cep: z.string().optional(),
  rua: z.string().optional(),
  numero: z.string().optional(),
  complemento: z.string().optional(),
  bairro: z.string().optional(),
  cidade: z.string().optional(),
  estado: z.string().optional(),
  pais: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const inputClass =
  "h-10 w-full rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";
const labelClass = "mb-1.5 block text-xs font-semibold text-admin-muted-foreground";

function paraValoresFormulario(config: ReturnType<typeof useConfiguracaoLojaAdmin>["data"]): FormData {
  return {
    nome_empresa: config?.nome_empresa ?? "",
    tipo_pessoa: config?.tipo_pessoa ?? "juridica",
    cpf: config?.cpf ?? "",
    cnpj: config?.cnpj ?? "",
    site: config?.site ?? "",
    descricao_curta: config?.descricao_curta ?? "",
    cep: config?.cep ?? "",
    rua: config?.rua ?? "",
    numero: config?.numero ?? "",
    complemento: config?.complemento ?? "",
    bairro: config?.bairro ?? "",
    cidade: config?.cidade ?? "",
    estado: config?.estado ?? "",
    pais: config?.pais ?? "Brasil",
  };
}

export function AbaEmpresa() {
  const { data: config, isLoading } = useConfiguracaoLojaAdmin();
  const atualizar = useAtualizarConfiguracaoLoja();
  const { mensagem, mostrar } = useSucessoToast();
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: paraValoresFormulario(undefined) });

  useEffect(() => {
    if (config) reset(paraValoresFormulario(config));
  }, [config, reset]);

  const tipoPessoa = watch("tipo_pessoa");

  async function buscarCep(cepDigitado: string) {
    const cepLimpo = cepDigitado.replace(/\D/g, "");
    if (cepLimpo.length !== 8) return;
    setBuscandoCep(true);
    try {
      const dados=await consultarCep(cepLimpo);
      if (dados) {
        setValue("rua", dados.logradouro || "", { shouldDirty: true });
        setValue("bairro", dados.bairro || "", { shouldDirty: true });
        setValue("cidade", dados.cidade || "", { shouldDirty: true });
        setValue("estado", dados.estado || "", { shouldDirty: true });
      }
    } catch {
      // Falha na busca não deve travar o preenchimento manual.
    } finally {
      setBuscandoCep(false);
    }
  }

  async function onSalvar(data: FormData) {
    setErro(null);
    try {
      await atualizar.mutateAsync(data);
      mostrar("Configurações atualizadas com sucesso.");
      reset(data);
    } catch (error) {
      setErro(error instanceof ApiError ? String(error.message) : "Erro ao salvar.");
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <AdminSkeleton className="h-64 w-full rounded-2xl" />
        <AdminSkeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <ConfiguracoesFormShell dirty={isDirty} salvando={atualizar.isPending} onSalvar={handleSubmit(onSalvar)} onDescartar={() => reset()}>
      <form onSubmit={handleSubmit(onSalvar)} className="flex flex-col gap-5">
        <DashboardCard interativo={false}>
          <DashboardCardHeader titulo="Dados da Empresa" />
          <div className="flex flex-col gap-4">
            <div className="flex gap-1 rounded-lg bg-admin-muted p-1" role="radiogroup">
              {(["juridica", "fisica"] as const).map((tipo) => (
                <button
                  key={tipo}
                  type="button"
                  onClick={() => setValue("tipo_pessoa", tipo, { shouldDirty: true })}
                  className={cn(
                    "flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                    tipoPessoa === tipo
                      ? "bg-admin-surface text-admin-foreground shadow-sm"
                      : "text-admin-muted-foreground hover:text-admin-foreground"
                  )}
                >
                  {tipo === "juridica" ? "Pessoa Jurídica" : "Pessoa Física"}
                </button>
              ))}
            </div>

            <div>
              <label className={labelClass} htmlFor="field-aba-empresa-1">{tipoPessoa === "fisica" ? "Nome da Pessoa Física" : "Nome da Empresa"}</label>
              <input id="field-aba-empresa-1" {...register("nome_empresa")} className={inputClass} />
              {errors.nome_empresa && <p className="mt-1 text-xs text-red-500">{errors.nome_empresa.message}</p>}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {tipoPessoa === "fisica" ? (
                <div>
                  <label className={labelClass} htmlFor="field-aba-empresa-2">CPF</label>
                  <input id="field-aba-empresa-2" {...register("cpf")} className={inputClass} placeholder="000.000.000-00" />
                </div>
              ) : (
                <div>
                  <label className={labelClass} htmlFor="field-aba-empresa-3">CNPJ</label>
                  <input id="field-aba-empresa-3" {...register("cnpj")} className={inputClass} placeholder="00.000.000/0000-00" />
                </div>
              )}
              <div>
                <label className={labelClass} htmlFor="field-aba-empresa-4">Site (opcional)</label>
                <input id="field-aba-empresa-4" {...register("site")} className={inputClass} placeholder="https://" />
              </div>
            </div>

            <div>
              <label className={labelClass} htmlFor="field-aba-empresa-5">Descrição da empresa</label>
              <textarea id="field-aba-empresa-5" {...register("descricao_curta")} rows={2} className={cn(inputClass, "h-auto resize-none py-2")} />
            </div>
          </div>
        </DashboardCard>

        <DashboardCard interativo={false}>
          <DashboardCardHeader titulo="Endereço" />
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className={labelClass} htmlFor="field-aba-empresa-6">CEP</label>
                <input id="field-aba-empresa-6"
                  {...register("cep")}
                  className={inputClass}
                  placeholder="00000-000"
                  onBlur={(e) => buscarCep(e.target.value)}
                />
                {buscandoCep && <p className="mt-1 text-xs text-admin-muted-foreground">Buscando endereço...</p>}
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass} htmlFor="field-aba-empresa-7">Rua</label>
                <input id="field-aba-empresa-7" {...register("rua")} className={inputClass} />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className={labelClass} htmlFor="field-aba-empresa-8">Número</label>
                <input id="field-aba-empresa-8" {...register("numero")} className={inputClass} />
              </div>
              <div>
                <label className={labelClass} htmlFor="field-aba-empresa-9">Complemento</label>
                <input id="field-aba-empresa-9" {...register("complemento")} className={inputClass} />
              </div>
              <div>
                <label className={labelClass} htmlFor="field-aba-empresa-10">Bairro</label>
                <input id="field-aba-empresa-10" {...register("bairro")} className={inputClass} />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className={labelClass} htmlFor="field-aba-empresa-11">Cidade</label>
                <input id="field-aba-empresa-11" {...register("cidade")} className={inputClass} />
              </div>
              <div>
                <label className={labelClass} htmlFor="field-aba-empresa-12">Estado (UF)</label>
                <input id="field-aba-empresa-12" {...register("estado")} maxLength={2} className={cn(inputClass, "uppercase")} />
              </div>
              <div>
                <label className={labelClass} htmlFor="field-aba-empresa-13">País</label>
                <input id="field-aba-empresa-13" {...register("pais")} className={inputClass} />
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
