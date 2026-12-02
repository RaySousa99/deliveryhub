"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AdminAuthBanner } from "@/components/admin/admin-auth-banner";
import { AdminPasswordInput } from "@/components/admin/admin-password-input";
import { AdminPasswordStrength, avaliarForcaSenha } from "@/components/admin/admin-password-strength";
import { ApiError } from "@/lib/api-client";
import { useAdminStatus, usePrimeiroAcesso } from "@/lib/queries/admin-auth";

const schema = z
  .object({
    nome: z.string().min(2, "Informe seu nome"),
    sobrenome: z.string().min(2, "Informe seu sobrenome"),
    empresa: z.string().min(2, "Informe o nome da sua empresa"),
    email: z.string().email("Informe um e-mail válido"),
    whatsapp: z.string().min(8, "Informe um WhatsApp válido").optional().or(z.literal("")),
    senha: z
      .string()
      .min(8, "A senha precisa ter pelo menos 8 caracteres")
      .refine((s) => avaliarForcaSenha(s) >= 3, "A senha precisa ser mais forte"),
    confirmarSenha: z.string().min(1, "Confirme sua senha"),
  })
  .refine((data) => data.senha === data.confirmarSenha, {
    message: "As senhas não coincidem",
    path: ["confirmarSenha"],
  });

type FormData = z.infer<typeof schema>;

const inputClass =
  "h-11 w-full rounded-lg border border-admin-border bg-admin-muted/60 px-4 text-sm text-admin-foreground outline-none transition-shadow focus:ring-2 focus:ring-admin-primary/30";

export default function AdminPrimeiroAcessoPage() {
  const router = useRouter();
  const { data: status, isLoading: carregandoStatus } = useAdminStatus();
  const primeiroAcesso = usePrimeiroAcesso();
  const criandoConta = useRef(false);
  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const senha = watch("senha") ?? "";

  useEffect(() => {
    if (!criandoConta.current && !carregandoStatus && status?.existe_administrador) {
      router.replace("/admin/login");
    }
  }, [carregandoStatus, status, router]);

  async function onSubmit(data: FormData) {
    criandoConta.current = true;
    try {
      await primeiroAcesso.mutateAsync(data);
      router.replace("/admin/configurar-email");
    } catch (error) {
      criandoConta.current = false;
      if (error instanceof ApiError && error.status === 409) {
        router.replace("/admin/login");
        return;
      }
      setError("root", { message: error instanceof ApiError ? String(error.message) : "Não foi possível criar o administrador." });
    }
  }

  if (carregandoStatus || status?.existe_administrador) return null;

  return (
    <div className="flex min-h-screen">
      <AdminAuthBanner />

      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-sm">
          <div className="rounded-2xl border border-admin-border bg-admin-surface p-8 shadow-sm">
            <h1 className="text-2xl font-bold tracking-tight text-admin-foreground">Criar Administrador</h1>
            <p className="mt-1.5 text-sm text-admin-muted-foreground">
              Esta é a primeira vez que o sistema é utilizado. Crie a conta principal do administrador.
            </p>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-7 flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-page-1">Nome</label>
                  <input id="field-page-1" {...register("nome")} placeholder="Nome" className={inputClass} />
                  {errors.nome && <p className="mt-1 text-xs text-red-500">{errors.nome.message}</p>}
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-page-2">Sobrenome</label>
                  <input id="field-page-2" {...register("sobrenome")} placeholder="Sobrenome" className={inputClass} />
                  {errors.sobrenome && <p className="mt-1 text-xs text-red-500">{errors.sobrenome.message}</p>}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-page-3">Empresa</label>
                <input id="field-page-3" {...register("empresa")} placeholder="Nome da sua empresa" className={inputClass} />
                {errors.empresa && <p className="mt-1 text-xs text-red-500">{errors.empresa.message}</p>}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-page-4">E-mail</label>
                <input id="field-page-4" {...register("email")} type="email" placeholder="voce@suaempresa.com" className={inputClass} />
                {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-page-5">WhatsApp</label>
                <input id="field-page-5" {...register("whatsapp")} placeholder="(00) 00000-0000" className={inputClass} />
                {errors.whatsapp && <p className="mt-1 text-xs text-red-500">{errors.whatsapp.message}</p>}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="password-page-1">Senha</label>
                <AdminPasswordInput id="password-page-1" {...register("senha")} placeholder="Crie uma senha" />
                <AdminPasswordStrength senha={senha} />
                {errors.senha && <p className="mt-1 text-xs text-red-500">{errors.senha.message}</p>}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="password-page-2">Confirmar senha</label>
                <AdminPasswordInput id="password-page-2" {...register("confirmarSenha")} placeholder="Repita a senha" />
                {errors.confirmarSenha && <p className="mt-1 text-xs text-red-500">{errors.confirmarSenha.message}</p>}
              </div>

              {errors.root && <p className="text-sm text-red-500">{errors.root.message}</p>}

              <button
                type="submit"
                disabled={primeiroAcesso.isPending}
                className="mt-2 flex h-11 items-center justify-center rounded-lg bg-admin-primary text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {primeiroAcesso.isPending ? "Criando..." : "Criar Administrador"}
              </button>
            </form>
          </div>

          <p className="mt-6 text-center text-xs text-admin-muted-foreground">DeliveryHub v1.0</p>
        </div>
      </div>
    </div>
  );
}
