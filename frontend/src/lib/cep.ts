import { apiClient } from "@/lib/api-client";

export interface CepResultado {
  logradouro: string;
  bairro: string;
  cidade: string;
  estado: string;
}

export async function buscarCep(cep: string): Promise<CepResultado | null> {
  const digits = cep.replace(/\D/g, "");
  if (digits.length !== 8) return null;

  try {
    return await apiClient.get<CepResultado>(`/entrega/cep/${digits}/`);
  } catch {
    return null;
  }
}
