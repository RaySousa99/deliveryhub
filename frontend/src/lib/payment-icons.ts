import { Banknote, CreditCard, Globe, QrCode, Ticket, Wallet, type LucideIcon } from "lucide-react";

export const ICONE_FORMA_PAGAMENTO: Record<string, LucideIcon> = {
  dinheiro: Banknote,
  pix: QrCode,
  credito: CreditCard,
  debito: Wallet,
  vale_alimentacao: Ticket,
  vale_refeicao: Ticket,
  online: Globe,
};

export function resolveFormaPagamentoIcon(tipo: string): LucideIcon {
  return ICONE_FORMA_PAGAMENTO[tipo] ?? CreditCard;
}
