"use client";
import { useState } from 'react';
import Image from 'next/image';
import { useQueryClient } from '@tanstack/react-query';
import { adminApiClient } from '@/lib/admin-api-client';
import { useAdminMe } from '@/lib/queries/admin-auth';

export function MfaSettings() {
  const {data:me}=useAdminMe();const cache=useQueryClient();
  const [senha,setSenha]=useState('');const [codigo,setCodigo]=useState('');
  const [preparo,setPreparo]=useState<{uri:string;qr_code:string}|null>(null);
  const [recuperacao,setRecuperacao]=useState<string[]>([]);const [erro,setErro]=useState('');const [pendente,setPendente]=useState(false);
  async function executar(acao:'preparar'|'ativar'|'desativar') {
    setErro('');setPendente(true);
    try {
      if(acao==='preparar')setPreparo(await adminApiClient.post('/accounts/admin/configuracoes/dois-fatores/',{senha_atual:senha}));
      else {
        const result=await adminApiClient.patch<{codigos_recuperacao:string[]}>('/accounts/admin/configuracoes/dois-fatores/',{senha_atual:senha,codigo,dois_fatores_ativo:acao==='ativar'});
        setRecuperacao(result.codigos_recuperacao);setPreparo(null);setSenha('');setCodigo('');
        await cache.invalidateQueries({queryKey:['admin','me']});
      }
    }catch(e){setErro(e instanceof Error?e.message:'Não foi possível atualizar o segundo fator.');}
    finally{setPendente(false);}
  }
  const input='mt-1 h-10 w-full rounded-lg border border-admin-border bg-admin-surface px-3 text-sm';
  const button='w-fit rounded-lg bg-admin-primary px-4 py-2 text-sm font-semibold text-admin-primary-foreground disabled:opacity-50';
  return <div className="flex max-w-lg flex-col gap-3">
    <p className="text-sm">Segundo fator: <strong>{me?.dois_fatores_ativo?'Ativo':'Desativado'}</strong></p>
    <p className="text-xs text-admin-muted-foreground">Use um aplicativo autenticador. Após ativar, o login exigirá senha e código. Guarde os códigos de recuperação em local seguro.</p>
    <label className="text-xs">Senha atual<input type="password" autoComplete="current-password" className={input} value={senha} onChange={e=>setSenha(e.target.value)} /></label>
    {preparo&&<div><Image src={preparo.qr_code} alt="QR Code para configurar o autenticador" width={220} height={220} unoptimized /><p className="text-xs">Escaneie o QR Code e confirme com o código exibido no aplicativo. A preparação expira em 10 minutos.</p><details className="mt-2 text-xs"><summary>Configuração manual do autenticador</summary><code className="break-all">{preparo.uri}</code></details></div>}
    {(preparo||me?.dois_fatores_ativo)&&<label className="text-xs">Código do autenticador ou recuperação<input autoComplete="one-time-code" className={input} value={codigo} maxLength={32} onChange={e=>setCodigo(e.target.value)} /></label>}
    {erro&&<p role="alert" className="text-sm text-red-500">{erro}</p>}
    <button type="button" className={button} disabled={pendente||!senha} onClick={()=>executar(me?.dois_fatores_ativo?'desativar':preparo?'ativar':'preparar')}>{pendente?'Aguarde...':me?.dois_fatores_ativo?'Desativar segundo fator':preparo?'Confirmar ativação':'Preparar segundo fator'}</button>
    {recuperacao.length>0&&<div role="status" className="rounded-lg border border-admin-border p-3"><p className="mb-2 text-sm font-semibold">Segundo fator ativado. Salve estes códigos agora; cada um pode ser usado uma vez.</p><pre className="select-all text-sm">{recuperacao.join('\n')}</pre><button className="mt-3 text-sm underline" onClick={()=>setRecuperacao([])}>Já guardei os códigos</button></div>}
  </div>;
}
