"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAdminPortalContainer } from "@/components/admin/use-admin-portal-container";
import { ApiError, mediaUrl } from "@/lib/api-client";
import { useAtualizarBannerAdmin, useCriarBannerAdmin, useExcluirBannerAdmin } from "@/lib/queries/admin-store";
import { cn } from "@/lib/utils";
import type { BannerAdmin } from "@/types/admin-configuracoes";

const inputClass =
  "h-10 w-full rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary";
const labelClass = "mb-1.5 block text-xs font-semibold text-admin-muted-foreground";

function paraDatetimeLocal(iso: string | null) {
  if (!iso) return "";
  const data = new Date(iso);
  const offset = data.getTimezoneOffset();
  const local = new Date(data.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

interface BannerModalProps {
  banner: BannerAdmin | null;
  aberto: boolean;
  onClose: () => void;
}

export function BannerModal({ banner, aberto, onClose }: BannerModalProps) {
  const portalContainer = useAdminPortalContainer();
  const criar = useCriarBannerAdmin();
  const atualizar = useAtualizarBannerAdmin();
  const excluir = useExcluirBannerAdmin();

  const [titulo, setTitulo] = useState("");
  const [subtitulo, setSubtitulo] = useState("");
  const [textoBotao, setTextoBotao] = useState("");
  const [link, setLink] = useState("");
  const [corTexto, setCorTexto] = useState("#18181B");
  const [overlay, setOverlay] = useState(0);
  const [ordem, setOrdem] = useState(0);
  const [ativo, setAtivo] = useState(true);
  const [validoDe, setValidoDe] = useState("");
  const [validoAte, setValidoAte] = useState("");
  const [imagemArquivo, setImagemArquivo] = useState<File | null>(null);
  const [imagemPreview, setImagemPreview] = useState<string | null>(null);
  const [imagemMobileArquivo, setImagemMobileArquivo] = useState<File | null>(null);
  const [imagemMobilePreview, setImagemMobilePreview] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!aberto) return;
    setTitulo(banner?.titulo ?? "");
    setSubtitulo(banner?.subtitulo ?? "");
    setTextoBotao(banner?.texto_botao ?? "");
    setLink(banner?.link ?? "");
    setCorTexto(banner?.cor_texto || "#18181B");
    setOverlay(banner?.overlay_opacidade ?? 0);
    setOrdem(banner?.ordem ?? 0);
    setAtivo(banner?.ativo ?? true);
    setValidoDe(paraDatetimeLocal(banner?.valido_de ?? null));
    setValidoAte(paraDatetimeLocal(banner?.valido_ate ?? null));
    setImagemArquivo(null);
    setImagemPreview(banner?.imagem ? mediaUrl(banner.imagem)! : null);
    setImagemMobileArquivo(null);
    setImagemMobilePreview(banner?.imagem_mobile ? mediaUrl(banner.imagem_mobile)! : null);
    setErro(null);
  }, [aberto, banner]);

  const salvando = criar.isPending || atualizar.isPending;

  async function onSalvar() {
    if (!banner && !imagemArquivo) {
      setErro("Envie a imagem desktop do banner.");
      return;
    }
    setErro(null);
    const payload = {
      titulo,
      subtitulo,
      texto_botao: textoBotao,
      link,
      cor_texto: corTexto,
      overlay_opacidade: overlay,
      ordem,
      ativo,
      valido_de: validoDe ? new Date(validoDe).toISOString() : null,
      valido_ate: validoAte ? new Date(validoAte).toISOString() : null,
      ...(imagemArquivo ? { imagem: imagemArquivo } : {}),
      ...(imagemMobileArquivo ? { imagem_mobile: imagemMobileArquivo } : {}),
    };
    try {
      if (banner) {
        await atualizar.mutateAsync({ id: banner.id, payload });
      } else {
        await criar.mutateAsync(payload);
      }
      onClose();
    } catch (error) {
      setErro(error instanceof ApiError ? String(error.message) : "Erro ao salvar banner.");
    }
  }

  async function onExcluir() {
    if (!banner) return;
    try {
      await excluir.mutateAsync(banner.id);
      onClose();
    } catch (error) {
      setErro(error instanceof ApiError ? String(error.message) : "Erro ao excluir banner.");
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={(open) => !open && onClose()}>
      <DialogContent container={portalContainer} className="max-w-xl bg-admin-surface text-admin-foreground">
        <DialogTitle className="text-admin-foreground">{banner ? "Editar Banner" : "Novo Banner"}</DialogTitle>

        <div className="mt-4 flex max-h-[70vh] flex-col gap-4 overflow-y-auto pr-1">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Imagem Desktop</label>
              <div className="flex h-24 items-center justify-center overflow-hidden rounded-lg border border-dashed border-admin-border bg-admin-muted/40">
                {imagemPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imagemPreview} alt="Prévia desktop" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-xs text-admin-muted-foreground">Sem imagem</span>
                )}
              </div>
              <label className="mt-1.5 flex h-9 cursor-pointer items-center justify-center rounded-lg border border-admin-border text-xs font-semibold text-admin-foreground hover:bg-admin-muted">
                Enviar imagem
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const arquivo = e.target.files?.[0];
                    if (!arquivo) return;
                    setImagemArquivo(arquivo);
                    setImagemPreview(URL.createObjectURL(arquivo));
                  }}
                />
              </label>
            </div>
            <div>
              <label className={labelClass}>Imagem Mobile (opcional)</label>
              <div className="flex h-24 items-center justify-center overflow-hidden rounded-lg border border-dashed border-admin-border bg-admin-muted/40">
                {imagemMobilePreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imagemMobilePreview} alt="Prévia mobile" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-xs text-admin-muted-foreground">Usa a desktop</span>
                )}
              </div>
              <label className="mt-1.5 flex h-9 cursor-pointer items-center justify-center rounded-lg border border-admin-border text-xs font-semibold text-admin-foreground hover:bg-admin-muted">
                Enviar imagem
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const arquivo = e.target.files?.[0];
                    if (!arquivo) return;
                    setImagemMobileArquivo(arquivo);
                    setImagemMobilePreview(URL.createObjectURL(arquivo));
                  }}
                />
              </label>
            </div>
          </div>

          <div>
            <label className={labelClass} htmlFor="field-banner-modal-1">Título</label>
            <input id="field-banner-modal-1" value={titulo} onChange={(e) => setTitulo(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass} htmlFor="field-banner-modal-2">Subtítulo</label>
            <input id="field-banner-modal-2" value={subtitulo} onChange={(e) => setSubtitulo(e.target.value)} className={inputClass} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="field-banner-modal-3">Texto do Botão</label>
              <input id="field-banner-modal-3" value={textoBotao} onChange={(e) => setTextoBotao(e.target.value)} className={inputClass} placeholder="Peça agora" />
            </div>
            <div>
              <label className={labelClass} htmlFor="field-banner-modal-4">Link</label>
              <input id="field-banner-modal-4" value={link} onChange={(e) => setLink(e.target.value)} className={inputClass} placeholder="/#promocoes-do-dia" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className={labelClass}>Cor do Texto</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={corTexto}
                  onChange={(e) => setCorTexto(e.target.value)}
                  className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-admin-border bg-admin-surface"
                />
                <input value={corTexto} onChange={(e) => setCorTexto(e.target.value)} className={inputClass} />
              </div>
            </div>
            <div>
              <label className={labelClass} htmlFor="field-banner-modal-5">Overlay ({overlay}%)</label>
              <input id="field-banner-modal-5"
                type="range"
                min={0}
                max={100}
                value={overlay}
                onChange={(e) => setOverlay(Number(e.target.value))}
                className="mt-2.5 w-full accent-[var(--admin-primary)]"
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="field-banner-modal-6">Ordem</label>
              <input id="field-banner-modal-6" type="number" min={0} value={ordem} onChange={(e) => setOrdem(Number(e.target.value))} className={inputClass} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="field-banner-modal-7">Data Inicial (opcional)</label>
              <input id="field-banner-modal-7" type="datetime-local" value={validoDe} onChange={(e) => setValidoDe(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass} htmlFor="field-banner-modal-8">Data Final (opcional)</label>
              <input id="field-banner-modal-8" type="datetime-local" value={validoAte} onChange={(e) => setValidoAte(e.target.value)} className={inputClass} />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-sm text-admin-foreground">
            <input
              type="checkbox"
              checked={ativo}
              onChange={(e) => setAtivo(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--admin-primary)]"
            />
            Banner ativo
          </label>

          {erro && <p className="text-sm text-red-500">{erro}</p>}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          {banner ? (
            <button
              type="button"
              onClick={onExcluir}
              disabled={excluir.isPending}
              className={cn(
                "flex h-10 items-center rounded-lg px-4 text-sm font-semibold text-red-500 transition-colors hover:bg-red-50 disabled:opacity-60 dark:hover:bg-red-950/30"
              )}
            >
              {excluir.isPending ? "Excluindo..." : "Excluir banner"}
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
