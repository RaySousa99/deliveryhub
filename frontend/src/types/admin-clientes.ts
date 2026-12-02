export interface EtiquetaCliente {
  id: number;
  nome: string;
  cor: string;
}

export interface EnderecoAdmin {
  id: number;
  apelido: string;
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
  referencia: string;
  padrao: boolean;
}

export interface ProdutoFavoritoCliente {
  produto_id: number;
  nome: string;
  slug: string;
  imagem: string | null;
  quantidade_total: number;
}

export interface PedidoResumoCliente {
  numero: string;
  criado_em: string;
  total: string;
  forma_pagamento_nome: string;
  status: string;
}

export interface ClienteAdminLista {
  id: number;
  nome: string;
  telefone: string;
  email: string;
  foto_perfil: string | null;
  bloqueado: boolean;
  etiquetas: EtiquetaCliente[];
  total_pedidos: number;
  total_gasto: string;
  ultima_compra: string | null;
  criado_em: string;
}

export interface ClienteAdminDetalhe extends ClienteAdminLista {
  data_nascimento: string | null;
  observacoes_internas: string;
  maior_compra: string | null;
  ticket_medio: number | null;
  enderecos: EnderecoAdmin[];
  produtos_favoritos: ProdutoFavoritoCliente[];
  historico_pedidos: PedidoResumoCliente[];
}

export interface ClienteAdminWritePayload {
  nome: string;
  telefone: string;
  data_nascimento?: string | null;
  observacoes_internas?: string;
  etiquetas?: number[];
}

export interface ClienteVisitante {
  telefone_contato: string;
  nome: string;
  total_pedidos: number;
  total_gasto: string;
  ultima_compra: string;
}

export interface ClientesContadores {
  total_clientes: number;
  novos_hoje: number;
  clientes_frequentes: number;
  pedidos_hoje: number;
  ticket_medio: number;
  aniversariantes_hoje: number;
  aniversariantes_semana: number;
  aniversariantes_mes: number;
  cliente_destaque: { id: number; nome: string; total_gasto: string } | null;
}

export type AniversarianteJanela = "hoje" | "semana" | "mes";

export type ClientesOrdenacao =
  | "nome"
  | "-nome"
  | "criado_em"
  | "-criado_em"
  | "-total_gasto"
  | "total_gasto"
  | "-total_pedidos"
  | "-ultima_compra";

export interface ClientesFiltrosAdmin {
  cidade?: string;
  bloqueado?: boolean;
  cliente_novo?: boolean;
  cliente_frequente?: boolean;
  aniversariante?: AniversarianteJanela;
  etiqueta?: string;
  busca?: string;
  ordering?: ClientesOrdenacao;
  page?: number;
}
