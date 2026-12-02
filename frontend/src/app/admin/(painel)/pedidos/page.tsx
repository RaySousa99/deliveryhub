"use client";

import { ClipboardList } from "lucide-react";
import { useEffect, useState } from "react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { PedidoCard } from "@/components/admin/pedidos/pedido-card";
import { PedidoDetailModal } from "@/components/admin/pedidos/pedido-detail-modal";
import { PedidosFiltros } from "@/components/admin/pedidos/pedidos-filtros";
import { PedidosHeader, type AbaPedidos } from "@/components/admin/pedidos/pedidos-header";
import { buscarPaginaPedidosAdmin, usePedidosAdmin } from "@/lib/queries/admin-pedidos";
import type { PedidoListaAdmin, PedidosFiltrosAdmin } from "@/types/admin-pedidos";

const TIPO_POR_ABA: Record<AbaPedidos, PedidosFiltrosAdmin["tipo_atendimento"]> = {
  todos: undefined,
  delivery: "delivery",
  retirada: "retirada",
  local: "local",
};

export default function AdminPedidosPage() {
  const [abaAtiva, setAbaAtiva] = useState<AbaPedidos>("todos");
  const [filtros, setFiltros] = useState<PedidosFiltrosAdmin>({ ordering: "-criado_em" });
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [itensExtras, setItensExtras] = useState<PedidoListaAdmin[]>([]);
  const [maisPaginasExtras, setMaisPaginasExtras] = useState(false);
  const [carregandoMais, setCarregandoMais] = useState(false);
  const [selecionado, setSelecionado] = useState<string | null>(null);

  const filtrosBase: PedidosFiltrosAdmin = { ...filtros, tipo_atendimento: TIPO_POR_ABA[abaAtiva] };
  const { data, isLoading } = usePedidosAdmin(filtrosBase);

  useEffect(() => {
    setItensExtras([]);
    setPaginaAtual(1);
    setMaisPaginasExtras(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abaAtiva, JSON.stringify(filtros)]);

  async function carregarMais() {
    setCarregandoMais(true);
    try {
      const proximaPagina = paginaAtual + 1;
      const resultado = await buscarPaginaPedidosAdmin({ ...filtrosBase, page: proximaPagina });
      setItensExtras((atual) => [...atual, ...resultado.results]);
      setPaginaAtual(proximaPagina);
      setMaisPaginasExtras(!!resultado.next);
    } finally {
      setCarregandoMais(false);
    }
  }

  const numerosPagina1 = new Set(data?.results.map((p) => p.numero) ?? []);
  const pedidos = [...(data?.results ?? []), ...itensExtras.filter((p) => !numerosPagina1.has(p.numero))];
  const temMais = paginaAtual === 1 ? !!data?.next : maisPaginasExtras;

  return (
    <div className="flex flex-col gap-5">
      <PedidosHeader abaAtiva={abaAtiva} onChangeAba={setAbaAtiva} />
      <PedidosFiltros filtros={filtros} onChange={setFiltros} />

      {isLoading && pedidos.length === 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <AdminSkeleton key={i} className="h-48 w-full rounded-2xl" />
          ))}
        </div>
      ) : pedidos.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-admin-border py-16 text-center">
          <ClipboardList className="h-10 w-10 text-admin-muted-foreground" />
          <p className="text-sm text-admin-muted-foreground">Nenhum pedido encontrado.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {pedidos.map((pedido) => (
              <PedidoCard key={pedido.numero} pedido={pedido} onVerPedido={setSelecionado} />
            ))}
          </div>

          {temMais && (
            <button
              type="button"
              disabled={carregandoMais}
              onClick={carregarMais}
              className="mx-auto flex h-11 items-center justify-center rounded-lg border border-admin-border px-6 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted disabled:opacity-60"
            >
              {carregandoMais ? "Carregando..." : "Carregar mais"}
            </button>
          )}
        </>
      )}

      <PedidoDetailModal numero={selecionado} onClose={() => setSelecionado(null)} />
    </div>
  );
}
