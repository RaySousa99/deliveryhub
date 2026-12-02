"use client";

import { useEffect, useState } from "react";
import { CategoriaModal } from "@/components/admin/produtos/categoria-modal";
import { ConfirmarExclusaoProdutoDialog } from "@/components/admin/produtos/confirmar-exclusao-produto-dialog";
import { ProdutoFormModal } from "@/components/admin/produtos/produto-form-modal";
import { ProdutosFiltros } from "@/components/admin/produtos/produtos-filtros";
import { ProdutosGrid } from "@/components/admin/produtos/produtos-grid";
import { ProdutosHeader } from "@/components/admin/produtos/produtos-header";
import {
  buscarPaginaProdutosAdmin,
  useDuplicarProdutoAdmin,
  useExcluirProdutoAdmin,
  useProdutoAdminDetalhe,
  useProdutosAdmin,
} from "@/lib/queries/admin-produtos";
import type { CategoriaAdmin } from "@/types/admin-produtos";
import type { ProdutoAdminLista, ProdutosFiltrosAdmin } from "@/types/admin-produtos";

export default function AdminProdutosPage() {
  const [categoriaAtiva, setCategoriaAtiva] = useState<string | null>(null);
  const [filtros, setFiltros] = useState<ProdutosFiltrosAdmin>({ ordering: "-criado_em" });
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [itensExtras, setItensExtras] = useState<ProdutoAdminLista[]>([]);
  const [maisPaginasExtras, setMaisPaginasExtras] = useState(false);
  const [carregandoMais, setCarregandoMais] = useState(false);

  const [novoProdutoAberto, setNovoProdutoAberto] = useState(false);
  const [slugEditando, setSlugEditando] = useState<string | null>(null);
  const [produtoParaExcluir, setProdutoParaExcluir] = useState<ProdutoAdminLista | null>(null);
  const [categoriaModalAberta, setCategoriaModalAberta] = useState(false);
  const [categoriaEditando, setCategoriaEditando] = useState<CategoriaAdmin | null>(null);

  const filtrosBase: ProdutosFiltrosAdmin = { ...filtros, categoria: categoriaAtiva ?? undefined };
  const { data, isLoading } = useProdutosAdmin(filtrosBase);
  const { data: produtoDetalhe } = useProdutoAdminDetalhe(slugEditando);
  const duplicar = useDuplicarProdutoAdmin();
  const excluir = useExcluirProdutoAdmin();

  useEffect(() => {
    setItensExtras([]);
    setPaginaAtual(1);
    setMaisPaginasExtras(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoriaAtiva, JSON.stringify(filtros)]);

  async function carregarMais() {
    setCarregandoMais(true);
    try {
      const proximaPagina = paginaAtual + 1;
      const resultado = await buscarPaginaProdutosAdmin({ ...filtrosBase, page: proximaPagina });
      setItensExtras((atual) => [...atual, ...resultado.results]);
      setPaginaAtual(proximaPagina);
      setMaisPaginasExtras(!!resultado.next);
    } finally {
      setCarregandoMais(false);
    }
  }

  const idsPagina1 = new Set(data?.results.map((p) => p.id) ?? []);
  const produtos = [...(data?.results ?? []), ...itensExtras.filter((p) => !idsPagina1.has(p.id))];
  const temMais = paginaAtual === 1 ? !!data?.next : maisPaginasExtras;

  async function onConfirmarExclusao() {
    if (!produtoParaExcluir) return;
    await excluir.mutateAsync(produtoParaExcluir.slug);
    setProdutoParaExcluir(null);
  }

  return (
    <div className="flex flex-col gap-5">
      <ProdutosHeader
        categoriaAtiva={categoriaAtiva}
        onChangeCategoria={setCategoriaAtiva}
        onNovaCategoria={() => {
          setCategoriaEditando(null);
          setCategoriaModalAberta(true);
        }}
        onEditarCategoria={(categoria) => {
          setCategoriaEditando(categoria);
          setCategoriaModalAberta(true);
        }}
        onNovoProduto={() => setNovoProdutoAberto(true)}
      />

      <ProdutosFiltros filtros={filtros} onChange={setFiltros} />

      <ProdutosGrid
        produtos={produtos}
        carregando={isLoading}
        onEditar={(produto) => setSlugEditando(produto.slug)}
        onDuplicar={(produto) => duplicar.mutate(produto.slug)}
        onExcluir={(produto) => setProdutoParaExcluir(produto)}
      />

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

      <ProdutoFormModal
        produto={slugEditando ? (produtoDetalhe ?? null) : null}
        aberto={novoProdutoAberto || (!!slugEditando && !!produtoDetalhe)}
        onClose={() => {
          setNovoProdutoAberto(false);
          setSlugEditando(null);
        }}
      />

      <CategoriaModal
        categoria={categoriaEditando}
        aberto={categoriaModalAberta}
        onClose={() => setCategoriaModalAberta(false)}
      />

      <ConfirmarExclusaoProdutoDialog
        nome={produtoParaExcluir?.nome ?? null}
        excluindo={excluir.isPending}
        onConfirmar={onConfirmarExclusao}
        onClose={() => setProdutoParaExcluir(null)}
      />
    </div>
  );
}
