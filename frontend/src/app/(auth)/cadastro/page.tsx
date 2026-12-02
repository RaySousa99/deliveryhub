"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AuthBanner } from "@/components/auth/auth-banner";
import { PasswordInput } from "@/components/auth/password-input";
import { PasswordStrength, avaliarForcaSenha } from "@/components/auth/password-strength";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api-client";
import { useRegistro } from "@/lib/queries/auth";

const schema = z
  .object({
    nome: z.string().min(2, "Informe seu nome completo"),
    email: z.string().email("Informe um e-mail válido"),
    telefone: z.string().min(8, "Informe um telefone válido").optional().or(z.literal("")),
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

export default function CadastroPage() {
  const router = useRouter();
  const registro = useRegistro();
  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const senha = watch("senha") ?? "";

  async function onSubmit(data: FormData) {
    try {
      await registro.mutateAsync(data);
      router.push("/");
    } catch (error) {
      setError("root", {
        message: error instanceof ApiError ? String(error.message) : "Erro ao criar conta.",
      });
    }
  }

  return (
    <div className="flex min-h-screen">
      <AuthBanner />

      <div className="flex flex-1 flex-col justify-center px-6 py-12 sm:px-12 lg:px-20">
        <div className="mx-auto w-full max-w-sm">
          <h1 className="text-3xl font-extrabold tracking-tight">Criar conta</h1>
          <p className="mt-2 text-sm text-muted-foreground">Cadastre-se para acompanhar seus pedidos e salvar endereços.</p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 flex flex-col gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-muted-foreground" htmlFor="field-page-1">Nome completo</label>
              <input id="field-page-1"
                {...register("nome")}
                placeholder="Seu nome completo"
                className="h-12 w-full rounded-xl border bg-muted/40 px-4 text-sm outline-none transition-shadow focus:ring-2 focus:ring-primary/30"
              />
              {errors.nome && <p className="mt-1 text-xs text-red-500">{errors.nome.message}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-muted-foreground" htmlFor="field-page-2">E-mail</label>
              <input id="field-page-2"
                {...register("email")}
                type="email"
                placeholder="seuemail@exemplo.com"
                className="h-12 w-full rounded-xl border bg-muted/40 px-4 text-sm outline-none transition-shadow focus:ring-2 focus:ring-primary/30"
              />
              {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-muted-foreground" htmlFor="field-page-3">WhatsApp</label>
              <input id="field-page-3"
                {...register("telefone")}
                placeholder="(00) 00000-0000"
                className="h-12 w-full rounded-xl border bg-muted/40 px-4 text-sm outline-none transition-shadow focus:ring-2 focus:ring-primary/30"
              />
              {errors.telefone && <p className="mt-1 text-xs text-red-500">{errors.telefone.message}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-muted-foreground" htmlFor="password-page-1">Senha</label>
              <PasswordInput id="password-page-1" {...register("senha")} placeholder="Crie uma senha" />
              <PasswordStrength senha={senha} />
              {errors.senha && <p className="mt-1 text-xs text-red-500">{errors.senha.message}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-muted-foreground" htmlFor="password-page-2">Confirmar senha</label>
              <PasswordInput id="password-page-2" {...register("confirmarSenha")} placeholder="Repita a senha" />
              {errors.confirmarSenha && <p className="mt-1 text-xs text-red-500">{errors.confirmarSenha.message}</p>}
            </div>

            {errors.root && <p className="text-sm text-red-500">{errors.root.message}</p>}

            <Button type="submit" size="lg" className="mt-2 h-12 rounded-full" disabled={registro.isPending}>
              {registro.isPending ? "Criando conta..." : "Criar conta"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Já tem conta?{" "}
            <Link href="/login" className="font-semibold text-primary hover:underline">
              Entrar
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
