"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { buscarCep } from "@/lib/cep";
import { useAtualizarEndereco, useSalvarEndereco } from "@/lib/queries/customers";
import { ApiError } from "@/lib/api-client";
import type { Endereco } from "@/types/api";

const inputClass =
  "h-11 w-full rounded-xl border bg-muted/40 px-4 text-sm outline-none focus:ring-2 focus:ring-primary/30";

const VAZIO: Omit<Endereco, "id"> = {
  apelido: "",
  cep: "",
  logradouro: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  estado: "",
  referencia: "",
  padrao: false,
};

interface AddressDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  endereco?: Endereco | null;
}

export function AddressDialog({ open, onOpenChange, endereco }: AddressDialogProps) {
  const [form, setForm] = useState<Omit<Endereco, "id">>(VAZIO);
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const salvar = useSalvarEndereco();
  const atualizar = useAtualizarEndereco();
  const salvando = salvar.isPending || atualizar.isPending;

  useEffect(() => {
    if (open) {
      setForm(endereco ? { ...endereco } : VAZIO);
      setErro(null);
    }
  }, [open, endereco]);

  function set<K extends keyof typeof form>(campo: K, valor: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
    setErro(null);
  }

  async function onCepChange(cep: string) {
    set("cep", cep);
    const digits = cep.replace(/\D/g, "");
    if (digits.length === 8) {
      setBuscandoCep(true);
      const resultado = await buscarCep(cep);
      setBuscandoCep(false);
      if (resultado) {
        setForm((prev) => ({
          ...prev,
          cep,
          logradouro: resultado.logradouro || prev.logradouro,
          bairro: resultado.bairro || prev.bairro,
          cidade: resultado.cidade || prev.cidade,
          estado: resultado.estado || prev.estado,
        }));
        setErro(null);
      }
    }
  }

  async function onSubmit() {
    setErro(null);
    if (!form.logradouro.trim() || !form.numero.trim() || !form.bairro.trim()) {
      setErro("Preencha rua, número e bairro.");
      return;
    }
    try {
      if (endereco) {
        await atualizar.mutateAsync({ id: endereco.id, ...form });
      } else {
        await salvar.mutateAsync(form);
      }
      onOpenChange(false);
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : "Não foi possível salvar o endereço.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{endereco ? "Editar endereço" : "Novo endereço"}</DialogTitle>

        <div className="flex flex-col gap-3">
          <input
            value={form.apelido}
            onChange={(e) => set("apelido", e.target.value)}
            placeholder="Apelido (Casa, Trabalho...)"
            className={inputClass}
          />

          <div className="relative w-40">
            <input value={form.cep} onChange={(e) => onCepChange(e.target.value)} placeholder="CEP" maxLength={9} className={inputClass} />
            {buscandoCep && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <input
              value={form.logradouro}
              onChange={(e) => set("logradouro", e.target.value)}
              placeholder="Rua"
              className={`${inputClass} col-span-2`}
            />
            <input value={form.numero} onChange={(e) => set("numero", e.target.value)} placeholder="Número" className={inputClass} />
          </div>

          <input
            value={form.complemento}
            onChange={(e) => set("complemento", e.target.value)}
            placeholder="Complemento (opcional)"
            className={inputClass}
          />

          <div className="grid grid-cols-3 gap-3">
            <input value={form.bairro} onChange={(e) => set("bairro", e.target.value)} placeholder="Bairro" className={`${inputClass} col-span-2`} />
            <input
              value={form.estado}
              onChange={(e) => set("estado", e.target.value.toUpperCase())}
              placeholder="UF"
              maxLength={2}
              className={inputClass}
            />
          </div>

          <input value={form.cidade} onChange={(e) => set("cidade", e.target.value)} placeholder="Cidade" className={inputClass} />

          <input
            value={form.referencia}
            onChange={(e) => set("referencia", e.target.value)}
            placeholder="Ponto de referência (opcional)"
            className={inputClass}
          />

          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={form.padrao}
              onChange={(e) => set("padrao", e.target.checked)}
              className="h-4 w-4 accent-[var(--color-primary)]"
            />
            Definir como endereço principal
          </label>

          {erro && <p className="text-xs text-red-500">{erro}</p>}

          <Button size="lg" className="mt-1 rounded-full" onClick={onSubmit} disabled={salvando}>
            {salvando ? "Salvando..." : "Salvar endereço"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
