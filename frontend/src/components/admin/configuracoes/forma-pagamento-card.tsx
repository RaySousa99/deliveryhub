"use client";

import { useEffect, useState } from "react";
import { DashboardCard } from "@/components/admin/dashboard/dashboard-card";
import { ApiError } from "@/lib/api-client";
import { useAtualizarFormaPagamentoAdmin } from "@/lib/queries/admin-payments";
import { resolveFormaPagamentoIcon } from "@/lib/payment-icons";
import { cn } from "@/lib/utils";
import type { FormaPagamentoAdmin } from "@/types/admin-configuracoes";

const inputClass =
  "h-10 w-full rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";
const labelClass = "mb-1.5 block text-xs font-semibold text-admin-muted-foreground";

interface FormaPagamentoCardProps {
  forma: FormaPagamentoAdmin;
}

export function FormaPagamentoCard({ forma }: FormaPagamentoCardProps) {
  const atualizar = useAtualizarFormaPagamentoAdmin();
  const Icon = resolveFormaPagamentoIcon(forma.tipo);
  const [expandido, setExpandido] = useState(false);
  const [nomeExibicao, setNomeExibicao] = useState(forma.nome_exibicao);
  const [instrucoes, setInstrucoes] = useState(forma.instrucoes);
  const [pixNome, setPixNome] = useState(forma.pix_nome_beneficiario);
  const [pixCpfCnpj, setPixCpfCnpj] = useState(forma.pix_cpf_cnpj);
  const [pixBanco, setPixBanco] = useState(forma.pix_banco);
  const [pixChave, setPixChave] = useState(forma.pix_chave);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    setNomeExibicao(forma.nome_exibicao);
    setInstrucoes(forma.instrucoes);
    setPixNome(forma.pix_nome_beneficiario);
    setPixCpfCnpj(forma.pix_cpf_cnpj);
    setPixBanco(forma.pix_banco);
    setPixChave(forma.pix_chave);
  }, [forma]);

  async function onToggleAtivo() {
    setErro(null);
    try {
      await atualizar.mutateAsync({ id: forma.id, payload: { ativo: !forma.ativo } });
    } catch (error) {
      setErro(error instanceof ApiError ? String(error.message) : "Erro ao atualizar.");
    }
  }

  async function onSalvarDetalhes() {
    setErro(null);
    try {
      await atualizar.mutateAsync({
        id: forma.id,
        payload: {
          nome_exibicao: nomeExibicao,
          instrucoes,
          ...(forma.tipo === "pix"
            ? { pix_nome_beneficiario: pixNome, pix_cpf_cnpj: pixCpfCnpj, pix_banco: pixBanco, pix_chave: pixChave }
            : {}),
        },
      });
      setExpandido(false);
    } catch (error) {
      setErro(error instanceof ApiError ? String(error.message) : "Erro ao salvar.");
    }
  }

  return (
    <DashboardCard interativo={false} className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
            forma.ativo ? "bg-admin-primary/10 text-admin-primary" : "bg-admin-muted text-admin-muted-foreground"
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-admin-foreground">{forma.nome_exibicao}</p>
          {forma.tipo === "online" && <p className="text-xs text-admin-muted-foreground">Estrutura preparada</p>}
        </div>
        <button
          type="button"
          onClick={onToggleAtivo}
          disabled={atualizar.isPending}
          className={cn(
            "relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60",
            forma.ativo ? "bg-admin-primary" : "bg-admin-muted"
          )}
          aria-label={forma.ativo ? "Desativar" : "Ativar"}
        >
          <span
            className={cn(
              "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
              forma.ativo ? "translate-x-5" : "translate-x-0.5"
            )}
          />
        </button>
      </div>

      <button
        type="button"
        onClick={() => setExpandido((v) => !v)}
        className="w-fit text-xs font-semibold text-admin-primary hover:underline"
      >
        {expandido ? "Fechar detalhes" : "Editar detalhes"}
      </button>

      {expandido && (
        <div className="flex flex-col gap-3 border-t border-admin-border pt-3">
          <div>
            <label className={labelClass} htmlFor="field-forma-pagamento-card-1">Nome de exibição</label>
            <input id="field-forma-pagamento-card-1" value={nomeExibicao} onChange={(e) => setNomeExibicao(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass} htmlFor="field-forma-pagamento-card-2">Instruções (opcional)</label>
            <input id="field-forma-pagamento-card-2" value={instrucoes} onChange={(e) => setInstrucoes(e.target.value)} className={inputClass} placeholder="Ex: Levar maquininha" />
          </div>

          {forma.tipo === "pix" && (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="field-forma-pagamento-card-3">Nome do Beneficiário</label>
                  <input id="field-forma-pagamento-card-3" value={pixNome} onChange={(e) => setPixNome(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass} htmlFor="field-forma-pagamento-card-4">CPF/CNPJ</label>
                  <input id="field-forma-pagamento-card-4" value={pixCpfCnpj} onChange={(e) => setPixCpfCnpj(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass} htmlFor="field-forma-pagamento-card-5">Banco</label>
                  <input id="field-forma-pagamento-card-5" value={pixBanco} onChange={(e) => setPixBanco(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass} htmlFor="field-forma-pagamento-card-6">Chave PIX</label>
                  <input id="field-forma-pagamento-card-6" value={pixChave} onChange={(e) => setPixChave(e.target.value)} className={inputClass} />
                </div>
              </div>

              {forma.pix_qr_code_base64 && (
                <div className="flex items-center gap-3 rounded-xl bg-admin-muted/40 p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`data:image/png;base64,${forma.pix_qr_code_base64}`}
                    alt="QR Code PIX"
                    className="h-24 w-24 rounded-lg bg-white p-1"
                  />
                  <p className="text-xs text-admin-muted-foreground">
                    QR Code gerado automaticamente a partir da chave PIX cadastrada — pronto para pagamentos.
                  </p>
                </div>
              )}
            </>
          )}

          {erro && <p className="text-sm text-red-500">{erro}</p>}

          <button
            type="button"
            onClick={onSalvarDetalhes}
            disabled={atualizar.isPending}
            className="flex h-9 w-fit items-center rounded-lg bg-admin-primary px-4 text-xs font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {atualizar.isPending ? "Salvando..." : "Salvar detalhes"}
          </button>
        </div>
      )}
    </DashboardCard>
  );
}
