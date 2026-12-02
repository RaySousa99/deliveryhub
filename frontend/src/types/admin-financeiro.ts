import type { Periodo } from "@/types/admin-shared";

export type PeriodoFinanceiro = Periodo;

export interface ResumoFinanceiro {
  receita_bruta: number;
  receita_liquida: number;
  total_pedidos: number;
  ticket_medio: number;
  total_fretes: number;
  total_descontos: number;
  total_cupons: number;
  total_pix: number;
  total_dinheiro: number;
  total_credito: number;
  total_debito: number;
  total_vale_alimentacao: number;
  total_vale_refeicao: number;
  total_despesas: number;
  lucro_estimado: number;
}

export interface PontoReceita {
  bucket: string;
  receita_bruta: number;
  descontos: number;
  frete: number;
  receita_liquida: number;
}

export interface PontoPedidos {
  bucket: string;
  quantidade: number;
}

export interface VendaCategoria {
  categoria_id: number;
  nome: string;
  quantidade_vendida: number;
  receita: number;
  percentual: number;
}

export interface ProdutoMaisVendidoFinanceiro {
  produto_id: number;
  nome: string;
  imagem: string | null;
  quantidade_vendida: number;
  receita: number;
  percentual: number;
}

export interface FormaPagamentoFinanceiro {
  forma_pagamento__tipo: string;
  forma_pagamento__nome_exibicao: string;
  quantidade: number;
  total: number;
  percentual: number;
}

export interface LinhaRelatorioDiario {
  data: string;
  quantidade_pedidos: number;
  receita: number;
  lucro_estimado: number;
}

export interface ResumoDoDia {
  data: string;
  total_pedidos: number;
  faturamento: number;
  fretes: number;
  descontos: number;
  clientes_atendidos: number;
  ticket_medio: number;
  produto_mais_vendido: string | null;
  categoria_mais_vendida: string | null;
  forma_pagamento_mais_utilizada: string | null;
  lucro_estimado: number;
}

export interface FluxoDeCaixa {
  entradas: { pedidos: number; suprimentos: number; total: number };
  saidas: { despesas: number; sangrias: number; total: number };
  saldo: number;
}

export type DespesaCategoria =
  | "fornecedor"
  | "salario"
  | "aluguel"
  | "energia"
  | "agua"
  | "internet"
  | "marketing"
  | "combustivel"
  | "impostos"
  | "outros";

export interface Despesa {
  id: number;
  nome: string;
  categoria: DespesaCategoria;
  descricao: string;
  valor: string;
  data: string;
  forma_pagamento: number;
  forma_pagamento_nome: string;
  anexo: string | null;
  registrado_por_nome: string | null;
  criado_em: string;
}

export interface DespesaWritePayload {
  nome: string;
  categoria: DespesaCategoria;
  descricao?: string;
  valor: string;
  data: string;
  forma_pagamento: number;
  anexo?: File | null;
}

export interface DespesasFiltrosAdmin {
  categoria?: DespesaCategoria;
  forma_pagamento?: string;
  data_inicio?: string;
  data_fim?: string;
  busca?: string;
  page?: number;
}

export type TipoMovimentoCaixa = "sangria" | "suprimento";

export interface MovimentoCaixa {
  id: number;
  tipo: TipoMovimentoCaixa;
  valor: string;
  motivo: string;
  funcionario_nome: string | null;
  criado_em: string;
}

export interface FechamentoCaixa {
  id: number;
  data: string;
  saldo_inicial: string;
  entradas: string;
  saidas: string;
  saldo_final_informado: string;
  saldo_final_calculado: string;
  diferenca: string;
  funcionario_responsavel_nome: string | null;
  criado_em: string;
}

export interface FechamentoPreview {
  entradas: number;
  saidas: number;
}
