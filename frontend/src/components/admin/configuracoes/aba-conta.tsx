"use client";

import { useEffect, useState } from "react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { SucessoToast, useSucessoToast } from "@/components/admin/shared/sucesso-toast";
import { ApiError, mediaUrl } from "@/lib/api-client";
import {MfaSettings} from './mfa-settings';
import { useAdminMe, useAlterarSenhaAdmin, useAtualizarPerfilAdmin } from "@/lib/queries/admin-auth";

const inputClass =
  "h-10 w-full rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";
const labelClass = "mb-1.5 block text-xs font-semibold text-admin-muted-foreground";

function separarNome(nomeCompleto: string) {
  const partes = nomeCompleto.trim().split(" ");
  return { nome: partes[0] ?? "", sobrenome: partes.slice(1).join(" ") };
}

export function AbaConta() {
  const { data: me, isLoading } = useAdminMe();
  const atualizarPerfil = useAtualizarPerfilAdmin();
  const alterarSenha = useAlterarSenhaAdmin();
  const { mensagem, mostrar } = useSucessoToast();

  const [nome, setNome] = useState("");
  const [sobrenome, setSobrenome] = useState("");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [fotoArquivo, setFotoArquivo] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [erroPerfil, setErroPerfil] = useState<string | null>(null);

  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [erroSenha, setErroSenha] = useState<string | null>(null);
  const [sucessoSenha, setSucessoSenha] = useState(false);

  useEffect(() => {
    if (!me) return;
    const { nome: primeiroNome, sobrenome: ultimoNome } = separarNome(me.nome);
    setNome(primeiroNome);
    setSobrenome(ultimoNome);
    setEmail(me.email);
    setWhatsapp(me.telefone);
    setFotoPreview(me.foto_perfil ? mediaUrl(me.foto_perfil)! : null);
    setFotoArquivo(null);
  }, [me]);

  const dirtyPerfil =
    !!me &&
    (nome !== separarNome(me.nome).nome ||
      sobrenome !== separarNome(me.nome).sobrenome ||
      email !== me.email ||
      whatsapp !== me.telefone ||
      !!fotoArquivo);

  async function onSalvarPerfil() {
    setErroPerfil(null);
    try {
      await atualizarPerfil.mutateAsync({ nome, sobrenome, email, whatsapp, ...(fotoArquivo ? { foto: fotoArquivo } : {}) });
      mostrar("Configurações atualizadas com sucesso.");
      setFotoArquivo(null);
    } catch (error) {
      setErroPerfil(error instanceof ApiError ? String(error.message) : "Erro ao salvar perfil.");
    }
  }

  async function onAlterarSenha() {
    setErroSenha(null);
    setSucessoSenha(false);
    if (novaSenha.length < 8) {
      setErroSenha("A nova senha deve ter ao menos 8 caracteres.");
      return;
    }
    if (novaSenha !== confirmarSenha) {
      setErroSenha("A confirmação não corresponde à nova senha.");
      return;
    }
    try {
      await alterarSenha.mutateAsync({ senha_atual: senhaAtual, nova_senha: novaSenha });
      setSenhaAtual("");
      setNovaSenha("");
      setConfirmarSenha("");
      setSucessoSenha(true);
    } catch (error) {
      setErroSenha(error instanceof ApiError ? String(error.message) : "Erro ao alterar senha.");
    }
  }

  if (isLoading || !me) return <AdminSkeleton className="h-96 w-full rounded-2xl" />;

  return (
    <div className="flex flex-col gap-5 pb-4">
      <DashboardCard interativo={false}>
        <DashboardCardHeader titulo="Meus Dados" />
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border border-admin-border bg-admin-muted">
              {fotoPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={fotoPreview} alt="Foto de perfil" className="h-full w-full object-cover" />
              ) : (
                <span className="text-lg font-bold text-admin-muted-foreground">{nome.charAt(0).toUpperCase()}</span>
              )}
            </div>
            <label className="flex h-9 cursor-pointer items-center rounded-lg border border-admin-border px-3 text-xs font-semibold text-admin-foreground hover:bg-admin-muted">
              Alterar foto
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const arquivo = e.target.files?.[0];
                  if (!arquivo) return;
                  setFotoArquivo(arquivo);
                  setFotoPreview(URL.createObjectURL(arquivo));
                }}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="field-aba-conta-1">Nome</label>
              <input id="field-aba-conta-1" value={nome} onChange={(e) => setNome(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass} htmlFor="field-aba-conta-2">Sobrenome</label>
              <input id="field-aba-conta-2" value={sobrenome} onChange={(e) => setSobrenome(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass} htmlFor="field-aba-conta-3">E-mail</label>
              <input id="field-aba-conta-3" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass} htmlFor="field-aba-conta-4">WhatsApp</label>
              <input id="field-aba-conta-4" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className={inputClass} />
            </div>
          </div>

          {erroPerfil && <p className="text-sm text-red-500">{erroPerfil}</p>}

          <button
            type="button"
            onClick={onSalvarPerfil}
            disabled={!dirtyPerfil || atualizarPerfil.isPending}
            className="flex h-10 w-fit items-center rounded-lg bg-admin-primary px-4 text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {atualizarPerfil.isPending ? "Salvando..." : "Salvar Alterações"}
          </button>
        </div>
      </DashboardCard>

      <DashboardCard interativo={false}>
        <DashboardCardHeader titulo="Alterar Senha" />
        <div className="flex flex-col gap-3">
          <div>
            <label className={labelClass} htmlFor="field-aba-conta-5">Senha Atual</label>
            <input id="field-aba-conta-5" type="password" value={senhaAtual} onChange={(e) => setSenhaAtual(e.target.value)} className={inputClass} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="field-aba-conta-6">Nova Senha</label>
              <input id="field-aba-conta-6" type="password" value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass} htmlFor="field-aba-conta-7">Confirmar Nova Senha</label>
              <input id="field-aba-conta-7" type="password" value={confirmarSenha} onChange={(e) => setConfirmarSenha(e.target.value)} className={inputClass} />
            </div>
          </div>

          {erroSenha && <p className="text-sm text-red-500">{erroSenha}</p>}
          {sucessoSenha && <p className="text-sm text-green-600 dark:text-green-400">Senha alterada com sucesso.</p>}

          <button
            type="button"
            onClick={onAlterarSenha}
            disabled={!senhaAtual || !novaSenha || alterarSenha.isPending}
            className="flex h-10 w-fit items-center rounded-lg bg-admin-primary px-4 text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {alterarSenha.isPending ? "Alterando..." : "Alterar Senha"}
          </button>
        </div>
      </DashboardCard>

      <DashboardCard interativo={false}><DashboardCardHeader titulo="Segundo fator da minha conta" /><MfaSettings /></DashboardCard>
      <SucessoToast mensagem={mensagem} />
    </div>
  );
}
