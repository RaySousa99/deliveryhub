import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItemAdicional {
  itemAdicionalId: number;
  nome: string;
  precoAdicional: number;
  quantidade: number;
}

export interface CartItem {
  chave: string;
  produtoId: number;
  nome: string;
  imagemUrl?: string;
  precoUnitario: number;
  quantidade: number;
  adicionais: CartItemAdicional[];
  ingredientesRemovidosIds: number[];
  observacao: string;
}

interface CartState {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "chave">) => void;
  /** Linha "simples" (sem adicionais/observação) do produto — soma quantidade se já existir uma. */
  addQuickItem: (item: { produtoId: number; nome: string; imagemUrl?: string; precoUnitario: number }) => void;
  decrementQuickItem: (produtoId: number) => void;
  removeItem: (chave: string) => void;
  updateQuantidade: (chave: string, quantidade: number) => void;
  clear: () => void;
}

function precoItem(item: Pick<CartItem, "precoUnitario" | "adicionais">) {
  const adicionais = item.adicionais.reduce((total, a) => total + a.precoAdicional * a.quantidade, 0);
  return item.precoUnitario + adicionais;
}

function ehLinhaSimples(item: CartItem) {
  return item.adicionais.length === 0 && item.ingredientesRemovidosIds.length === 0 && item.observacao === "";
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      addItem: (item) =>
        set((state) => ({
          items: [...state.items, { ...item, chave: crypto.randomUUID() }],
        })),
      addQuickItem: (item) =>
        set((state) => {
          const existente = state.items.find((i) => i.produtoId === item.produtoId && ehLinhaSimples(i));
          if (existente) {
            return {
              items: state.items.map((i) =>
                i.chave === existente.chave ? { ...i, quantidade: i.quantidade + 1 } : i
              ),
            };
          }
          return {
            items: [
              ...state.items,
              {
                ...item,
                chave: crypto.randomUUID(),
                quantidade: 1,
                adicionais: [],
                ingredientesRemovidosIds: [],
                observacao: "",
              },
            ],
          };
        }),
      decrementQuickItem: (produtoId) =>
        set((state) => {
          const existente = state.items.find((i) => i.produtoId === produtoId && ehLinhaSimples(i));
          if (!existente) return state;
          if (existente.quantidade <= 1) {
            return { items: state.items.filter((i) => i.chave !== existente.chave) };
          }
          return {
            items: state.items.map((i) =>
              i.chave === existente.chave ? { ...i, quantidade: i.quantidade - 1 } : i
            ),
          };
        }),
      removeItem: (chave) => set((state) => ({ items: state.items.filter((i) => i.chave !== chave) })),
      updateQuantidade: (chave, quantidade) =>
        set((state) => ({
          items:
            quantidade <= 0
              ? state.items.filter((i) => i.chave !== chave)
              : state.items.map((i) => (i.chave === chave ? { ...i, quantidade } : i)),
        })),
      clear: () => set({ items: [] }),
    }),
    { name: "deliveryhub-cart" }
  )
);

export function useCartSubtotal() {
  return useCartStore((state) => state.items.reduce((total, item) => total + precoItem(item) * item.quantidade, 0));
}

export function useCartCount() {
  return useCartStore((state) => state.items.reduce((total, item) => total + item.quantidade, 0));
}

export function useQuantidadeSimples(produtoId: number) {
  return useCartStore((state) => {
    const item = state.items.find((i) => i.produtoId === produtoId && ehLinhaSimples(i));
    return item?.quantidade ?? 0;
  });
}

export { precoItem };
