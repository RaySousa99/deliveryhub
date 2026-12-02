import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number | string) {
  const numero = typeof value === "string" ? Number(value) : value;
  return numero.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function percentualDesconto(preco: string, precoPromocional: string | null) {
  if (!precoPromocional) return null;
  const original = Number(preco);
  const promo = Number(precoPromocional);
  if (!original || promo >= original) return null;
  return Math.round(((original - promo) / original) * 100);
}
