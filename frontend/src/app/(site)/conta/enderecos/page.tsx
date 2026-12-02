"use client";

import { Home, MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AddressDialog } from "@/components/conta/address-dialog";
import { useAtualizarEndereco, useEnderecos, useExcluirEndereco } from "@/lib/queries/customers";
import { cn } from "@/lib/utils";
import type { Endereco } from "@/types/api";

export default function ContaEnderecosPage() {
  const { data: enderecos, isLoading } = useEnderecos();
  const atualizar = useAtualizarEndereco();
  const excluir = useExcluirEndereco();

  const [dialogAberto, setDialogAberto] = useState(false);
  const [enderecoEditando, setEnderecoEditando] = useState<Endereco | null>(null);
  const [excluindoId, setExcluindoId] = useState<number | null>(null);

  function abrirNovo() {
    setEnderecoEditando(null);
    setDialogAberto(true);
  }

  function abrirEdicao(endereco: Endereco) {
    setEnderecoEditando(endereco);
    setDialogAberto(true);
  }

  async function excluirEndereco(id: number) {
    setExcluindoId(id);
    try {
      await excluir.mutateAsync(id);
    } finally {
      setExcluindoId(null);
    }
  }

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="font-bold">Meus Endereços</h2>
        <Button size="sm" className="rounded-full" onClick={abrirNovo}>
          <Plus className="mr-1.5 h-4 w-4" />
          Novo endereço
        </Button>
      </div>

      {!enderecos || enderecos.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border bg-surface p-6 text-center shadow-soft sm:p-8">
          <MapPin className="h-10 w-10 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Você ainda não salvou nenhum endereço.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {enderecos.map((endereco) => (
            <div key={endereco.id} className={cn("relative rounded-2xl border bg-surface p-5 shadow-soft", endereco.padrao && "border-primary")}>
              {endereco.padrao && (
                <span className="absolute right-4 top-4 flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                  <Star className="h-3 w-3 fill-primary" />
                  Principal
                </span>
              )}

              <div className="flex items-center gap-2 pr-24">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted">
                  <Home className="h-4 w-4 text-muted-foreground" />
                </div>
                <p className="font-semibold">{endereco.apelido || "Endereço"}</p>
              </div>

              <p className="mt-3 text-sm text-muted-foreground">
                {endereco.logradouro}, {endereco.numero}
                {endereco.complemento && ` — ${endereco.complemento}`}
                <br />
                {endereco.bairro}, {endereco.cidade}/{endereco.estado}
                {endereco.cep && ` · CEP ${endereco.cep}`}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {!endereco.padrao && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    onClick={() => atualizar.mutate({ id: endereco.id, padrao: true })}
                    disabled={atualizar.isPending}
                  >
                    Definir principal
                  </Button>
                )}
                <Button variant="ghost" size="sm" className="rounded-full" onClick={() => abrirEdicao(endereco)}>
                  <Pencil className="mr-1.5 h-3.5 w-3.5" />
                  Editar
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="rounded-full text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                  onClick={() => excluirEndereco(endereco.id)}
                  disabled={excluindoId === endereco.id}
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                  {excluindoId === endereco.id ? "Excluindo..." : "Excluir"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <AddressDialog open={dialogAberto} onOpenChange={setDialogAberto} endereco={enderecoEditando} />
    </div>
  );
}
