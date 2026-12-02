"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import { useState } from "react";
import { AuthBanner } from "@/components/auth/auth-banner";
import { PasswordInput } from "@/components/auth/password-input";
import { PasswordStrength, avaliarForcaSenha } from "@/components/auth/password-strength";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api-client";
import { useRedefinirSenha } from "@/lib/queries/auth";

export default function RedefinirSenhaPage() {
  const params = useParams<{ uid: string; token: string }>();
  const router = useRouter();
  const redefinirSenha = useRedefinirSenha();

  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [linkInvalido, setLinkInvalido] = useState(false);
  const [sucesso, setSucesso] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);

    if (avaliarForcaSenha(novaSenha) < 3) {
      setErro("A senha precisa ser mais forte.");
      return;
    }
    if (novaSenha !== confirmarSenha) {
      setErro("As senhas não coincidem.");
      return;
    }

    try {
      await redefinirSenha.mutateAsync({ uid: params.uid, token: params.token, nova_senha: novaSenha });
      setSucesso(true);
      setTimeout(() => router.push("/login"), 2500);
    } catch (error) {
      if (error instanceof ApiError && error.status === 400 && error.code === 'link_invalido') {
        setLinkInvalido(true);
      } else {
        setErro(error instanceof ApiError ? error.message : "Não foi possível redefinir sua senha.");
      }
    }
  }

  return (
    <div className="flex min-h-screen">
      <AuthBanner />

      <div className="flex flex-1 flex-col justify-center px-6 py-12 sm:px-12 lg:px-20">
        <div className="mx-auto w-full max-w-sm">
          {sucesso ? (
            <div className="text-center">
              <div className="mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-green-50 text-green-600 dark:bg-green-950/40 dark:text-green-400">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight">Senha redefinida!</h1>
              <p className="mt-2 text-sm text-muted-foreground">Você já pode entrar com sua nova senha. Redirecionando...</p>
            </div>
          ) : linkInvalido ? (
            <div className="text-center">
              <div className="mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-500 dark:bg-red-950/40 dark:text-red-400">
                <XCircle className="h-8 w-8" />
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight">Link inválido ou expirado</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Esse link de recuperação não é mais válido. Solicite um novo na tela de login.
              </p>
              <Button asChild size="lg" className="mt-6 w-full rounded-full">
                <Link href="/login">Voltar ao login</Link>
              </Button>
            </div>
          ) : (
            <>
              <h1 className="text-3xl font-extrabold tracking-tight">Criar nova senha</h1>
              <p className="mt-2 text-sm text-muted-foreground">Escolha uma nova senha para sua conta.</p>

              <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-muted-foreground" htmlFor="password-page-1">Nova senha</label>
                  <PasswordInput id="password-page-1" value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} placeholder="Crie uma nova senha" />
                  <PasswordStrength senha={novaSenha} />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-muted-foreground" htmlFor="password-page-2">Confirmar nova senha</label>
                  <PasswordInput id="password-page-2"
                    value={confirmarSenha}
                    onChange={(e) => setConfirmarSenha(e.target.value)}
                    placeholder="Repita a nova senha"
                  />
                </div>

                {erro && <p className="text-sm text-red-500">{erro}</p>}

                <Button type="submit" size="lg" className="mt-2 h-12 rounded-full" disabled={redefinirSenha.isPending}>
                  {redefinirSenha.isPending ? "Salvando..." : "Redefinir senha"}
                </Button>
              </form>
            </>
          )}

          <p className="mt-6 text-center text-sm text-muted-foreground">
            <Link href="/login" className="font-semibold text-primary hover:underline">
              Voltar ao login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
