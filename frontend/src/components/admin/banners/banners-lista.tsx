"use client";

import { Copy, ImagePlus, Images } from "lucide-react";
import { useState } from "react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { DashboardCard, DashboardCardHeader } from "@/components/admin/dashboard/dashboard-card";
import { mediaUrl } from "@/lib/api-client";
import { useBannersAdmin, useDuplicarBannerAdmin } from "@/lib/queries/admin-store";
import { cn } from "@/lib/utils";
import type { BannerAdmin } from "@/types/admin-configuracoes";
import { BannerModal } from "./banner-modal";

function statusBanner(banner: BannerAdmin) {
  if (!banner.ativo) return { label: "Inativo", cor: "bg-white/20 text-white" };
  const agora = new Date();
  if (banner.valido_de && new Date(banner.valido_de) > agora) return { label: "Agendado", cor: "bg-amber-500/80 text-white" };
  if (banner.valido_ate && new Date(banner.valido_ate) < agora) return { label: "Expirado", cor: "bg-red-500/80 text-white" };
  return { label: "Ativo", cor: "bg-green-500/80 text-white" };
}

export function BannersLista() {
  const { data: banners, isLoading } = useBannersAdmin();
  const duplicar = useDuplicarBannerAdmin();
  const [modalAberto, setModalAberto] = useState(false);
  const [bannerSelecionado, setBannerSelecionado] = useState<BannerAdmin | null>(null);

  function abrirNovo() {
    setBannerSelecionado(null);
    setModalAberto(true);
  }

  function abrirEdicao(banner: BannerAdmin) {
    setBannerSelecionado(banner);
    setModalAberto(true);
  }

  return (
    <DashboardCard interativo={false}>
      <DashboardCardHeader
        titulo="Banners"
        acao={
          <button
            type="button"
            onClick={abrirNovo}
            className="flex h-9 items-center gap-2 rounded-lg bg-admin-primary px-3 text-xs font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            Novo Banner
          </button>
        }
      />

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <AdminSkeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      ) : !banners || banners.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <Images className="h-8 w-8 text-admin-muted-foreground" />
          <p className="text-sm text-admin-muted-foreground">Nenhum banner cadastrado ainda.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {banners.map((banner) => {
            const status = statusBanner(banner);
            return (
              <div key={banner.id} className="group relative h-28 overflow-hidden rounded-xl border border-admin-border">
                <button type="button" onClick={() => abrirEdicao(banner)} className="block h-full w-full text-left">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={mediaUrl(banner.imagem)} alt={banner.titulo || "Banner"} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 transition-opacity group-hover:opacity-100" />
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/70 to-transparent p-2.5">
                    <span className="truncate text-sm font-semibold text-white">{banner.titulo || `Banner #${banner.id}`}</span>
                    <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase", status.cor)}>
                      {status.label}
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => duplicar.mutate(banner.id)}
                  disabled={duplicar.isPending}
                  className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-lg bg-black/50 text-white opacity-0 transition-opacity hover:bg-black/70 disabled:opacity-60 group-hover:opacity-100"
                  aria-label="Duplicar banner"
                  title="Duplicar"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <BannerModal banner={bannerSelecionado} aberto={modalAberto} onClose={() => setModalAberto(false)} />
    </DashboardCard>
  );
}
