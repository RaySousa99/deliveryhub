"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AuthBanner } from "@/components/auth/auth-banner";
import { ForgotPasswordDialog } from "@/components/auth/forgot-password-dialog";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api-client";
import { useLogin } from "@/lib/queries/auth";

const schema = z.object({
  identificador: z.string().min(3, "Informe seu e-mail ou WhatsApp"),
  senha: z.string().min(1, "Informe sua senha"),
});

type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const login = useLogin();
  const [lembrarMe, setLembrarMe] = useState(true);
  const [esqueciSenhaAberto, setEsqueciSenhaAberto] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  async function onSubmit(data: FormData) {
    try {
      await login.mutateAsync({ ...data, lembrar_me: lembrarMe });
      router.push("/");
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? String(error.message) : "Erro ao entrar." });
    }
  }

  return (
    <div className="flex min-h-screen">
      <AuthBanner />

      <div className="flex flex-1 flex-col justify-center px-6 py-12 sm:px-12 lg:px-20">
        <div className="mx-auto w-full max-w-sm">
          <h1 className="text-3xl font-extrabold tracking-tight">Bem-vindo de volta</h1>
          <p className="mt-2 text-sm text-muted-foreground">Acesse sua conta para acompanhar seus pedidos.</p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 flex flex-col gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-muted-foreground" htmlFor="field-page-1">E-mail ou WhatsApp</label>
              <input id="field-page-1"
                {...register("identificador")}
                placeholder="seuemail@exemplo.com ou (00) 00000-0000"
                className="h-12 w-full rounded-xl border bg-muted/40 px-4 text-sm outline-none transition-shadow focus:ring-2 focus:ring-primary/30"
              />
              {errors.identificador && <p className="mt-1 text-xs text-red-500">{errors.identificador.message}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-muted-foreground" htmlFor="password-page-1">Senha</label>
              <PasswordInput id="password-page-1" {...register("senha")} placeholder="Sua senha" />
              {errors.senha && <p className="mt-1 text-xs text-red-500">{errors.senha.message}</p>}
            </div>

            <div className="flex items-center justify-between">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
                <input
                  type="checkbox"
                  checked={lembrarMe}
                  onChange={(e) => setLembrarMe(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--color-primary)]"
                />
                Lembrar de mim
              </label>
              <button
                type="button"
                onClick={() => setEsqueciSenhaAberto(true)}
                className="text-sm font-semibold text-primary hover:underline"
              >
                Esqueci minha senha
              </button>
            </div>

            {errors.root && <p className="text-sm text-red-500">{errors.root.message}</p>}

            <Button type="submit" size="lg" className="mt-2 h-12 rounded-full" disabled={login.isPending}>
              {login.isPending ? "Entrando..." : "Entrar"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Não tem conta?{" "}
            <Link href="/cadastro" className="font-semibold text-primary hover:underline">
              Criar conta
            </Link>
          </p>
        </div>
      </div>

      <ForgotPasswordDialog open={esqueciSenhaAberto} onOpenChange={setEsqueciSenhaAberto} />
    </div>
  );
}
