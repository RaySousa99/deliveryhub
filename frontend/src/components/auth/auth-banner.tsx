"use client";

import { Brand } from "@/components/brand";
import { CheckCircle2 } from "lucide-react";
import { useConfiguracaoLoja } from "@/lib/queries/store";

const DESTAQUES = ["Peça em poucos cliques", "Acompanhe seu pedido em tempo real", "Pagamento no PIX, cartão ou dinheiro"];

export function AuthBanner() {
  const { data: config } = useConfiguracaoLoja();

  return (
    <div className="relative hidden overflow-hidden bg-gradient-to-br from-primary to-secondary md:flex md:w-1/2 md:flex-col md:justify-between md:p-10 lg:p-14">
      <div className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-10 h-80 w-80 rounded-full bg-black/10 blur-3xl" />

      <div className="relative">
        <Brand config={config} className="text-white" imageClassName="h-10 w-[200px] object-contain object-left" priority />
      </div>

      <div className="relative mt-10 flex flex-col gap-6">
        <h2 className="text-3xl font-extrabold leading-tight text-white lg:text-4xl">
          Sabor que chega
          <br />
          até você.
        </h2>
        <p className="max-w-sm text-sm text-white/80">
          Cardápio completo, acompanhamento do pedido e pagamento facilitado — tudo em um só lugar.
        </p>

        <ul className="flex flex-col gap-3">
          {DESTAQUES.map((item) => (
            <li key={item} className="flex items-center gap-2 text-sm font-medium text-white">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-white" />
              {item}
            </li>
          ))}
        </ul>
      </div>

      <p className="relative text-xs text-white/60">
        © {new Date().getFullYear()} {config?.nome_empresa ?? "DeliveryHub"}. Todos os direitos reservados.
      </p>
    </div>
  );
}
