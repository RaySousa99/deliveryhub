"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAdminPortalContainer } from "@/components/admin/use-admin-portal-container";
import { ApiError, mediaUrl } from "@/lib/api-client";
import { useAtualizarProdutoAdmin, useCriarProdutoAdmin, useUploadImagemPrincipal } from "@/lib/queries/admin-produtos";
import type { ProdutoAdminDetalhe, ProdutoAdminWritePayload } from "@/types/admin-produtos";
import { AbaAdicionais } from "./aba-adicionais";
import { AbaConfiguracoes } from "./aba-configuracoes";
import { AbaEntrega } from "./aba-entrega";
import { AbaEstoque } from "./aba-estoque";
import { AbaInformacoesBasicas } from "./aba-informacoes-basicas";
import { AbaPreco } from "./aba-preco";
import { PRODUTO_FORM_DEFAULTS, produtoFormSchema, type ProdutoFormValues } from "./produto-form-schema";

const ABAS = [
  { valor: "basico", label: "Informações Básicas" },
  { valor: "preco", label: "Preço" },
  { valor: "estoque", label: "Estoque" },
  { valor: "entrega", label: "Entrega" },
  { valor: "adicionais", label: "Adicionais" },
  { valor: "config", label: "Configurações" },
] as const;

type AbaValor = (typeof ABAS)[number]["valor"];

function produtoParaFormValues(produto: ProdutoAdminDetalhe): ProdutoFormValues {
  return {
    nome: produto.nome,
    descricao_curta: produto.descricao_curta,
    descricao: produto.descricao,
    categoria: produto.categoria,
    nicho: produto.nicho,
    codigo: produto.codigo,
    sku: produto.sku ?? "",
    preco: Number(produto.preco),
    desconto_percentual: produto.desconto_percentual,
    controla_estoque: produto.controla_estoque,
    estoque: produto.estoque,
    estoque_minimo: produto.estoque_minimo,
    tempo_preparo_minutos: produto.tempo_preparo_minutos,
    disponivel_entrega: produto.disponivel_entrega,
    disponivel_retirada: produto.disponivel_retirada,
    disponivel_local: produto.disponivel_local,
    disponivel: produto.disponivel,
    destaque: produto.destaque,
    novo: produto.novo,
    mais_vendido: produto.mais_vendido,
    oculto: produto.oculto,
    permite_observacao: produto.permite_observacao,
    sazonal: produto.sazonal,
    grupos_adicionais: produto.grupos_adicionais,
  };
}

function formValuesParaPayload(data: ProdutoFormValues): ProdutoAdminWritePayload {
  return {
    ...data,
    preco: String(data.preco),
    sku: data.sku || null,
  };
}

interface ProdutoFormModalProps {
  produto: ProdutoAdminDetalhe | null;
  aberto: boolean;
  onClose: () => void;
}

export function ProdutoFormModal({ produto, aberto, onClose }: ProdutoFormModalProps) {
  const portalContainer = useAdminPortalContainer();
  const criar = useCriarProdutoAdmin();
  const atualizar = useAtualizarProdutoAdmin();
  const uploadImagem = useUploadImagemPrincipal();

  const [abaAtiva, setAbaAtiva] = useState<AbaValor>("basico");
  const [produtoIdAtual, setProdutoIdAtual] = useState<number | null>(null);
  const [slugAtual, setSlugAtual] = useState<string | null>(null);
  const [imagemArquivo, setImagemArquivo] = useState<File | null>(null);
  const [imagemPreviewUrl, setImagemPreviewUrl] = useState<string | null>(null);

  const form = useForm<ProdutoFormValues>({
    resolver: zodResolver(produtoFormSchema),
    defaultValues: PRODUTO_FORM_DEFAULTS,
  });
  const {
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = form;

  useEffect(() => {
    if (!aberto) return;
    setAbaAtiva("basico");
    setImagemArquivo(null);
    if (produto) {
      reset(produtoParaFormValues(produto));
      setProdutoIdAtual(produto.id);
      setSlugAtual(produto.slug);
      setImagemPreviewUrl(produto.imagem_principal ? mediaUrl(produto.imagem_principal)! : null);
    } else {
      reset(PRODUTO_FORM_DEFAULTS);
      setProdutoIdAtual(null);
      setSlugAtual(null);
      setImagemPreviewUrl(null);
    }
  }, [aberto, produto, reset]);

  function onSelecionarImagemPrincipal(arquivo: File) {
    setImagemArquivo(arquivo);
    setImagemPreviewUrl(URL.createObjectURL(arquivo));
  }

  const salvando = criar.isPending || atualizar.isPending || uploadImagem.isPending;

  async function onSubmit(data: ProdutoFormValues) {
    try {
      const payload = formValuesParaPayload(data);
      let slugFinal = slugAtual;

      if (slugAtual) {
        const atualizado = await atualizar.mutateAsync({ slug: slugAtual, payload });
        slugFinal = atualizado.slug;
      } else {
        const criado = await criar.mutateAsync(payload);
        slugFinal = criado.slug;
        setProdutoIdAtual(criado.id);
        setSlugAtual(criado.slug);
      }

      if (imagemArquivo && slugFinal) {
        await uploadImagem.mutateAsync({ slug: slugFinal, arquivo: imagemArquivo });
        setImagemArquivo(null);
      }

      onClose();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? String(error.message) : "Erro ao salvar produto." });
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={(open) => !open && onClose()}>
      <DialogContent container={portalContainer} className="max-w-3xl bg-admin-surface p-0 text-admin-foreground">
        <div className="flex max-h-[90vh] flex-col">
          <div className="border-b border-admin-border px-6 py-4">
            <DialogTitle className="text-admin-foreground">{produto ? "Editar Produto" : "Novo Produto"}</DialogTitle>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-1 flex-col overflow-hidden">
            <Tabs
              value={abaAtiva}
              onValueChange={(v) => setAbaAtiva(v as AbaValor)}
              className="flex flex-1 flex-col overflow-hidden"
            >
              <TabsList className="px-6">
                {ABAS.map((aba) => (
                  <TabsTrigger key={aba.valor} value={aba.valor}>
                    {aba.label}
                  </TabsTrigger>
                ))}
              </TabsList>

              <div className="flex-1 overflow-y-auto px-6 py-5">
                <TabsContent value="basico">
                  <AbaInformacoesBasicas
                    form={form}
                    imagemPreviewUrl={imagemPreviewUrl}
                    onSelecionarImagemPrincipal={onSelecionarImagemPrincipal}
                    produtoId={produtoIdAtual}
                  />
                </TabsContent>
                <TabsContent value="preco">
                  <AbaPreco form={form} />
                </TabsContent>
                <TabsContent value="estoque">
                  <AbaEstoque form={form} />
                </TabsContent>
                <TabsContent value="entrega">
                  <AbaEntrega form={form} />
                </TabsContent>
                <TabsContent value="adicionais">
                  <AbaAdicionais form={form} />
                </TabsContent>
                <TabsContent value="config">
                  <AbaConfiguracoes form={form} />
                </TabsContent>
              </div>
            </Tabs>

            <div className="flex items-center justify-between gap-2 border-t border-admin-border px-6 py-4">
              {errors.root ? <p className="text-sm text-red-500">{errors.root.message}</p> : <span />}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex h-10 items-center rounded-lg border border-admin-border px-4 text-sm font-semibold text-admin-foreground transition-colors hover:bg-admin-muted"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="flex h-10 items-center rounded-lg bg-admin-primary px-5 text-sm font-semibold text-admin-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  {salvando ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
