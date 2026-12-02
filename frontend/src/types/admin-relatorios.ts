export interface RelatorioPedidos {
  total_pedidos: number;
  finalizados: number;
  cancelados: number;
  em_preparo: number;
  por_tipo: { delivery: number; retirada: number; local: number };
  tempo_medio_preparo_minutos: number | null;
  tempo_medio_entrega_minutos: number | null;
  ticket_medio: number;
}

export interface ProdutoRanking {
  produto_id: number;
  nome: string;
  categoria: string;
  imagem: string | null;
  quantidade_vendida: number;
  receita: number;
}

export interface ProdutoSemVendas {
  produto_id: number;
  nome: string;
  categoria: string;
}

export interface RelatorioProdutos {
  mais_vendidos: ProdutoRanking[];
  menos_vendidos: ProdutoRanking[];
  maior_faturamento: ProdutoRanking[];
  sem_vendas: ProdutoSemVendas[];
}

export interface ClienteRanking {
  cliente_id: number;
  nome: string;
  total_gasto: number;
  total_pedidos: number;
}

export interface RelatorioClientes {
  novos: number;
  recorrentes: number;
  inativos: number;
  vip: number;
  maior_gasto: ClienteRanking[];
  ticket_medio_por_cliente: number;
}

export interface BairroRanking {
  bairro: string;
  quantidade: number;
}

export interface RelatorioEntregas {
  quantidade_entregas: number;
  quantidade_retiradas: number;
  quantidade_local: number;
  tempo_medio_entrega_minutos: number | null;
  valor_fretes: number;
  bairros_ranking: BairroRanking[];
}

export interface FuncionarioRelatorio {
  usuario_id: number;
  nome: string;
  pedidos_atendidos: number;
  finalizados: number;
  cancelados: number;
  tempo_medio_atendimento_minutos: number | null;
}

export type RelatorioFuncionarios = FuncionarioRelatorio[];

export type TipoComparativo =
  | "hoje_ontem"
  | "semana_atual_semana_anterior"
  | "mes_atual_mes_anterior"
  | "ano_atual_ano_anterior";

export interface MetricasComparativo {
  total_pedidos: number;
  receita_liquida: number;
  ticket_medio: number;
}

export interface Comparativo {
  atual: MetricasComparativo;
  anterior: MetricasComparativo;
  variacao_percentual: {
    total_pedidos: number | null;
    receita_liquida: number | null;
    ticket_medio: number | null;
  };
}

export interface FormaPagamentoRanking {
  forma_pagamento__tipo: string;
  forma_pagamento__nome_exibicao: string;
  quantidade: number;
  total: number;
  percentual: number;
}

export interface CategoriaRanking {
  categoria_id: number;
  nome: string;
  quantidade_vendida: number;
  receita: number;
  percentual: number;
}

export interface RankingsPayload {
  produtos: ProdutoRanking[];
  categorias: CategoriaRanking[];
  clientes: ClienteRanking[];
  bairros: BairroRanking[];
  formas_pagamento: FormaPagamentoRanking[];
}

export interface InsightsPayload {
  produto_mais_vendido: string | null;
  categoria_que_mais_faturou: string | null;
  forma_pagamento_mais_utilizada: string | null;
  melhor_dia_semana: string | null;
  melhor_horario: string | null;
  bairro_maior_numero_pedidos: string | null;
  crescimento_receita_percentual: number | null;
}
