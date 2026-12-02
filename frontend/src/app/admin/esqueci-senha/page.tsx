"use client";

import Link from "next/link";
import { ArrowLeft, MailCheck } from "lucide-react";
import { useState } from "react";
import { AdminAuthBanner } from "@/components/admin/admin-auth-banner";
import { ApiError } from "@/lib/api-client";
import { useAdminEsqueciSenha } from "@/lib/queries/admin-auth";

export default function AdminEsqueciSenhaPage() {
  const esqueciSenha = useAdminEsqueciSenha();
  const [email, setEmail] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (!email.trim()) {
      setErro("Informe seu e-mail cadastrado.");
      return;
    }
    try {
      await esqueciSenha.mutateAsync({ email });
      setEnviado(true);
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível enviar o link de recuperação.");
    }
  }

  return (
    <div className="flex min-h-screen">
      <AdminAuthBanner />

      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-sm">
          <div className="rounded-2xl border border-admin-border bg-admin-surface p-8 shadow-sm">
            {enviado ? (
              <div className="text-center">
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-admin-primary/10 text-admin-primary">
                  <MailCheck className="h-7 w-7" />
                </div>
                <h1 className="text-xl font-bold text-admin-foreground">Verifique seu e-mail</h1>
                <p className="mt-2 text-sm text-admin-muted-foreground">
                  Se o e-mail informado pertencer a um administrador, você receberá um link para criar uma nova senha em
                  instantes.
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
                <h1 className="text-2xl font-bold tracking-tight text-admin-foreground">Recuperar senha</h1>
                <p className="mt-1.5 text-sm text-admin-muted-foreground">
                  Informe o e-mail da sua conta e enviaremos um link para você criar uma nova senha.
                </p>

                <form onSubmit={onSubmit} className="mt-7 flex flex-col gap-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-admin-muted-foreground" htmlFor="field-page-1">E-mail</label>
                    <input id="field-page-1"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      type="email"
                      autoFocus
                      placeholder="voce@suaempresa.com"
                      className="h-11 w-full rounded-lg border border-admin-border bg-admin-muted/60 px-4 text-sm text-admin-foreground outline-none transition-shadow focus:ring-2 focus:ring-admin-primary/30"
                    />
                    {erro && <p className="mt-1.5 text-xs text-red-500">{erro}</p>}
                  </div>

                  <button
                    type="submit"
                    disabled={esqueciSenha.isPending}
                    className="mt-2 flex h-11 items-center justify-center rounded-lg bg-admin-primary text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
                  >
                    {esqueciSenha.isPending ? "Enviando..." : "Enviar link de recuperação"}
                  </button>
                </form>
              </>
            )}
          </div>

          <Link
            href="/admin/login"
            className="mt-6 flex items-center justify-center gap-1.5 text-sm font-medium text-admin-muted-foreground hover:text-admin-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao login
          </Link>
        </div>
      </div>
    </div>
  );
}
