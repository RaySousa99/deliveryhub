"use client";

import { createContext, useContext, useEffect, useState } from "react";

type AdminTheme = "light" | "dark";

interface AdminThemeContextValue {
  theme: AdminTheme;
  toggleTheme: () => void;
}

const AdminThemeContext = createContext<AdminThemeContextValue | null>(null);

const STORAGE_KEY = "dh-admin-theme";

/** Tema independente do next-themes usado no site do cliente — chave de localStorage
 * própria e classe aplicada só no wrapper #admin-root (não em <html>), para que os dois
 * painéis nunca briguem pelo controle do documento nem compartilhem preferência. */
export function AdminThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<AdminTheme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark") setTheme(stored);
    setMounted(true);
  }, []);

  useEffect(() => {
    // Sem essa guarda, este efeito roda no mount com o "theme" ainda no valor
    // padrão ("light") — antes do efeito acima terminar de ler o localStorage —
    // e sobrescreve a preferência salva de volta para "light" nessa mesma leva.
    if (!mounted) return;
    document.getElementById("admin-root")?.classList.toggle("admin-dark", theme === "dark");
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme, mounted]);

  function toggleTheme() {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }

  return <AdminThemeContext.Provider value={{ theme, toggleTheme }}>{children}</AdminThemeContext.Provider>;
}

export function useAdminTheme() {
  const ctx = useContext(AdminThemeContext);
  if (!ctx) throw new Error("useAdminTheme deve ser usado dentro de AdminThemeProvider");
  return ctx;
}
