"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api-client";
import { useLogin, useRegistro } from "@/lib/queries/auth";

type Modo = "escolha" | "convidado" | "login" | "cadastro";

const inputClass =
  "h-11 w-full rounded-xl border bg-muted/40 px-4 text-sm outline-none focus:ring-2 focus:ring-primary/30";

interface AuthChoiceProps {
  nomeContato: string;
  telefoneContato: string;
  onNomeChange: (value: string) => void;
  onTelefoneChange: (value: string) => void;
  confirmado: boolean;
  onConfirmar: () => void;
}

export function AuthChoice({
  nomeContato,
  telefoneContato,
  onNomeChange,
  onTelefoneChange,
  confirmado,
  onConfirmar,
}: AuthChoiceProps) {
  const [modo, setModo] = useState<Modo>("escolha");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  const login = useLogin();
  const registro = useRegistro();

  if (confirmado) {
    return (
      <div>
        <h2 className="mb-3 font-bold">Seus dados</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input value={nomeContato} onChange={(e) => onNomeChange(e.target.value)} placeholder="Nome completo" className={inputClass} />
          <input value={telefoneContato} onChange={(e) => onTelefoneChange(e.target.value)} placeholder="WhatsApp" className={inputClass} />
        </div>
      </div>
    );
  }

  if (modo === "login") {
    return (
      <div>
        <h2 className="mb-3 font-bold">Entrar</h2>
        <div className="flex flex-col gap-3">
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="E-mail ou WhatsApp" className={inputClass} />
          <input value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="Senha" type="password" className={inputClass} />
          {erro && <p className="text-xs text-red-500">{erro}</p>}
          <div className="flex gap-2">
            <Button
              className="rounded-full"
              disabled={login.isPending}
              onClick={async () => {
                setErro(null);
                try {
                  await login.mutateAsync({ identificador: email, senha });
                } catch (error) {
                  setErro(error instanceof ApiError ? error.message : "Não foi possível entrar.");
                }
              }}
            >
              {login.isPending ? "Entrando..." : "Entrar"}
            </Button>
            <Button variant="ghost" onClick={() => setModo("escolha")}>
              Voltar
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (modo === "cadastro") {
    return (
      <div>
        <h2 className="mb-3 font-bold">Criar conta</h2>
        <div className="flex flex-col gap-3">
          <input value={nomeContato} onChange={(e) => onNomeChange(e.target.value)} placeholder="Nome completo" className={inputClass} />
          <input value={telefoneContato} onChange={(e) => onTelefoneChange(e.target.value)} placeholder="WhatsApp" className={inputClass} />
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="E-mail (opcional)" type="email" className={inputClass} />
          <input value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="Senha" type="password" className={inputClass} />
          <input
            value={confirmarSenha}
            onChange={(e) => setConfirmarSenha(e.target.value)}
            placeholder="Confirmar senha"
            type="password"
            className={inputClass}
          />
          {erro && <p className="text-xs text-red-500">{erro}</p>}
          <div className="flex gap-2">
            <Button
              className="rounded-full"
              disabled={registro.isPending}
              onClick={async () => {
                setErro(null);
                if (!nomeContato.trim() || !telefoneContato.trim() || !senha) {
                  setErro("Preencha nome, WhatsApp e senha.");
                  return;
                }
                if (senha !== confirmarSenha) {
                  setErro("As senhas não coincidem.");
                  return;
                }
                try {
                  await registro.mutateAsync({
                    nome: nomeContato,
                    telefone: telefoneContato,
                    email: email || `${telefoneContato.replace(/\D/g, "")}@sem-email.deliveryhub`,
                    senha,
                  });
                } catch (error) {
                  setErro(error instanceof ApiError ? error.message : "Não foi possível criar a conta.");
                }
              }}
            >
              {registro.isPending ? "Criando conta..." : "Criar conta"}
            </Button>
            <Button variant="ghost" onClick={() => setModo("escolha")}>
              Voltar
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2 className="mb-3 font-bold">Como você quer continuar?</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Button variant="outline" className="h-auto rounded-2xl py-4" onClick={onConfirmar}>
          Continuar sem cadastro
        </Button>
        <Button variant="outline" className="h-auto rounded-2xl py-4" onClick={() => setModo("login")}>
          Já tenho conta
        </Button>
        <Button variant="outline" className="h-auto rounded-2xl py-4" onClick={() => setModo("cadastro")}>
          Criar conta
        </Button>
      </div>
    </div>
  );
}
