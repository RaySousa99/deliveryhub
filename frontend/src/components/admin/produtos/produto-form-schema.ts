import { z } from "zod";

const itemAdicionalSchema = z.object({
  id: z.number().optional(),
  nome: z.string().min(1, "Informe o nome do item"),
  preco_adicional: z.string().min(1, "Informe o preço"),
  disponivel: z.boolean(),
  ordem: z.number(),
});

const grupoAdicionalSchema = z.object({
  id: z.number().optional(),
  nome: z.string().min(1, "Informe o nome do grupo"),
  obrigatorio: z.boolean(),
  tipo_selecao: z.enum(["unica", "multipla"]),
  quantidade_minima: z.coerce.number().int().min(0),
  quantidade_maxima: z.coerce.number().int().min(1),
  ativo: z.boolean(),
  ordem: z.number(),
  itens: z.array(itemAdicionalSchema),
});

export const produtoFormSchema = z.object({
  nome: z.string().min(1, "Informe o nome do produto"),
  descricao_curta: z.string().optional(),
  descricao: z.string().optional(),
  categoria: z.coerce.number().min(1, "Selecione uma categoria"),
  nicho: z.coerce.number().nullable().optional(),
  codigo: z.string().optional(),
  sku: z.string().optional(),
  preco: z.coerce.number().positive("Informe um preço válido"),
  desconto_percentual: z.coerce.number().min(0).max(100).nullable().optional(),
  controla_estoque: z.boolean(),
  estoque: z.coerce.number().int().min(0),
  estoque_minimo: z.coerce.number().int().min(0),
  tempo_preparo_minutos: z.coerce.number().int().min(0),
  disponivel_entrega: z.boolean(),
  disponivel_retirada: z.boolean(),
  disponivel_local: z.boolean(),
  disponivel: z.boolean(),
  destaque: z.boolean(),
  novo: z.boolean(),
  mais_vendido: z.boolean(),
  oculto: z.boolean(),
  permite_observacao: z.boolean(),
  sazonal: z.boolean(),
  grupos_adicionais: z.array(grupoAdicionalSchema),
});

export type ProdutoFormValues = z.infer<typeof produtoFormSchema>;

export const PRODUTO_FORM_DEFAULTS: ProdutoFormValues = {
  nome: "",
  descricao_curta: "",
  descricao: "",
  categoria: 0,
  nicho: null,
  codigo: "",
  sku: "",
  preco: 0,
  desconto_percentual: null,
  controla_estoque: false,
  estoque: 0,
  estoque_minimo: 0,
  tempo_preparo_minutos: 0,
  disponivel_entrega: true,
  disponivel_retirada: true,
  disponivel_local: true,
  disponivel: true,
  destaque: false,
  novo: false,
  mais_vendido: false,
  oculto: false,
  permite_observacao: true,
  sazonal: false,
  grupos_adicionais: [],
};
