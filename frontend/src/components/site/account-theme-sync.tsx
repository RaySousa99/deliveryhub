"use client";

import { useTheme } from "next-themes";
import { useEffect, useRef } from "react";
import { useMe } from "@/lib/queries/auth";

/** Aplica o tema salvo na conta do cliente uma vez após o login, sem sobrescrever
 * trocas manuais feitas depois via ThemeToggle na mesma sessão. */
export function AccountThemeSync() {
  const { data: me } = useMe();
  const { setTheme } = useTheme();
  const aplicadoParaUsuario = useRef<number | null>(null);

  useEffect(() => {
    if (!me || !me.tema_preferido) return;
    if (aplicadoParaUsuario.current === me.id) return;
    aplicadoParaUsuario.current = me.id;
    setTheme(me.tema_preferido);
  }, [me, setTheme]);

  return null;
}
