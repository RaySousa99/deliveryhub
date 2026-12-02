"use client";

import { Lock, Mail, MessageCircle, Phone, ShoppingCart, Ticket, Trash2, Unlock } from "lucide-react";
import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAdminPortalContainer } from "@/components/admin/use-admin-portal-container";
import { mediaUrl } from "@/lib/api-client";
import {
  useBloquearClienteAdmin,
  useClienteAdminDetalhe,
  useDesbloquearClienteAdmin,
  useExcluirClienteAdmin,
} from "@/lib/queries/admin-clientes";
import { abrirWhatsapp } from "@/lib/whatsapp";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { AbaEnderecos } from "./aba-enderecos";
import { AbaFavoritos } from "./aba-favoritos";
import { AbaHistorico } from "./aba-historico";
import { AbaPerfil } from "./aba-perfil";
import { ConfirmarAcaoDialog } from "./confirmar-acao-dialog";
import { GerarCupomModal } from "./gerar-cupom-modal";
import { PedidoManualModal } from "./pedido-manual-modal";

interface ClienteDetailModalProps {
  clienteId: number | null;
  onClose: () => void;
}

export function ClienteDetailModal({ clienteId, onClose }: ClienteDetailModalProps) {
  const portalContainer = useAdminPortalContainer();
  const { data: cliente, isLoading } = useClienteAdminDetalhe(clienteId);
  const bloquear = useBloquearClienteAdmin();
  const desbloquear = useDesbloquearClienteAdmin();
  const excluir = useExcluirClienteAdmin();

  const [confirmarBloqueio, setConfirmarBloqueio] = useState(false);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [pedidoManualAberto, setPedidoManualAberto] = useState(false);
  const [cupomAberto, setCupomAberto] = useState(false);

  async function onConfirmarExclusao() {
    if (!cliente) return;
    await excluir.mutateAsync(cliente.id);
    setConfirmarExclusao(false);
    onClose();
  }

  async function onConfirmarBloqueio() {
    if (!cliente) return;
    if (cliente.bloqueado) {
      await desbloquear.mutateAsync(cliente.id);
    } else {
      await bloquear.mutateAsync(cliente.id);
    }
    setConfirmarBloqueio(false);
  }

  return (
    <>
      <Dialog open={!!clienteId} onOpenChange={(open) => !open && onClose()}>
        <DialogContent container={portalContainer} className="max-w-3xl bg-admin-surface p-0 text-admin-foreground">
          {isLoading || !cliente ? (
            <div className="flex flex-col gap-4 p-6">
              <DialogTitle className="sr-only">Carregando cliente</DialogTitle>
              <AdminSkeleton className="h-16 w-full" />
              <AdminSkeleton className="h-64 w-full" />
            </div>
          ) : (
            <div className="flex max-h-[88vh] flex-col">
              <div className="flex flex-wrap items-center gap-4 border-b border-admin-border px-6 py-4">
                <Avatar className="h-14 w-14">
                  {cliente.foto_perfil && <AvatarImage src={mediaUrl(cliente.foto_perfil)!} alt={cliente.nome} />}
                  <AvatarFallback className="bg-admin-primary text-lg">{cliente.nome.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <DialogTitle className="truncate text-lg font-bold text-admin-foreground">{cliente.nome}</DialogTitle>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {cliente.bloqueado && (
                      <span className="rounded-full bg-red-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-red-500">
                        Bloqueado
                      </span>
                    )}
                    {cliente.etiquetas.map((etiqueta) => (
                      <span
                        key={etiqueta.id}
                        className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                        style={{ backgroundColor: `${etiqueta.cor || "#6366F1"}1A`, color: etiqueta.cor || "#6366F1" }}
                      >
                        {etiqueta.nome}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => abrirWhatsapp(cliente.telefone, `Olá ${cliente.nome}, tudo bem?`)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-600 text-white transition-opacity hover:opacity-90"
                    aria-label="Abrir WhatsApp"
                    title="WhatsApp"
                  >
                    <MessageCircle className="h-4 w-4" />
                  </button>
                  <a
                    href={`tel:${cliente.telefone}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-admin-border text-admin-foreground transition-colors hover:bg-admin-muted"
                    aria-label="Ligar"
                    title="Ligar"
                  >
                    <Phone className="h-4 w-4" />
                  </a>
                  <a
                    href={`mailto:${cliente.email}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-admin-border text-admin-foreground transition-colors hover:bg-admin-muted"
                    aria-label="Enviar e-mail"
                    title="E-mail"
                  >
                    <Mail className="h-4 w-4" />
                  </a>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-5">
                <Tabs defaultValue="perfil">
                  <TabsList>
                    <TabsTrigger value="perfil">Perfil</TabsTrigger>
                    <TabsTrigger value="enderecos">Endereços ({cliente.enderecos.length})</TabsTrigger>
                    <TabsTrigger value="historico">Histórico ({cliente.historico_pedidos.length})</TabsTrigger>
                    <TabsTrigger value="favoritos">Favoritos</TabsTrigger>
                  </TabsList>

                  <div className="pt-4">
                    <TabsContent value="perfil">
                      <AbaPerfil cliente={cliente} />
                    </TabsContent>
                    <TabsContent value="enderecos">
                      <AbaEnderecos cliente={cliente} />
                    </TabsContent>
                    <TabsContent value="historico">
                      <AbaHistorico cliente={cliente} />
                    </TabsContent>
                    <TabsContent value="favoritos">
                      <AbaFavoritos cliente={cliente} />
                    </TabsContent>
                  </div>
                </Tabs>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-admin-border px-6 py-4">
                <button
                  type="button"
                  onClick={() => setPedidoManualAberto(true)}
                  className="flex h-10 items-center gap-2 rounded-lg border border-admin-border px-3.5 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
                >
                  <ShoppingCart className="h-4 w-4" />
                  Pedido Manual
                </button>
                <button
                  type="button"
                  onClick={() => setCupomAberto(true)}
                  className="flex h-10 items-center gap-2 rounded-lg border border-admin-border px-3.5 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
                >
                  <Ticket className="h-4 w-4" />
                  Gerar Cupom
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmarBloqueio(true)}
                  className="flex h-10 items-center gap-2 rounded-lg border border-admin-border px-3.5 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
                >
                  {cliente.bloqueado ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                  {cliente.bloqueado ? "Desbloquear" : "Bloquear"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmarExclusao(true)}
                  className="flex h-10 items-center gap-2 rounded-lg text-red-500 px-3.5 text-sm font-semibold transition-colors hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="h-4 w-4" />
                  Excluir
                </button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <PedidoManualModal cliente={pedidoManualAberto ? (cliente ?? null) : null} onClose={() => setPedidoManualAberto(false)} />
      <GerarCupomModal
        clienteId={cupomAberto ? (cliente?.id ?? null) : null}
        clienteNome={cliente?.nome ?? ""}
        clienteTelefone={cliente?.telefone ?? ""}
        onClose={() => setCupomAberto(false)}
      />

      <ConfirmarAcaoDialog
        aberto={confirmarBloqueio}
        titulo={cliente?.bloqueado ? "Desbloquear cliente?" : "Bloquear cliente?"}
        mensagem={
          cliente?.bloqueado
            ? "O cliente voltará a poder realizar pedidos normalmente."
            : "O cliente não conseguirá finalizar novos pedidos até ser desbloqueado."
        }
        labelConfirmar={cliente?.bloqueado ? "Desbloquear" : "Bloquear"}
        tom={cliente?.bloqueado ? "padrao" : "perigo"}
        confirmando={bloquear.isPending || desbloquear.isPending}
        onConfirmar={onConfirmarBloqueio}
        onClose={() => setConfirmarBloqueio(false)}
      />

      <ConfirmarAcaoDialog
        aberto={confirmarExclusao}
        titulo="Excluir cliente?"
        mensagem="O cliente sairá da lista do CRM. O histórico de pedidos é mantido para fins de registro. Esta ação pode ser revertida apenas por um desenvolvedor."
        labelConfirmar="Excluir"
        tom="perigo"
        confirmando={excluir.isPending}
        onConfirmar={onConfirmarExclusao}
        onClose={() => setConfirmarExclusao(false)}
      />
    </>
  );
}
