"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAdminPortalContainer } from "@/components/admin/use-admin-portal-container";
import { ApiError } from "@/lib/api-client";
import { useAtualizarAreaEntregaAdmin, useCriarAreaEntregaAdmin, useExcluirAreaEntregaAdmin } from "@/lib/queries/admin-delivery";
import type { AreaEntrega } from "@/types/admin-configuracoes";

const inputClass =
  "h-10 w-full rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";
const labelClass = "mb-1.5 block text-xs font-semibold text-admin-muted-foreground";

interface AreaEntregaModalProps {
  area: AreaEntrega | null;
  forcarPrincipal?: boolean;
  aberto: boolean;
  onClose: () => void;
}

export function AreaEntregaModal({ area, forcarPrincipal = false, aberto, onClose }: AreaEntregaModalProps) {
  const portalContainer = useAdminPortalContainer();
  const criar = useCriarAreaEntregaAdmin();
  const atualizar = useAtualizarAreaEntregaAdmin();
  const excluir = useExcluirAreaEntregaAdmin();

  const [nome, setNome] = useState("");
  const [bairro, setBairro] = useState("");
  const [taxaEntrega, setTaxaEntrega] = useState("0");
  const [pedidoMinimo, setPedidoMinimo] = useState("0");
  const [freteGratisAcimaDe, setFreteGratisAcimaDe] = useState("");
  const [tempoEstimado, setTempoEstimado] = useState(30);
  const [raioKm, setRaioKm] = useState("");
  const [valorPorKm, setValorPorKm] = useState("");
  const [ativo, setAtivo] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!aberto) return;
    setNome(area?.nome ?? "");
    setBairro(area?.bairro ?? "");
    setTaxaEntrega(area?.taxa_entrega ?? "0");
    setPedidoMinimo(area?.pedido_minimo ?? "0");
    setFreteGratisAcimaDe(area?.frete_gratis_acima_de ?? "");
    setTempoEstimado(area?.tempo_estimado_minutos ?? 30);
    setRaioKm(area?.raio_km ?? "");
    setValorPorKm(area?.valor_por_km ?? "");
    setAtivo(area?.ativo ?? true);
    setErro(null);
  }, [aberto, area]);

  const salvando = criar.isPending || atualizar.isPending;

  async function onSalvar() {
    if (!nome.trim()) {
      setErro("Informe um nome para identificar esta área.");
      return;
    }
    setErro(null);
    const payload = {
      nome,
      tipo: forcarPrincipal ? ("distancia" as const) : ("bairro" as const),
      bairro,
      taxa_entrega: taxaEntrega,
      pedido_minimo: pedidoMinimo,
      frete_gratis_acima_de: freteGratisAcimaDe || null,
      tempo_estimado_minutos: tempoEstimado,
      raio_km: raioKm || null,
      valor_por_km: valorPorKm || null,
      ativo,
      principal: forcarPrincipal,
    };
    try {
      if (area) {
        await atualizar.mutateAsync({ id: area.id, payload });
      } else {
        await criar.mutateAsync(payload);
      }
      onClose();
    } catch (error) {
      setErro(error instanceof ApiError ? String(error.message) : "Erro ao salvar.");
    }
  }

  async function onExcluir() {
    if (!area) return;
    try {
      await excluir.mutateAsync(area.id);
      onClose();
    } catch (error) {
      setErro(error instanceof ApiError ? String(error.message) : "Erro ao excluir.");
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={(open) => !open && onClose()}>
      <DialogContent container={portalContainer} className="max-w-lg bg-admin-surface text-admin-foreground">
        <DialogTitle className="text-admin-foreground">
          {forcarPrincipal ? "Configuração de Entrega Padrão" : area ? "Editar Bairro Atendido" : "Novo Bairro Atendido"}
        </DialogTitle>

        <div className="mt-4 flex max-h-[70vh] flex-col gap-3 overflow-y-auto pr-1">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="field-area-entrega-modal-1">Nome</label>
              <input id="field-area-entrega-modal-1" value={nome} onChange={(e) => setNome(e.target.value)} className={inputClass} placeholder="Ex: Região central" />
            </div>
            {!forcarPrincipal && (
              <div>
                <label className={labelClass} htmlFor="field-area-entrega-modal-2">Bairro</label>
                <input id="field-area-entrega-modal-2" value={bairro} onChange={(e) => setBairro(e.target.value)} className={inputClass} />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="field-area-entrega-modal-3">Pedido Mínimo</label>
              <input id="field-area-entrega-modal-3" type="number" step="0.01" value={pedidoMinimo} onChange={(e) => setPedidoMinimo(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass} htmlFor="field-area-entrega-modal-4">Taxa de Entrega</label>
              <input id="field-area-entrega-modal-4" type="number" step="0.01" value={taxaEntrega} onChange={(e) => setTaxaEntrega(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass} htmlFor="field-area-entrega-modal-5">Frete Grátis Acima de (opcional)</label>
              <input id="field-area-entrega-modal-5"
                type="number"
                step="0.01"
                value={freteGratisAcimaDe}
                onChange={(e) => setFreteGratisAcimaDe(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="field-area-entrega-modal-6">Tempo Médio de Entrega (min)</label>
              <input id="field-area-entrega-modal-6"
                type="number"
                min={0}
                value={tempoEstimado}
                onChange={(e) => setTempoEstimado(Number(e.target.value))}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="field-area-entrega-modal-7">Raio de Entrega (km, opcional)</label>
              <input id="field-area-entrega-modal-7" type="number" step="0.1" value={raioKm} onChange={(e) => setRaioKm(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass} htmlFor="field-area-entrega-modal-8">Valor por KM (opcional, estrutura preparada)</label>
              <input id="field-area-entrega-modal-8" type="number" step="0.01" value={valorPorKm} onChange={(e) => setValorPorKm(e.target.value)} className={inputClass} />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-sm text-admin-foreground">
            <input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} className="h-4 w-4 rounded accent-[var(--admin-primary)]" />
            Área ativa
          </label>

          {erro && <p className="text-sm text-red-500">{erro}</p>}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          {area && !forcarPrincipal ? (
            <button
              type="button"
              onClick={onExcluir}
              disabled={excluir.isPending}
              className="flex h-10 items-center rounded-lg px-4 text-sm font-semibold text-red-500 transition-colors hover:bg-red-50 disabled:opacity-60 dark:hover:bg-red-950/30"
            >
              {excluir.isPending ? "Excluindo..." : "Excluir"}
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 items-center rounded-lg border border-admin-border px-4 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={onSalvar}
              disabled={salvando}
              className="flex h-10 items-center rounded-lg bg-admin-primary px-4 text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {salvando ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
