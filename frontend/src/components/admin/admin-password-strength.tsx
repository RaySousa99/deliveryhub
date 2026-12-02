"use client";

import { Check, X } from "lucide-react";
import { avaliarForcaSenha } from "@/components/auth/password-strength";
import { cn } from "@/lib/utils";

const REGRAS = [
  { label: "Pelo menos 8 caracteres", test: (s: string) => s.length >= 8 },
  { label: "Uma letra maiúscula", test: (s: string) => /[A-Z]/.test(s) },
  { label: "Um número", test: (s: string) => /[0-9]/.test(s) },
  { label: "Um caractere especial", test: (s: string) => /[^A-Za-z0-9]/.test(s) },
];

const CORES = ["bg-red-500", "bg-red-500", "bg-amber-500", "bg-amber-500", "bg-green-500"];
const LABELS = ["Muito fraca", "Fraca", "Razoável", "Boa", "Forte"];

export { avaliarForcaSenha };

export function AdminPasswordStrength({ senha }: { senha: string }) {
  const pontos = avaliarForcaSenha(senha);

  if (!senha) return null;

  return (
    <div className="mt-2 flex flex-col gap-2">
      <div className="flex gap-1.5">
        {REGRAS.map((_, i) => (
          <div key={i} className={cn("h-1.5 flex-1 rounded-full bg-admin-muted transition-colors", i < pontos && CORES[pontos])} />
        ))}
      </div>
      <p className="text-xs font-medium text-admin-muted-foreground">{LABELS[pontos]}</p>

      <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
        {REGRAS.map((regra) => {
          const ok = regra.test(senha);
          return (
            <li
              key={regra.label}
              className={cn("flex items-center gap-1.5 text-xs transition-colors", ok ? "text-green-600 dark:text-green-400" : "text-admin-muted-foreground")}
            >
              {ok ? <Check className="h-3.5 w-3.5 shrink-0" /> : <X className="h-3.5 w-3.5 shrink-0" />}
              {regra.label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
