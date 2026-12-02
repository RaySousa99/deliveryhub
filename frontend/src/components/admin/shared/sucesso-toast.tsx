"use client";

import { CheckCircle2 } from "lucide-react";
import { useCallback, useRef, useState } from "react";

export function useSucessoToast() {
  const [mensagem, setMensagem] = useState<string | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mostrar = useCallback((texto: string) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setMensagem(texto);
    timeoutRef.current = setTimeout(() => setMensagem(null), 3000);
  }, []);

  return { mensagem, mostrar };
}

export function SucessoToast({ mensagem }: { mensagem: string | null }) {
  if (!mensagem) return null;
  return (
    <div className="fixed bottom-24 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full bg-green-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg animate-in fade-in slide-in-from-bottom-2">
      <CheckCircle2 className="h-4 w-4" />
      {mensagem}
    </div>
  );
}
