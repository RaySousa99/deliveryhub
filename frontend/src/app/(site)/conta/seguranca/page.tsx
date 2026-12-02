"use client";

import { Check, Laptop, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { PasswordInput } from "@/components/auth/password-input";
import { PasswordStrength, avaliarForcaSenha } from "@/components/auth/password-strength";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api-client";
import { useMe } from "@/lib/queries/auth";
import { useTrocarSenha } from "@/lib/queries/customers";
import { formatarDataHora } from "@/lib/pedido-labels";

export default function ContaSegurancaPage() {
  const { data: me } = useMe();
  const trocarSenha = useTrocarSenha();

  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);

  async function onSubmit() {
    setErro(null);
    setSucesso(false);

    if (!senhaAtual) {
      setErro("Informe sua senha atual.");
      return;
    }
    if (avaliarForcaSenha(novaSenha) < 3) {
      setErro("A nova senha precisa ser mais forte.");
      return;
    }
    if (novaSenha !== confirmarSenha) {
      setErro("As senhas não coincidem.");
      return;
    }

    try {
      await trocarSenha.mutateAsync({ senha_atual: senhaAtual, nova_senha: novaSenha });
      setSenhaAtual("");
      setNovaSenha("");
      setConfirmarSenha("");
      setSucesso(true);
      setTimeout(() => setSucesso(false), 3000);
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível alterar a senha.");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl border bg-surface p-6 shadow-soft">
        <h2 className="mb-4 font-bold">Alterar senha</h2>
        <div className="flex max-w-sm flex-col gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-muted-foreground" htmlFor="password-page-1">Senha atual</label>
            <PasswordInput id="password-page-1" value={senhaAtual} onChange={(e) => setSenhaAtual(e.target.value)} placeholder="Sua senha atual" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-muted-foreground" htmlFor="password-page-2">Nova senha</label>
            <PasswordInput id="password-page-2" value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} placeholder="Nova senha" />
            <PasswordStrength senha={novaSenha} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-muted-foreground" htmlFor="password-page-3">Confirmar nova senha</label>
            <PasswordInput id="password-page-3" value={confirmarSenha} onChange={(e) => setConfirmarSenha(e.target.value)} placeholder="Repita a nova senha" />
          </div>

          {erro && <p className="text-xs text-red-500">{erro}</p>}

          <div className="mt-1 flex items-center gap-3">
            <Button className="rounded-full" onClick={onSubmit} disabled={trocarSenha.isPending}>
              {trocarSenha.isPending ? "Alterando..." : "Alterar senha"}
            </Button>
            {sucesso && (
              <span className="flex items-center gap-1.5 text-sm font-medium text-green-600 dark:text-green-400">
                <Check className="h-4 w-4" />
                Senha alterada!
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border bg-surface p-6 shadow-soft">
        <h2 className="mb-4 font-bold">Atividade da conta</h2>
        <div className="flex items-center gap-3 rounded-xl bg-muted/60 p-4 text-sm">
          <ShieldCheck className="h-5 w-5 shrink-0 text-primary" />
          <div>
            <p className="font-medium">Último acesso</p>
            <p className="text-muted-foreground">{me?.ultimo_acesso ? formatarDataHora(me.ultimo_acesso) : "—"}</p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border bg-surface p-6 shadow-soft">
        <h2 className="mb-4 font-bold">Sessões ativas</h2>
        <div className="flex items-center gap-3 rounded-xl bg-muted/60 p-4 text-sm text-muted-foreground">
          <Laptop className="h-5 w-5 shrink-0" />
          <p>O gerenciamento detalhado de sessões ativas estará disponível em breve.</p>
        </div>
      </section>
    </div>
  );
}
