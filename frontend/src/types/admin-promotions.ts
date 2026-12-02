export type TipoDescontoCupom = "percentual" | "valor_fixo" | "frete_gratis";
export type AplicacaoCupom = "todos" | "categorias" | "produtos";
export type PublicoAlvoCupom = "todos" | "novos_clientes" | "clientes_cadastrados";
export type TipoAtendimentoCupom = "delivery" | "retirada" | "local";

export interface Cupom {
  id: number;
  nome: string;
  codigo: string;
  descricao: string;
  tipo_desconto: TipoDescontoCupom;
  valor: string;
  valor_minimo_pedido: string;
  limite_uso_total: number | null;
  limite_uso_por_cliente: number;
  usos_realizados: number;
  valido_de: string;
  valido_ate: string;
  ativo: boolean;
  aplicacao: AplicacaoCupom;
  categorias: number[];
  produtos: number[];
  publico_alvo: PublicoAlvoCupom;
  restringir_tipo_atendimento: TipoAtendimentoCupom | null;
  criado_em: string;
}

export type CupomWritePayload = Partial<Omit<Cupom, "id" | "usos_realizados" | "criado_em">>;

export interface CuponsFiltrosAdmin {
  ativo?: boolean;
  search?: string;
  page?: number;
}
