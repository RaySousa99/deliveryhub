"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, PackageX, ShoppingBag, TicketPercent, UserPlus, XCircle } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAdminNotificacoes, useMarcarNotificacoesLidas } from "@/lib/queries/admin-notificacoes";
import { cn } from "@/lib/utils";

const ICONE_POR_TIPO: Record<string, LucideIcon> = {
  novo_pedido: ShoppingBag,
  pedido_cancelado: XCircle,
  novo_cliente: UserPlus,
  estoque_baixo: PackageX,
  cupom_vencendo: TicketPercent,
};

const COR_POR_TIPO: Record<string, string> = {
  novo_pedido: "bg-admin-primary/10 text-admin-primary",
  pedido_cancelado: "bg-red-500/10 text-red-500",
  novo_cliente: "bg-green-500/10 text-green-600 dark:text-green-400",
  estoque_baixo: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  cupom_vencendo: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
};

function tempoRelativo(iso: string) {
  const minutos = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (minutos < 1) return "agora";
  if (minutos < 60) return `há ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `há ${horas}h`;
  return `há ${Math.floor(horas / 24)}d`;
}

function tocarBeep() {
  try {
    const AudioContextCtor =
      window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return;
    const ctx = new AudioContextCtor();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
    osc.onended = () => ctx.close();
  } catch {
    // navegador bloqueou áudio sem interação do usuário — segue sem som
  }
}

export function AdminNotificationsBell({ portalContainer }: { portalContainer: HTMLElement | null }) {
  const { data: notificacoes } = useAdminNotificacoes();
  const marcarLidas = useMarcarNotificacoesLidas();
  const idsConhecidos = useRef<Set<string> | null>(null);
  const [tocandoAnimacao, setTocandoAnimacao] = useState(false);

  const naoLidas = notificacoes?.filter((n) => !n.lida).length ?? 0;

  useEffect(() => {
    if (!notificacoes) return;

    if (idsConhecidos.current === null) {
      idsConhecidos.current = new Set(notificacoes.map((n) => n.id));
      return;
    }

    const conhecidos = idsConhecidos.current;
    const chegaramAgora = notificacoes.some((n) => !n.lida && !conhecidos.has(n.id));
    notificacoes.forEach((n) => conhecidos.add(n.id));

    if (chegaramAgora) {
      setTocandoAnimacao(true);
      tocarBeep();
      const timeout = setTimeout(() => setTocandoAnimacao(false), 600);
      return () => clearTimeout(timeout);
    }
  }, [notificacoes]);

  return (
    <DropdownMenu
      onOpenChange={(aberto) => {
        if (aberto && naoLidas > 0) marcarLidas.mutate();
      }}
    >
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="relative flex h-9 w-9 items-center justify-center rounded-lg text-admin-muted-foreground hover:bg-admin-muted"
          aria-label="Notificações"
        >
          <Bell className={cn("h-[18px] w-[18px]", tocandoAnimacao && "animate-bell-ring")} />
          {naoLidas > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white">
              {naoLidas > 9 ? "9+" : naoLidas}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        container={portalContainer}
        align="end"
        className="w-80 bg-admin-surface p-0"
        style={{ borderColor: "var(--admin-border)" }}
      >
        <div className="border-b border-admin-border px-3 py-2.5">
          <span className="text-sm font-semibold text-admin-foreground">Notificações</span>
        </div>
        <div className="max-h-96 overflow-y-auto">
          {!notificacoes || notificacoes.length === 0 ? (
            <div className="px-3 py-6 text-center text-sm text-admin-muted-foreground">Nenhuma notificação por enquanto.</div>
          ) : (
            <ul className="divide-y divide-admin-border">
              {notificacoes.map((n) => {
                const Icone = ICONE_POR_TIPO[n.tipo] ?? Bell;
                return (
                  <li key={n.id} className="flex gap-3 px-3 py-3">
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                        COR_POR_TIPO[n.tipo] ?? "bg-admin-muted text-admin-muted-foreground"
                      )}
                    >
                      <Icone className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-admin-foreground">{n.titulo}</p>
                      {n.corpo && <p className="mt-0.5 truncate text-xs text-admin-muted-foreground">{n.corpo}</p>}
                      <p className="mt-0.5 text-xs text-admin-muted-foreground">{tempoRelativo(n.criado_em)}</p>
                    </div>
                    {!n.lida && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-admin-primary" />}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
