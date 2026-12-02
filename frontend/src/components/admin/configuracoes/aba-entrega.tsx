"use client";

import { useEffect, useState } from "react";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAdminPortalContainer } from "@/components/admin/use-admin-portal-container";
import { useConfiguracaoEntregaAdmin, useCidadesEntregaAdmin, useBloqueiosEntregaAdmin, useMunicipios, useSalvarEntrega } from "@/lib/queries/admin-delivery";
import type { BloqueioEntrega } from "@/lib/queries/admin-delivery";
import type { ConfiguracaoEntrega } from "@/lib/queries/delivery";

const input = "mt-1 h-10 w-full rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground";
const botao = "rounded-lg bg-admin-primary px-4 py-2 text-sm font-semibold text-admin-primary-foreground disabled:opacity-50";
const UFS = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];
const normalizar = (texto: string) => texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
type BloqueioInput = Omit<BloqueioEntrega, "id"> & {id?: number};

export function AbaEntrega() {
  const { data: config, isLoading } = useConfiguracaoEntregaAdmin();
  const { data: cidades = [] } = useCidadesEntregaAdmin();
  const { data: bloqueios = [] } = useBloqueiosEntregaAdmin();
  const [uf, setUf] = useState("SP");
  const [busca, setBusca] = useState("");
  const [cepCidade, setCepCidade] = useState("");
  const municipios = useMunicipios(uf);
  const salvar = useSalvarEntrega();
  const [form, setForm] = useState<ConfiguracaoEntrega | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [bloqueio, setBloqueio] = useState<BloqueioInput | null>(null);
  const portal = useAdminPortalContainer();
  useEffect(() => { if (config) setForm((atual) => atual ?? config); }, [config]);

  async function gravar(recurso: "configuracao" | "cidades" | "bloqueios", payload: unknown, id?: number, excluir?: boolean) {
    setErro(null); setMensagem(null);
    try { await salvar.mutateAsync({recurso, payload, id, excluir}); setMensagem("Configuração salva."); return true; }
    catch (error) { setErro(error instanceof Error ? error.message : "Não foi possível salvar."); return false; }
  }
  if (isLoading || !form) return <AdminSkeleton className="h-64 w-full rounded-2xl" />;
  const entregaDisponivel = form.ativa && cidades.some((cidade) => cidade.ativa);
  return <div className="flex flex-col gap-5">
    {erro && <p role="alert" className="text-sm text-red-500">{erro}</p>}
    {mensagem && <p role="status" className="text-sm text-green-600">{mensagem}</p>}
    <DashboardCard interativo={false}>
      <DashboardCardHeader titulo="Configuração de Entrega Padrão" />
      <label className="mb-3 flex items-center gap-2 font-semibold"><input type="checkbox" checked={form.ativa} onChange={(e) => setForm({...form, ativa: e.target.checked})} />Ativar entregas</label>
      <p className="mb-4 text-sm text-admin-muted-foreground">{entregaDisponivel ? "Entrega habilitada para as cidades marcadas abaixo." : "Entrega indisponível: ative as entregas e marque pelo menos uma cidade atendida."}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-semibold">Taxa de entrega (R$)<input className={input} type="number" min="0" step="0.01" value={form.taxa_entrega} onChange={(e) => setForm({...form, taxa_entrega:e.target.value})} /></label>
        <label className="text-xs font-semibold">Pedido mínimo (R$)<input className={input} type="number" min="0" step="0.01" value={form.pedido_minimo} onChange={(e) => setForm({...form, pedido_minimo:e.target.value})} /></label>
        <label className="text-xs font-semibold">Frete grátis acima de (opcional)<input className={input} type="number" min="0" step="0.01" value={form.frete_gratis_acima_de ?? ""} onChange={(e) => setForm({...form, frete_gratis_acima_de:e.target.value || null})} /></label>
        <label className="text-xs font-semibold">Tempo médio de entrega (min)<input className={input} type="number" min="0" value={form.tempo_estimado_minutos} onChange={(e) => setForm({...form, tempo_estimado_minutos:Number(e.target.value)})} /></label>
      </div>
      <button type="button" disabled={salvar.isPending} className={`${botao} mt-4`} onClick={() => gravar("configuracao", form)}>Salvar configuração de entrega</button>
    </DashboardCard>
    <DashboardCard interativo={false}>
      <DashboardCardHeader titulo="Cidades Atendidas" />
      <p className="mb-3 text-sm text-admin-muted-foreground">Marque as cidades onde a loja entrega. O CEP do cliente será conferido antes de aceitar o pedido.</p>
      <div className="mb-3 grid grid-cols-[80px_1fr] gap-3">
        <label className="text-xs">Estado<select aria-label="Estado das cidades" className={input} value={uf} onChange={(e) => {setUf(e.target.value);setBusca("");}}>{UFS.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="text-xs">Buscar cidade<input className={input} value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Digite o nome da cidade" /></label>
      </div>
      {municipios.isLoading ? <p className="text-sm">Carregando cidades...</p> : municipios.error ? <div><p className="text-sm text-admin-muted-foreground">A busca por cidades está indisponível agora. Você pode adicionar a cidade pelo CEP abaixo.</p><button className="text-sm underline" onClick={() => municipios.refetch()}>Tentar novamente</button></div> : <div className="max-h-64 overflow-y-auto rounded-lg border border-admin-border p-3">
        {(municipios.data ?? []).filter((m) => normalizar(m.nome).includes(normalizar(busca))).map((m) => {
          const cadastrada = cidades.find((c) => c.codigo_ibge === m.codigo_ibge);
          return <label key={m.codigo_ibge} className="flex cursor-pointer items-center gap-2 py-1.5 text-sm"><input type="checkbox" disabled={salvar.isPending} checked={cadastrada?.ativa ?? false} onChange={(e) => gravar("cidades", cadastrada ? {ativa:e.target.checked} : {...m, ativa:true}, cadastrada?.id)} />{m.nome} / {m.estado}</label>;
        })}
      </div>}
      <p className="mt-3 text-xs text-admin-muted-foreground">Cidades selecionadas: {cidades.filter((c) => c.ativa).map((c) => `${c.nome}/${c.estado}`).join(", ") || "Nenhuma — a entrega fica desativada para o cliente."}</p>
      <div className="mt-4 flex flex-wrap items-end gap-3"><label className="text-xs">Ou adicione uma cidade pelo CEP<input aria-label="CEP de uma cidade atendida" className={input} value={cepCidade} maxLength={9} onChange={(e) => setCepCidade(e.target.value)} placeholder="CEP de um endereço dessa cidade" /></label><button className={botao} disabled={salvar.isPending || cepCidade.replace(/\D/g, "").length !== 8} onClick={async () => {if(await gravar("cidades",{cep:cepCidade,ativa:true}))setCepCidade("");}}>Adicionar cidade pelo CEP</button></div>
      {cidades.length > 0 && <div className="mt-3 flex flex-wrap gap-3">{cidades.map((c) => <label key={c.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={c.ativa} disabled={salvar.isPending} onChange={(e) => gravar("cidades",{ativa:e.target.checked},c.id)} />{c.nome}/{c.estado}</label>)}</div>}
    </DashboardCard>
    <DashboardCard interativo={false}>
      <DashboardCardHeader titulo="Bairros Não Atendidos" acao={<button type="button" className={botao} onClick={() => {setErro(null);setBloqueio({nome:"",bairro:"",cidade:null,cep_inicial:"",cep_final:"",ativo:true});}}>Adicionar bloqueio</button>} />
      <p className="mb-3 text-sm text-admin-muted-foreground">Bloqueie um CEP ou uma faixa de CEPs, mesmo dentro de uma cidade atendida. Esses endereços não poderão finalizar pedidos de entrega.</p>
      {!bloqueios.length ? <p className="py-4 text-sm text-admin-muted-foreground">Nenhum bairro ou CEP bloqueado.</p> : <div className="divide-y divide-admin-border">{bloqueios.map((b) => <button key={b.id} type="button" className="flex w-full flex-wrap items-center justify-between gap-2 py-3 text-left text-sm" onClick={() => {setErro(null);setBloqueio(b);}}><span><strong>{b.nome}</strong><span className="block text-xs text-admin-muted-foreground">{b.bairro && `${b.bairro} · `}{b.cep_inicial} a {b.cep_final}</span></span><span>{b.ativo ? "Bloqueado" : "Inativo"}</span></button>)}</div>}
    </DashboardCard>
    <Dialog open={bloqueio !== null} onOpenChange={(open) => !open && setBloqueio(null)}><DialogContent container={portal} className="max-w-lg bg-admin-surface text-admin-foreground"><DialogTitle>{bloqueio?.id ? "Editar bairro não atendido" : "Novo bairro não atendido"}</DialogTitle>
      {bloqueio && <div className="flex flex-col gap-3">
        <label className="text-xs">Nome do bloqueio<input className={input} value={bloqueio.nome} onChange={(e) => setBloqueio({...bloqueio,nome:e.target.value})} /></label>
        <label className="text-xs">Bairro (opcional, bloqueia também pelo nome)<input className={input} value={bloqueio.bairro} onChange={(e) => setBloqueio({...bloqueio,bairro:e.target.value})} /></label>
        <label className="text-xs">Cidade<select className={input} value={bloqueio.cidade ?? ""} onChange={(e) => setBloqueio({...bloqueio,cidade:e.target.value ? Number(e.target.value) : null})}><option value="">Todas as cidades atendidas</option>{cidades.map((c) => <option key={c.id} value={c.id}>{c.nome}/{c.estado}</option>)}</select></label>
        <div className="grid grid-cols-2 gap-3"><label className="text-xs">CEP inicial<input className={input} maxLength={9} value={bloqueio.cep_inicial} onChange={(e) => setBloqueio({...bloqueio,cep_inicial:e.target.value})} /></label><label className="text-xs">CEP final (opcional)<input className={input} maxLength={9} value={bloqueio.cep_final} onChange={(e) => setBloqueio({...bloqueio,cep_final:e.target.value})} /></label></div>
        <p className="text-xs text-admin-muted-foreground">Para bloquear apenas um CEP, deixe o CEP final vazio.</p>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={bloqueio.ativo} onChange={(e) => setBloqueio({...bloqueio,ativo:e.target.checked})} />Bloqueio ativo</label>
        {erro && <p role="alert" className="text-sm text-red-500">{erro}</p>}
        <div className="flex flex-wrap justify-between gap-2">{bloqueio.id && <button type="button" disabled={salvar.isPending} className="text-sm font-semibold text-red-500" onClick={async () => {if(await gravar("bloqueios",undefined,bloqueio.id,true))setBloqueio(null);}}>Excluir bloqueio</button>}<button type="button" className={botao} disabled={salvar.isPending} onClick={async () => {if(await gravar("bloqueios",{...bloqueio,cep_final:bloqueio.cep_final || bloqueio.cep_inicial},bloqueio.id))setBloqueio(null);}}>Salvar bloqueio</button></div>
      </div>}
    </DialogContent></Dialog>
  </div>;
}
