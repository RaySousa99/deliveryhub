"use client";

import { Moon, Sun } from "lucide-react";
import { useAdminTheme } from "./admin-theme-provider";

export function AdminThemeToggle() {
  const { theme, toggleTheme } = useAdminTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="flex h-9 w-9 items-center justify-center rounded-full text-admin-muted-foreground transition-colors hover:bg-admin-muted hover:text-admin-foreground"
      aria-label={isDark ? "Ativar tema claro" : "Ativar tema escuro"}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
