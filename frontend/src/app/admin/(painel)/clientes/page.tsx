"use client";

import { useEffect, useState } from "react";
import { AdminSkeleton } from "@/components/admin/admin-skeleton";
import { AniversariantesLista } from "@/components/admin/clientes/aniversariantes-lista";
import { ClienteDetailModal } from "@/components/admin/clientes/cliente-detail-modal";
import { ClientesFiltros } from "@/components/admin/clientes/clientes-filtros";
import { ClientesGrid } from "@/components/admin/clientes/clientes-grid";
import { ClientesHeader, type AbaClientes } from "@/components/admin/clientes/clientes-header";
import { exportarClientesCsv, exportarClientesPdf, exportarClientesXlsx } from "@/components/admin/clientes/clientes-export";
import { RankingLista } from "@/components/admin/clientes/ranking-lista";
import { VisitantesGrid } from "@/components/admin/clientes/visitantes-grid";
import {
  buscarExportacaoClientes,
  buscarPaginaClientesAdmin,
  useClientesAdmin,
  useVisitantes,
} from "@/lib/queries/admin-clientes";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import type { ClienteAdminLista, ClientesFiltrosAdmin } from "@/types/admin-clientes";

export default function AdminClientesPage() {
  const [abaAtiva, setAbaAtiva] = useState<AbaClientes>("todos");
  const [filtros, setFiltros] = useState<ClientesFiltrosAdmin>({ ordering: "-criado_em" });
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [itensExtras, setItensExtras] = useState<ClienteAdminLista[]>([]);
  const [maisPaginasExtras, setMaisPaginasExtras] = useState(false);
  const [carregandoMais, setCarregandoMais] = useState(false);
  const [exportando, setExportando] = useState(false);
  const [clienteSelecionado, setClienteSelecionado] = useState<number | null>(null);
  const [buscaVisitantes, setBuscaVisitantes] = useState("");
  const buscaVisitantesDebounced = useDebouncedValue(buscaVisitantes, 400);

  const { data, isLoading } = useClientesAdmin(filtros);
  const { data: visitantes, isLoading: carregandoVisitantes } = useVisitantes(buscaVisitantesDebounced);

  useEffect(() => {
    setItensExtras([]);
    setPaginaAtual(1);
    setMaisPaginasExtras(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(filtros)]);

  async function carregarMais() {
    setCarregandoMais(true);
    try {
      const proximaPagina = paginaAtual + 1;
      const resultado = await buscarPaginaClientesAdmin({ ...filtros, page: proximaPagina });
      setItensExtras((atual) => [...atual, ...resultado.results]);
      setPaginaAtual(proximaPagina);
      setMaisPaginasExtras(!!resultado.next);
    } finally {
      setCarregandoMais(false);
    }
  }

  async function onExportar(formato: "csv" | "xlsx" | "pdf") {
    setExportando(true);
    try {
      const todos = await buscarExportacaoClientes(filtros);
      if (formato === "csv") exportarClientesCsv(todos);
      else if (formato === "xlsx") await exportarClientesXlsx(todos);
      else await exportarClientesPdf(todos);
    } finally {
      setExportando(false);
    }
  }

  const idsPagina1 = new Set(data?.results.map((c) => c.id) ?? []);
  const clientes = [...(data?.results ?? []), ...itensExtras.filter((c) => !idsPagina1.has(c.id))];
  const temMais = paginaAtual === 1 ? !!data?.next : maisPaginasExtras;

  return (
    <div className="flex flex-col gap-5">
      <ClientesHeader abaAtiva={abaAtiva} onChangeAba={setAbaAtiva} />

      {abaAtiva === "todos" && (
        <>
          <ClientesFiltros filtros={filtros} onChange={setFiltros} onExportar={onExportar} exportando={exportando} />

          <ClientesGrid clientes={clientes} carregando={isLoading} onVerCliente={(c) => setClienteSelecionado(c.id)} />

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

      {abaAtiva === "visitantes" && (
        <>
          <input
            value={buscaVisitantes}
            onChange={(e) => setBuscaVisitantes(e.target.value)}
            placeholder="Buscar por nome ou telefone"
            className="h-10 w-full max-w-sm rounded-lg border border-admin-border bg-admin-surface px-3 text-sm text-admin-foreground outline-none focus:border-admin-primary"
          />
          {carregandoVisitantes && !visitantes ? (
            <AdminSkeleton className="h-40 w-full rounded-2xl" />
          ) : (
            <VisitantesGrid visitantes={visitantes?.results ?? []} carregando={carregandoVisitantes} />
          )}
        </>
      )}

      {abaAtiva === "aniversariantes" && <AniversariantesLista onVerCliente={(c) => setClienteSelecionado(c.id)} />}

      {abaAtiva === "ranking" && <RankingLista onVerCliente={(c) => setClienteSelecionado(c.id)} />}

      <ClienteDetailModal clienteId={clienteSelecionado} onClose={() => setClienteSelecionado(null)} />
    </div>
  );
}
