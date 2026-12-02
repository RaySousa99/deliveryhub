export interface PedidoListaAdmin {
  numero: string;
  nome_contato: string;
  telefone_contato: string;
  tipo_atendimento: "delivery" | "retirada" | "local";
  forma_pagamento_nome: string;
  forma_pagamento_tipo: string;
  total: string;
  status: string;
  quantidade_itens: number;
  criado_em: string;
}

export interface PedidosContadores {
  entrega: number;
  retirada: number;
  local: number;
}

export type PedidosOrdenacao = "-criado_em" | "criado_em" | "-total" | "total";

export interface PedidosFiltrosAdmin {
  tipo_atendimento?: "delivery" | "retirada" | "local";
  busca?: string;
  status?: string;
  forma_pagamento?: string;
  data_inicio?: string;
  data_fim?: string;
  ordering?: PedidosOrdenacao;
  page?: number;
}
