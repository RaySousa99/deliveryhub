export interface ItemAdicionalAdmin {
  id?: number;
  nome: string;
  preco_adicional: string;
  disponivel: boolean;
  ordem: number;
}

export interface GrupoAdicionalAdmin {
  id?: number;
  nome: string;
  obrigatorio: boolean;
  tipo_selecao: "unica" | "multipla";
  quantidade_minima: number;
  quantidade_maxima: number;
  ativo: boolean;
  ordem: number;
  itens: ItemAdicionalAdmin[];
}

export interface ImagemProdutoAdmin {
  id: number;
  imagem: string;
  ordem: number;
}

export interface ProdutoAdminLista {
  id: number;
  nome: string;
  slug: string;
  descricao_curta: string;
  imagem_principal: string | null;
  categoria: number;
  categoria_nome: string;
  categoria_slug: string;
  preco: string;
  preco_promocional: string | null;
  preco_atual: string;
  tempo_preparo_minutos: number;
  controla_estoque: boolean;
  estoque: number;
  disponivel: boolean;
  destaque: boolean;
  esgotado: boolean;
  oculto: boolean;
  total_vendido: number;
  ordem: number;
  criado_em: string;
}

export interface ProdutoAdminDetalhe {
  id: number;
  nome: string;
  slug: string;
  descricao_curta: string;
  descricao: string;
  categoria: number;
  categoria_nome: string;
  nicho: number | null;
  codigo: string;
  sku: string | null;
  imagem_principal: string | null;
  preco: string;
  preco_promocional: string | null;
  preco_atual: string;
  desconto_percentual: number | null;
  controla_estoque: boolean;
  estoque: number;
  estoque_minimo: number;
  esgotado: boolean;
  tempo_preparo_minutos: number;
  alergenicos: string;
  peso_gramas: number | null;
  disponivel_entrega: boolean;
  disponivel_retirada: boolean;
  disponivel_local: boolean;
  disponivel: boolean;
  destaque: boolean;
  novo: boolean;
  mais_vendido: boolean;
  oculto: boolean;
  permite_observacao: boolean;
  sazonal: boolean;
  ordem: number;
  galeria: ImagemProdutoAdmin[];
  grupos_adicionais: GrupoAdicionalAdmin[];
  criado_em: string;
}

export interface ProdutoAdminWritePayload {
  nome: string;
  descricao_curta?: string;
  descricao?: string;
  categoria: number;
  nicho?: number | null;
  codigo?: string;
  sku?: string | null;
  preco: string;
  desconto_percentual?: number | null;
  controla_estoque?: boolean;
  estoque?: number;
  estoque_minimo?: number;
  tempo_preparo_minutos?: number;
  alergenicos?: string;
  peso_gramas?: number | null;
  disponivel_entrega?: boolean;
  disponivel_retirada?: boolean;
  disponivel_local?: boolean;
  disponivel?: boolean;
  destaque?: boolean;
  novo?: boolean;
  mais_vendido?: boolean;
  oculto?: boolean;
  permite_observacao?: boolean;
  sazonal?: boolean;
  ordem?: number;
  grupos_adicionais?: GrupoAdicionalAdmin[];
}

export type ProdutosStatus = "ativo" | "inativo" | "destaque" | "esgotado";

export type ProdutosOrdenacao =
  | "nome"
  | "-nome"
  | "preco"
  | "-preco"
  | "categoria__nome"
  | "-categoria__nome"
  | "total_vendido"
  | "-total_vendido"
  | "criado_em"
  | "-criado_em"
  | "destaque"
  | "-destaque";

export interface ProdutosFiltrosAdmin {
  categoria?: string;
  disponivel?: boolean;
  destaque?: boolean;
  promocao?: boolean;
  status?: ProdutosStatus;
  busca?: string;
  ordering?: ProdutosOrdenacao;
  page?: number;
}

export interface CategoriaAdmin {
  id: number;
  nome: string;
  slug: string;
  nicho: number | null;
  descricao: string;
  icone: string;
  cor: string;
  imagem: string | null;
  ativo: boolean;
  ordem: number;
  produtos_count: number;
}

export interface CategoriaAdminWritePayload {
  nome: string;
  nicho?: number | null;
  descricao?: string;
  icone?: string;
  cor?: string;
  ativo?: boolean;
  ordem?: number;
}
