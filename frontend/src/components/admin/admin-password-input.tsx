"use client";

import { Eye, EyeOff } from "lucide-react";
import { forwardRef, useState, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const AdminPasswordInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => {
    const [visivel, setVisivel] = useState(false);

    return (
      <div className="relative">
        <input
          {...props}
          ref={ref}
          type={visivel ? "text" : "password"}
          className={cn(
            "h-11 w-full rounded-lg border border-admin-border bg-admin-muted/60 px-4 pr-11 text-sm text-admin-foreground outline-none transition-shadow focus:ring-2 focus:ring-admin-primary/30",
            className
          )}
        />
        <button
          type="button"
          onClick={() => setVisivel((v) => !v)}
          className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full p-2 text-admin-muted-foreground transition-colors hover:bg-admin-muted hover:text-admin-foreground"
          aria-label={visivel ? "Ocultar senha" : "Mostrar senha"}
          tabIndex={-1}
        >
          {visivel ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    );
  }
);
AdminPasswordInput.displayName = "AdminPasswordInput";
