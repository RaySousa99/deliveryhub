"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import { useState } from "react";
import { AdminAuthBanner } from "@/components/admin/admin-auth-banner";
import { AdminPasswordInput } from "@/components/admin/admin-password-input";
import { AdminPasswordStrength, avaliarForcaSenha } from "@/components/admin/admin-password-strength";
import { ApiError } from "@/lib/api-client";
import { useRedefinirSenha } from "@/lib/queries/auth";

export default function AdminRedefinirSenhaPage() {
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
      setTimeout(() => router.push("/admin/login"), 2500);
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
      <AdminAuthBanner />

      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-sm">
          <div className="rounded-2xl border border-admin-border bg-admin-surface p-8 shadow-sm">
            {sucesso ? (
              <div className="text-center">
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-green-50 text-green-600 dark:bg-green-950/40 dark:text-green-400">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <h1 className="text-xl font-bold text-admin-foreground">Senha redefinida!</h1>
                <p className="mt-2 text-sm text-admin-muted-foreground">Você já pode entrar com sua nova senha. Redirecionando...</p>
              </div>
            ) : linkInvalido ? (
              <div className="text-center">
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-500 dark:bg-red-950/40 dark:text-red-400">
                  <XCircle className="h-7 w-7" />
                </div>
                <h1 className="text-xl font-bold text-admin-foreground">Link inválido ou expirado</h1>
                <p className="mt-2 text-sm text-admin-muted-foreground">
                  Esse link de recuperação não é mais válido. Solicite um novo na tela de login.
                </p>
                <Link
                  href="/admin/login"
                  className="mt-6 flex h-11 items-center justify-center rounded-lg bg-admin-primary text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90"
                >
                  Voltar ao login
                </Link>
              </div>
            ) : (
              <>
                <h1 className="text-2xl font-bold tracking-tight text-admin-foreground">Criar nova senha</h1>
                <p className="mt-1.5 text-sm text-admin-muted-foreground">Escolha uma nova senha para sua conta.</p>

                <form onSubmit={onSubmit} className="mt-7 flex flex-col gap-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="password-page-1">Nova senha</label>
                    <AdminPasswordInput id="password-page-1" value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} placeholder="Crie uma nova senha" />
                    <AdminPasswordStrength senha={novaSenha} />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="password-page-2">Confirmar nova senha</label>
                    <AdminPasswordInput id="password-page-2"
                      value={confirmarSenha}
                      onChange={(e) => setConfirmarSenha(e.target.value)}
                      placeholder="Repita a nova senha"
                    />
                  </div>

                  {erro && <p className="text-sm text-red-500">{erro}</p>}

                  <button
                    type="submit"
                    disabled={redefinirSenha.isPending}
                    className="mt-2 flex h-11 items-center justify-center rounded-lg bg-admin-primary text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
                  >
                    {redefinirSenha.isPending ? "Salvando..." : "Redefinir senha"}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
