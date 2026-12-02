"use client";

import { Loader2, MapPin } from "lucide-react";
import { useRef, useState } from "react";
import { buscarCep } from "@/lib/cep";
import { useEnderecos } from "@/lib/queries/customers";
import { cn } from "@/lib/utils";
import type { Endereco, EnderecoEntrada } from "@/types/api";

interface AddressFormProps {
  value: EnderecoEntrada;
  onChange: (value: EnderecoEntrada) => void;
  logado: boolean;
}

const inputClass =
  "h-11 w-full rounded-xl border bg-muted/40 px-4 text-sm outline-none focus:ring-2 focus:ring-primary/30";

function enderecoParaEntrada(endereco: Endereco): EnderecoEntrada {
  return {
    cep: endereco.cep,
    logradouro: endereco.logradouro,
    numero: endereco.numero,
    complemento: endereco.complemento,
    bairro: endereco.bairro,
    cidade: endereco.cidade,
    estado: endereco.estado,
    referencia: endereco.referencia,
  };
}

export function AddressForm({ value, onChange, logado }: AddressFormProps) {
  const { data: enderecosSalvos } = useEnderecos();
  const [enderecoSelecionadoId, setEnderecoSelecionadoId] = useState<number | "novo" | null>(
    enderecosSalvos && enderecosSalvos.length > 0 ? enderecosSalvos[0].id : "novo"
  );
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [erroCep, setErroCep] = useState<string | null>(null);
  const requisicaoCep = useRef(0);
  const valorAtual = useRef(value);
  valorAtual.current = value;

  function set<K extends keyof EnderecoEntrada>(campo: K, valor: EnderecoEntrada[K]) {
    onChange({ ...value, [campo]: valor });
  }

  async function onCepChange(cep: string) {
    const requisicao = ++requisicaoCep.current;
    const atual = { ...valorAtual.current, cep };
    valorAtual.current = atual;
    onChange(atual);
    setErroCep(null);
    const digits = cep.replace(/\D/g, "");
    if (digits.length === 8) {
      setBuscandoCep(true);
      const resultado = await buscarCep(cep);
      if (requisicao !== requisicaoCep.current) return;
      setBuscandoCep(false);
      if (resultado) {
        onChange({
          ...valorAtual.current,
          cep,
          logradouro: resultado.logradouro || valorAtual.current.logradouro,
          bairro: resultado.bairro || "",
          cidade: resultado.cidade,
          estado: resultado.estado,
        });
      } else setErroCep("Não foi possível confirmar o CEP. Confira o número e tente novamente.");
    } else setBuscandoCep(false);
  }

  return (
    <div className="flex flex-col gap-4">
      {logado && enderecosSalvos && enderecosSalvos.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {enderecosSalvos.map((endereco) => (
            <button
              key={endereco.id}
              type="button"
              onClick={() => {
                requisicaoCep.current++;
                setBuscandoCep(false);
                setErroCep(null);
                setEnderecoSelecionadoId(endereco.id);
                onChange(enderecoParaEntrada(endereco));
              }}
              className={cn(
                "flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors",
                enderecoSelecionadoId === endereco.id ? "border-primary bg-primary/5 text-primary" : "hover:bg-muted"
              )}
            >
              <MapPin className="h-4 w-4" />
              {endereco.apelido || `${endereco.logradouro}, ${endereco.numero}`}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              requisicaoCep.current++;
              setBuscandoCep(false);
              setErroCep(null);
              setEnderecoSelecionadoId("novo");
              onChange({ logradouro: "", numero: "", bairro: "" });
            }}
            className={cn(
              "rounded-full border px-4 py-2 text-sm transition-colors",
              enderecoSelecionadoId === "novo" ? "border-primary bg-primary/5 text-primary" : "hover:bg-muted"
            )}
          >
            + Novo endereço
          </button>
        </div>
      )}

      {enderecoSelecionadoId === "novo" && (
        <>
          <div className="relative w-40">
            <input
              value={value.cep ?? ""}
              onChange={(e) => onCepChange(e.target.value)}
              placeholder="CEP"
              maxLength={9}
              className={inputClass}
            />
            {buscandoCep && (
              <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
            )}
          </div>
          {erroCep && <p role="alert" className="text-xs text-red-500">{erroCep}</p>}

          <div className="grid grid-cols-3 gap-3">
            <input
              value={value.logradouro}
              onChange={(e) => set("logradouro", e.target.value)}
              placeholder="Rua"
              className={cn(inputClass, "col-span-2")}
            />
            <input
              value={value.numero}
              onChange={(e) => set("numero", e.target.value)}
              placeholder="Número"
              aria-label="Número do endereço"
              maxLength={20}
              className={inputClass}
            />
          </div>

          <input
            value={value.complemento ?? ""}
            onChange={(e) => set("complemento", e.target.value)}
            placeholder="Complemento (opcional)"
            className={inputClass}
          />

          <div className="grid grid-cols-3 gap-3">
            <input
              value={value.bairro}
              onChange={(e) => set("bairro", e.target.value)}
              placeholder="Bairro"
              className={cn(inputClass, "col-span-2")}
            />
            <input
              value={value.estado ?? ""}
              onChange={(e) => set("estado", e.target.value.toUpperCase())}
              placeholder="UF"
              maxLength={2}
              className={inputClass}
            />
          </div>

          <input
            value={value.cidade ?? ""}
            onChange={(e) => set("cidade", e.target.value)}
            placeholder="Cidade"
            className={inputClass}
          />

          <input
            value={value.referencia ?? ""}
            onChange={(e) => set("referencia", e.target.value)}
            placeholder="Ponto de referência (opcional)"
            className={inputClass}
          />

          {logado && (
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input
                type="checkbox"
                checked={value.salvar ?? false}
                onChange={(e) => set("salvar", e.target.checked)}
                className="h-4 w-4 accent-[var(--color-primary)]"
              />
              Salvar este endereço para próximos pedidos
            </label>
          )}
        </>
      )}
    </div>
  );
}
