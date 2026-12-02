"use client";

import { MailCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ApiError } from "@/lib/api-client";
import { useEsqueciSenha } from "@/lib/queries/auth";

interface ForgotPasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ForgotPasswordDialog({ open, onOpenChange }: ForgotPasswordDialogProps) {
  const [identificador, setIdentificador] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);
  const esqueciSenha = useEsqueciSenha();

  useEffect(() => {
    if (open) {
      setIdentificador("");
      setErro(null);
      setEnviado(false);
    }
  }, [open]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (!identificador.trim()) {
      setErro("Informe seu e-mail cadastrado.");
      return;
    }
    try {
      await esqueciSenha.mutateAsync({ identificador });
      setEnviado(true);
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível enviar o link de recuperação.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        {enviado ? (
          <div className="text-center">
            <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <MailCheck className="h-7 w-7" />
            </div>
            <DialogTitle>Verifique seu e-mail</DialogTitle>
            <p className="text-sm text-muted-foreground">
              Se o e-mail informado existir em nossa base, você receberá um link para criar uma nova senha em instantes.
            </p>
            <Button className="mt-4 w-full rounded-full" onClick={() => onOpenChange(false)}>
              Entendi
            </Button>
          </div>
        ) : (
          <form onSubmit={onSubmit}>
            <DialogTitle>Recuperar senha</DialogTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              Informe o e-mail da sua conta e enviaremos um link para você criar uma nova senha.
            </p>

            <input
              aria-label="E-mail cadastrado"
              value={identificador}
              onChange={(e) => setIdentificador(e.target.value)}
              placeholder="seuemail@exemplo.com"
              type="email"
              autoFocus
              className="mt-4 h-12 w-full rounded-xl border bg-muted/40 px-4 text-sm outline-none transition-shadow focus:ring-2 focus:ring-primary/30"
            />
            {erro && <p className="mt-1.5 text-xs text-red-500">{erro}</p>}

            <Button type="submit" size="lg" className="mt-4 w-full rounded-full" disabled={esqueciSenha.isPending}>
              {esqueciSenha.isPending ? "Enviando..." : "Enviar link de recuperação"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
