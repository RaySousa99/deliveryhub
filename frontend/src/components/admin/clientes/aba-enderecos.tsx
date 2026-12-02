"use client";

import { MapPin, Star } from "lucide-react";
import { useDefinirEnderecoPrincipal } from "@/lib/queries/admin-clientes";
import { cn } from "@/lib/utils";
import type { ClienteAdminDetalhe } from "@/types/admin-clientes";

export function AbaEnderecos({ cliente }: { cliente: ClienteAdminDetalhe }) {
  const definirPrincipal = useDefinirEnderecoPrincipal();

  if (cliente.enderecos.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-10 text-center">
        <MapPin className="h-8 w-8 text-admin-muted-foreground" />
        <p className="text-sm text-admin-muted-foreground">Nenhum endereço cadastrado.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {cliente.enderecos.map((endereco) => (
        <div
          key={endereco.id}
          className={cn(
            "flex items-start justify-between gap-3 rounded-xl border p-3",
            endereco.padrao ? "border-admin-primary bg-admin-primary/5" : "border-admin-border"
          )}
        >
          <div>
            <div className="flex items-center gap-2">
              {endereco.apelido && <span className="text-sm font-semibold text-admin-foreground">{endereco.apelido}</span>}
              {endereco.padrao && (
                <span className="flex items-center gap-1 rounded-full bg-admin-primary/10 px-2 py-0.5 text-[10px] font-bold text-admin-primary">
                  <Star className="h-3 w-3 fill-current" />
                  Principal
                </span>
              )}
            </div>
            <p className="mt-0.5 text-sm text-admin-foreground">
              {endereco.logradouro}, {endereco.numero}
              {endereco.complemento ? ` - ${endereco.complemento}` : ""}
            </p>
            <p className="text-xs text-admin-muted-foreground">
              {endereco.bairro} — {endereco.cidade}/{endereco.estado} {endereco.cep && `· ${endereco.cep}`}
            </p>
            {endereco.referencia && <p className="mt-0.5 text-xs text-admin-muted-foreground">Ref: {endereco.referencia}</p>}
          </div>

          {!endereco.padrao && (
            <button
              type="button"
              disabled={definirPrincipal.isPending}
              onClick={() => definirPrincipal.mutate({ id: cliente.id, enderecoId: endereco.id })}
              className="shrink-0 rounded-lg border border-admin-border px-3 py-1.5 text-xs font-semibold text-admin-foreground transition-colors hover:bg-admin-muted disabled:opacity-60"
            >
              Definir como principal
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
