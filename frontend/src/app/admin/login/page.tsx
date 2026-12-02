"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AdminAuthBanner } from "@/components/admin/admin-auth-banner";
import { AdminPasswordInput } from "@/components/admin/admin-password-input";
import {paginaInicial} from "@/lib/admin-access";
import { ApiError } from "@/lib/api-client";
import { useAdminLogin, useAdminMe, useAdminStatus } from "@/lib/queries/admin-auth";

const schema = z.object({
  email: z.string().email("Informe um e-mail válido"),
  senha: z.string().min(1, "Informe sua senha"),
  codigo: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function AdminLoginPage() {
  const router = useRouter();
  const { data: status } = useAdminStatus();
  const { data: me, isLoading: carregandoMe } = useAdminMe();
  const login = useAdminLogin();
  const [lembrarMe, setLembrarMe] = useState(true);
  const [exigirCodigo, setExigirCodigo] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    resetField,
    setFocus,
    watch,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema), defaultValues:{email:'',senha:'',codigo:''} });
  const email=watch('email');
  const senha=watch('senha');

  useEffect(()=>{
    setExigirCodigo(false);
    resetField('codigo');
    clearErrors();
  },[email,senha,resetField,clearErrors]);

  useEffect(()=>{
    if(exigirCodigo)setFocus('codigo');
  },[exigirCodigo,setFocus]);

  useEffect(() => {
    if (status && !status.existe_administrador) {
      router.replace("/admin/primeiro-acesso");
    } else if (!carregandoMe && me) {
      router.replace(paginaInicial(me));
    }
  }, [status, me, carregandoMe, router]);

  async function onSubmit(data: FormData) {
    if(exigirCodigo && !data.codigo?.trim()) {
      setError('codigo',{message:'Informe o código do autenticador ou de recuperação.'});
      setFocus('codigo');
      return;
    }
    try {
      const usuario=await login.mutateAsync({ ...data, codigo:exigirCodigo ? data.codigo?.trim() : undefined, lembrar_me: lembrarMe });
      router.push(paginaInicial(usuario));
    } catch (error) {
      if(error instanceof ApiError && error.detail && typeof error.detail==='object' && 'mfa_required' in error.detail && error.detail.mfa_required===true && !exigirCodigo) {
        clearErrors();
        setExigirCodigo(true);
        return;
      }
      setError("root", { message: error instanceof ApiError ? String(error.message) : "Erro ao entrar." });
    }
  }

  return (
    <div className="flex min-h-screen">
      <AdminAuthBanner />

      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-sm">
          <div className="rounded-2xl border border-admin-border bg-admin-surface p-8 shadow-sm">
            <h1 className="text-2xl font-bold tracking-tight text-admin-foreground">Painel Administrativo</h1>
            <p className="mt-1.5 text-sm text-admin-muted-foreground">Faça login para acessar o sistema.</p>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-7 flex flex-col gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-page-1">E-mail</label>
                <input id="field-page-1"
                  {...register("email")}
                  type="email"
                  disabled={login.isPending}
                  placeholder="voce@suaempresa.com"
                  className="h-11 w-full rounded-lg border border-admin-border bg-admin-muted/60 px-4 text-sm text-admin-foreground outline-none transition-shadow focus:ring-2 focus:ring-admin-primary/30"
                />
                {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="password-page-1">Senha</label>
                <AdminPasswordInput id="password-page-1" {...register("senha")} placeholder="Sua senha" disabled={login.isPending} />
                {errors.senha && <p className="mt-1 text-xs text-red-500">{errors.senha.message}</p>}
              </div>

              {exigirCodigo && <div>
                <p className="mb-3 text-sm text-admin-muted-foreground">Sua conta tem verificação em duas etapas. Informe o código do aplicativo autenticador ou um código de recuperação.</p>
                <label htmlFor="admin-login-codigo" className="text-xs font-semibold text-admin-muted-foreground">Código do autenticador</label>
                <input id="admin-login-codigo" {...register('codigo')} autoComplete="one-time-code" maxLength={32} disabled={login.isPending} className="mt-1 h-11 w-full rounded-lg border border-admin-border bg-admin-muted/60 px-4 text-sm" placeholder="Código ou recuperação" />
                {errors.codigo && <p role="alert" className="mt-1 text-xs text-red-500">{errors.codigo.message}</p>}
              </div>}
              <div className="flex items-center justify-between">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-admin-muted-foreground">
                  <input
                    type="checkbox"
                    checked={lembrarMe}
                    onChange={(e) => setLembrarMe(e.target.checked)}
                    className="h-4 w-4 rounded accent-[var(--admin-primary)]"
                  />
                  Lembrar de mim
                </label>
                <Link href="/admin/esqueci-senha" className="text-sm font-semibold text-admin-primary hover:underline">
                  Esqueci minha senha
                </Link>
              </div>

              {errors.root && <p className="text-sm text-red-500">{errors.root.message}</p>}

              <button
                type="submit"
                disabled={login.isPending}
                className="mt-2 flex h-11 items-center justify-center rounded-lg bg-admin-primary text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {login.isPending ? "Entrando..." : exigirCodigo ? "Confirmar código" : "Entrar"}
              </button>
            </form>
          </div>

          <p className="mt-6 text-center text-xs text-admin-muted-foreground">DeliveryHub</p>
        </div>
      </div>
    </div>
  );
}
