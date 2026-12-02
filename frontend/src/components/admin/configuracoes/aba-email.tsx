"use client";

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { AdminPasswordInput } from '@/components/admin/admin-password-input';
import { AdminSkeleton } from '@/components/admin/admin-skeleton';
import { DashboardCard, DashboardCardHeader } from '@/components/admin/dashboard/dashboard-card';
import { useAdminMe } from '@/lib/queries/admin-auth';
import { ApiError } from '@/lib/api-client';
import { EMAIL_QUERY_KEY, useConfiguracaoEmail, salvarConfiguracaoEmail, testarConfiguracaoEmail, removerConfiguracaoEmail } from '@/lib/queries/admin-email';

const botao = 'min-h-10 rounded-lg border border-admin-border px-4 py-2 text-sm font-semibold disabled:cursor-wait disabled:opacity-60';

export function AbaEmail({primeiroAcesso = false}: {primeiroAcesso?: boolean}) {
  const {data: me} = useAdminMe();
  const consulta = useConfiguracaoEmail();
  const config = consulta.data;
  const cache = useQueryClient();
  const [remetente, setRemetente] = useState('');
  const [senha, setSenha] = useState('');
  const [acao, setAcao] = useState<'salvar' | 'testar' | 'remover' | null>(null);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [confirmarRemocao, setConfirmarRemocao] = useState(false);

  useEffect(() => {
    if (config) { setRemetente(config.remetente || me?.email || ''); setSenha(''); }
  }, [config, me?.email]);

  async function enviar(tipo: 'salvar' | 'testar') {
    setErro(''); setMensagem('');
    const email = remetente.trim();
    if (!z.string().email().safeParse(email).success) { setErro('Informe um e-mail remetente válido.'); return; }
    const senhaLimpa = senha.replace(/\s/g, '');
    const manter = config?.origem === 'painel' && config.configurado && email.toLowerCase() === config.remetente.toLowerCase();
    if (!senhaLimpa && !manter) { setErro('Informe a senha de aplicativo gerada pelo Google.'); return; }
    if (senhaLimpa && !/^[A-Za-z0-9]{16}$/.test(senhaLimpa)) { setErro('A senha de aplicativo deve ter 16 caracteres. Você pode colar com os espaços do Google.'); return; }
    setAcao(tipo);
    try {
      const dados = {remetente: email, ...(senhaLimpa ? {senha_aplicativo: senhaLimpa} : {})};
      if (tipo === 'testar') {
        const resposta = await testarConfiguracaoEmail(dados);
        setMensagem(`${resposta.detail} O teste foi enviado para ${config?.destinatario_teste || me?.email}.${senhaLimpa || !manter ? ' Para aplicar os dados informados, use Salvar configuração.' : ''}`);
      } else {
        const resposta = await salvarConfiguracaoEmail(dados);
        cache.setQueryData(EMAIL_QUERY_KEY, resposta);
        setSenha('');
        setMensagem('Configuração salva. O envio usará esta conta, e cada recuperação será enviada ao e-mail cadastrado do cliente ou administrador.');
      }
    } catch (e) { setErro(e instanceof ApiError ? e.message : 'Não foi possível concluir. Confira sua conexão e tente novamente.'); }
    finally { setAcao(null); }
  }

  async function remover() {
    setAcao('remover'); setErro(''); setMensagem('');
    try {
      const resposta = await removerConfiguracaoEmail();
      cache.setQueryData(EMAIL_QUERY_KEY, resposta);
      setSenha(''); setConfirmarRemocao(false);
      setMensagem('Autorização removida do sistema. Você pode revogar a senha de aplicativo também na sua Conta Google.');
    } catch (e) { setErro(e instanceof ApiError ? e.message : 'Não foi possível remover a autorização. Tente novamente.'); }
    finally { setAcao(null); }
  }

  if (consulta.isLoading) return <AdminSkeleton className="h-72 w-full rounded-2xl" />;
  if (consulta.isError) return <div role="alert" className="rounded-xl border border-admin-border p-5"><p>Não foi possível carregar a configuração de e-mail.</p><button className={`${botao} mt-3`} onClick={() => consulta.refetch()}>Tentar novamente</button>{primeiroAcesso && <Link href="/admin/dashboard" className="ml-4 text-sm underline">Configurar depois</Link>}</div>;

  return <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
    {primeiroAcesso && <div className="rounded-xl border border-admin-border bg-admin-surface p-5"><h1 className="text-xl font-bold">Administrador criado com sucesso</h1><p className="mt-2 text-sm text-admin-muted-foreground">Agora você pode configurar os e-mails de recuperação de senha. Esta etapa é opcional e também está disponível em Configurações &gt; E-mail.</p></div>}
    <DashboardCard interativo={false}>
      <DashboardCardHeader titulo="Envio de e-mails" />
      <p className="mb-4 text-sm text-admin-muted-foreground">Conecte uma conta Gmail ou Google Workspace para enviar as mensagens da loja. Clientes e administradores receberão a recuperação no próprio e-mail cadastrado.</p>
      <p className="mb-5 rounded-lg bg-admin-muted p-3 text-sm" role="status">{config?.configurado ? `Envio configurado por ${config.origem === 'painel' ? 'este painel' : 'configuração do servidor'}.` : 'O envio de e-mails ainda não está configurado.'}</p>
      <form onSubmit={e => { e.preventDefault(); void enviar('salvar'); }} className="flex flex-col gap-4">
        <div><label htmlFor="email-remetente" className="mb-1.5 block text-sm font-semibold">E-mail remetente</label><input id="email-remetente" type="email" required value={remetente} disabled={!!acao} onChange={e => {setRemetente(e.target.value); setMensagem(''); setErro('');}} className="h-11 w-full rounded-lg border border-admin-border bg-admin-muted/60 px-4 text-sm outline-none focus:ring-2 focus:ring-admin-primary/30" autoComplete="email" /><p className="mt-1 text-xs text-admin-muted-foreground">Pode ser o e-mail do administrador ou outra conta Google da loja.</p></div>
        <div><label htmlFor="email-senha-aplicativo" className="mb-1.5 block text-sm font-semibold">Senha de aplicativo do Google</label><AdminPasswordInput id="email-senha-aplicativo" value={senha} disabled={!!acao} onChange={e => {setSenha(e.target.value); setMensagem(''); setErro('');}} autoComplete="new-password" maxLength={128} placeholder={config?.configurado && config.origem === 'painel' ? 'Deixe em branco para manter a senha salva' : 'Cole a senha de aplicativo'} /><p className="mt-2 text-xs text-admin-muted-foreground">Use a senha exclusiva gerada pelo Google para este sistema. Ative a verificação em duas etapas na Conta Google para criá-la.</p><a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-semibold text-admin-primary underline">Criar senha de aplicativo no Google</a><p className="mt-1 text-xs text-admin-muted-foreground">Se a opção não aparecer, consulte a <a href="https://support.google.com/accounts/answer/185833?hl=pt-BR" target="_blank" rel="noopener noreferrer" className="underline">ajuda do Google</a>. Algumas contas possuem restrições.</p></div>
        <p className="text-xs text-admin-muted-foreground">A credencial será protegida no servidor. O e-mail de teste será enviado para {config?.destinatario_teste || me?.email}.</p>
        {erro && <p role="alert" className="text-sm text-red-500">{erro}</p>}
        {mensagem && <p role="status" className="rounded-lg border border-admin-border p-3 text-sm">{mensagem}</p>}
        <div className="flex flex-wrap gap-3"><button type="button" className={botao} disabled={!!acao} onClick={() => enviar('testar')}>{acao === 'testar' ? 'Enviando teste...' : 'Testar envio'}</button><button type="submit" className={`${botao} border-transparent bg-admin-primary text-admin-primary-foreground`} disabled={!!acao}>{acao === 'salvar' ? 'Validando e salvando...' : 'Salvar configuração'}</button></div>
      </form>
      {config?.configurado && <div className="mt-6 border-t border-admin-border pt-4">{confirmarRemocao ? <div className="flex flex-col gap-3"><p className="text-sm">Remover a autorização? A recuperação por e-mail ficará indisponível até uma nova configuração.</p><div className="flex flex-wrap gap-3"><button type="button" className={botao} disabled={!!acao} onClick={() => setConfirmarRemocao(false)}>Cancelar</button><button type="button" className={`${botao} text-red-500`} disabled={!!acao} onClick={remover}>{acao === 'remover' ? 'Removendo...' : 'Confirmar remoção'}</button></div></div> : <button type="button" className="text-sm font-semibold text-red-500" disabled={!!acao} onClick={() => setConfirmarRemocao(true)}>Remover autorização</button>}</div>}
    </DashboardCard>
    {primeiroAcesso && <Link href="/admin/dashboard" className="self-start rounded-lg border border-admin-border px-4 py-3 text-sm font-semibold">{config?.configurado ? 'Continuar para o painel' : 'Configurar depois'}</Link>}
  </div>;
}
