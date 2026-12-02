"use client";

import { Camera, Check, Moon, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ApiError, mediaUrl } from "@/lib/api-client";
import { useMe } from "@/lib/queries/auth";
import { useAtualizarFotoPerfil, useAtualizarPerfil } from "@/lib/queries/customers";
import { cn } from "@/lib/utils";

const inputClass = "h-11 w-full rounded-xl border bg-muted/40 px-4 text-sm outline-none focus:ring-2 focus:ring-primary/30";

export default function ContaPerfilPage() {
  const { data: me } = useMe();
  const { setTheme, resolvedTheme } = useTheme();
  const atualizarPerfil = useAtualizarPerfil();
  const atualizarFoto = useAtualizarFotoPerfil();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);

  useEffect(() => {
    if (me) {
      setNome(me.nome);
      setTelefone(me.telefone);
      setEmail(me.email);
    }
  }, [me]);

  async function salvar() {
    setErro(null);
    setSucesso(false);
    try {
      await atualizarPerfil.mutateAsync({ nome, telefone, email });
      setSucesso(true);
      setTimeout(() => setSucesso(false), 3000);
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível salvar as alterações.");
    }
  }

  async function onFotoSelecionada(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;
    try {
      await atualizarFoto.mutateAsync(arquivo);
    } catch {
      setErro("Não foi possível atualizar a foto.");
    } finally {
      e.target.value = "";
    }
  }

  function alterarTema(tema: "light" | "dark") {
    setTheme(tema);
    atualizarPerfil.mutate({ tema_preferido: tema });
  }

  if (!me) return null;

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl border bg-surface p-6 shadow-soft">
        <h2 className="mb-4 font-bold">Foto de perfil</h2>
        <div className="flex items-center gap-4">
          <div className="relative">
            <Avatar className="h-20 w-20">
              {me.foto_perfil && <AvatarImage src={mediaUrl(me.foto_perfil)!} alt={me.nome} />}
              <AvatarFallback className="text-xl">{me.nome.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white shadow-soft transition-transform hover:scale-105"
              aria-label="Alterar foto"
              disabled={atualizarFoto.isPending}
            >
              <Camera className="h-4 w-4" />
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={onFotoSelecionada} />
          </div>
          <p className="text-sm text-muted-foreground">{atualizarFoto.isPending ? "Enviando foto..." : "Clique no ícone para trocar sua foto."}</p>
        </div>
      </section>

      <section className="rounded-2xl border bg-surface p-6 shadow-soft">
        <h2 className="mb-4 font-bold">Dados pessoais</h2>
        <div className="flex flex-col gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-muted-foreground" htmlFor="field-page-1">Nome completo</label>
            <input id="field-page-1" value={nome} onChange={(e) => setNome(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-muted-foreground" htmlFor="field-page-2">WhatsApp</label>
            <input id="field-page-2" value={telefone} onChange={(e) => setTelefone(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-muted-foreground" htmlFor="field-page-3">E-mail</label>
            <input id="field-page-3" value={email} onChange={(e) => setEmail(e.target.value)} type="email" className={inputClass} />
          </div>

          {erro && <p className="text-xs text-red-500">{erro}</p>}

          <div className="mt-1 flex items-center gap-3">
            <Button className="rounded-full" onClick={salvar} disabled={atualizarPerfil.isPending}>
              {atualizarPerfil.isPending ? "Salvando..." : "Salvar alterações"}
            </Button>
            {sucesso && (
              <span className="flex items-center gap-1.5 text-sm font-medium text-green-600 dark:text-green-400">
                <Check className="h-4 w-4" />
                Salvo!
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border bg-surface p-6 shadow-soft">
        <h2 className="mb-4 font-bold">Tema</h2>
        <div className="grid grid-cols-2 gap-3 sm:w-80">
          <button
            type="button"
            onClick={() => alterarTema("light")}
            className={cn(
              "flex flex-col items-center gap-2 rounded-xl border p-4 transition-colors",
              resolvedTheme === "light" ? "border-primary bg-primary/5" : "hover:bg-muted"
            )}
          >
            <Sun className="h-5 w-5" />
            <span className="text-sm font-medium">Claro</span>
          </button>
          <button
            type="button"
            onClick={() => alterarTema("dark")}
            className={cn(
              "flex flex-col items-center gap-2 rounded-xl border p-4 transition-colors",
              resolvedTheme === "dark" ? "border-primary bg-primary/5" : "hover:bg-muted"
            )}
          >
            <Moon className="h-5 w-5" />
            <span className="text-sm font-medium">Escuro</span>
          </button>
        </div>
      </section>
    </div>
  );
}
