export interface MetricaComparativa {
  valor: number | null;
  valor_ontem: number | null;
  variacao_percentual: number | null;
}

export interface ResumoHoje {
  pedidos: MetricaComparativa;
  faturamento: MetricaComparativa;
  em_preparacao: MetricaComparativa;
  finalizados: MetricaComparativa;
  cancelados: MetricaComparativa;
  clientes_atendidos: MetricaComparativa;
  ticket_medio: MetricaComparativa;
  tempo_medio_preparo_minutos: MetricaComparativa;
}

export interface PedidoResumo {
  numero: string;
  nome_contato: string;
  tipo_atendimento: "delivery" | "retirada" | "local";
  forma_pagamento_nome: string;
  forma_pagamento_tipo: string;
  total: string;
  status: string;
  criado_em: string;
}

export interface ProdutoMaisVendido {
  produto_id: number;
  nome: string;
  imagem: string | null;
  quantidade_vendida: number;
  receita: string;
  percentual: number;
}

export interface CategoriaMaisVendida {
  categoria_id: number;
  nome: string;
  quantidade_vendida: number;
  receita: number;
  percentual: number;
}

export type PeriodoFaturamento = "hoje" | "7d" | "30d" | "12m";

export interface PontoFaturamento {
  bucket: string;
  receita_bruta: number;
  descontos: number;
  frete: number;
  receita_liquida: number;
}

export interface FormaPagamentoResumo {
  forma_pagamento__tipo: string;
  forma_pagamento__nome_exibicao: string;
  quantidade: number;
  total: number;
  percentual: number;
}

export interface MovimentoHora {
  hora: number;
  quantidade: number;
}

export interface ClienteDestaque {
  id: number;
  nome: string;
  total_gasto: string;
}

export interface ClientesResumo {
  novos_hoje: number;
  recorrentes: number;
  total_cadastrados: number;
  cliente_destaque: ClienteDestaque | null;
}

export interface EstatisticasEmpresa {
  total_produtos: number;
  total_categorias: number;
  total_ingredientes: number;
  total_clientes: number;
  total_pedidos: number;
  total_funcionarios: number;
}

export interface InfoSistema {
  versao: string;
  banco_de_dados_conectado: boolean;
  api_online: boolean;
  ultimo_backup: string | null;
  ultima_atualizacao: string | null;
  espaco_em_disco: string | null;
}

export interface NotificacaoFeedItem {
  id: string;
  tipo: string;
  titulo: string;
  corpo: string;
  criado_em: string;
  lida: boolean;
}
