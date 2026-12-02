"use client";

import { Plus, X } from "lucide-react";
import Image from "next/image";
import { useRef } from "react";
import { mediaUrl } from "@/lib/api-client";
import { useExcluirImagemGaleria, useImagensGaleria, useUploadImagemGaleria } from "@/lib/queries/admin-produtos";

interface GaleriaImagensProps {
  produtoId: number | null;
}

export function GaleriaImagens({ produtoId }: GaleriaImagensProps) {
  const { data: galeria } = useImagensGaleria(produtoId);
  const upload = useUploadImagemGaleria();
  const excluir = useExcluirImagemGaleria();
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!produtoId) {
    return (
      <p className="rounded-lg border border-dashed border-admin-border p-3 text-xs text-admin-muted-foreground">
        Salve o produto primeiro para gerenciar a galeria de fotos.
      </p>
    );
  }

  function onSelecionarArquivo(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    if (arquivo && produtoId) {
      upload.mutate({ produtoId, arquivo, ordem: galeria?.results.length ?? 0 });
    }
    e.target.value = "";
  }

  return (
    <div className="flex flex-wrap gap-2">
      {galeria?.results.map((imagem) => (
        <div key={imagem.id} className="group relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-admin-border">
          <Image src={mediaUrl(imagem.imagem)!} alt="Imagem da galeria" fill className="object-cover" />
          <button
            type="button"
            onClick={() => excluir.mutate({ id: imagem.id, produtoId })}
            className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100"
            aria-label="Remover imagem"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={upload.isPending}
        className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg border border-dashed border-admin-border text-admin-muted-foreground transition-colors hover:bg-admin-muted disabled:opacity-60"
      >
        <Plus className="h-5 w-5" />
      </button>
      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={onSelecionarArquivo} />
    </div>
  );
}
