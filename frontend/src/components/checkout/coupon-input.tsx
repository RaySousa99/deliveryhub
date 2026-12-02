"use client";

import { Tag, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api-client";
import { useValidarCupom } from "@/lib/queries/promotions";
import type { CupomValidado } from "@/types/api";
import { useCartStore } from "@/store/cart";

interface CouponInputProps {
  subtotal: number;
  tipoAtendimento: string;
  cupomAplicado: CupomValidado | null;
  onAplicar: (cupom: CupomValidado) => void;
  onRemover: () => void;
}

export function CouponInput({ subtotal, tipoAtendimento, cupomAplicado, onAplicar, onRemover }: CouponInputProps) {
  const items = useCartStore((state) => state.items);
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const validar = useValidarCupom();

  async function aplicar() {
    if (!codigo.trim()) return;
    setErro(null);
    try {
      const cupom = await validar.mutateAsync({ codigo, subtotal, tipo_atendimento: tipoAtendimento, itens: items.map((item) => ({produto_id: item.produtoId, quantidade: item.quantidade, adicionais: item.adicionais.map((a) => ({item_adicional_id: a.itemAdicionalId, quantidade: a.quantidade}))})) });
      onAplicar(cupom);
      setCodigo("");
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível validar o cupom.");
    }
  }

  if (cupomAplicado) {
    return (
      <div className="flex items-center justify-between rounded-xl bg-primary/5 px-4 py-2.5 text-sm">
        <span className="flex items-center gap-2 font-medium text-primary">
          <Tag className="h-4 w-4" />
          Cupom {cupomAplicado.codigo} aplicado
        </span>
        <button type="button" onClick={onRemover} aria-label="Remover cupom">
          <X className="h-4 w-4 text-muted-foreground hover:text-foreground" />
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex gap-2">
        <input
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.toUpperCase())}
          placeholder="Cupom de desconto"
          className="h-11 flex-1 rounded-full border bg-muted/40 px-4 text-sm outline-none focus:ring-2 focus:ring-primary/30"
        />
        <Button type="button" variant="outline" className="rounded-full" onClick={aplicar} disabled={validar.isPending}>
          {validar.isPending ? "..." : "Aplicar"}
        </Button>
      </div>
      {erro && <p className="mt-1.5 text-xs text-red-500">{erro}</p>}
    </div>
  );
}
