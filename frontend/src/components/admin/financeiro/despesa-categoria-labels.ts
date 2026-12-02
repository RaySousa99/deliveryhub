import type { DespesaCategoria } from "@/types/admin-financeiro";

export const DESPESA_CATEGORIA_LABEL: Record<DespesaCategoria, string> = {
  fornecedor: "Fornecedor",
  salario: "Salário",
  aluguel: "Aluguel",
  energia: "Energia",
  agua: "Água",
  internet: "Internet",
  marketing: "Marketing",
  combustivel: "Combustível",
  impostos: "Impostos",
  outros: "Outros",
};

export const DESPESA_CATEGORIAS: DespesaCategoria[] = Object.keys(DESPESA_CATEGORIA_LABEL) as DespesaCategoria[];
