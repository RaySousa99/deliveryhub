"use client";

import { Brand } from "@/components/brand";
import { BarChart3, LayoutDashboard, ShieldCheck } from "lucide-react";
import { useConfiguracaoLoja } from "@/lib/queries/store";

const DESTAQUES = [
  { icon: LayoutDashboard, texto: "Gerencie pedidos, produtos e clientes em um só lugar" },
  { icon: BarChart3, texto: "Acompanhe o desempenho do seu negócio em tempo real" },
  { icon: ShieldCheck, texto: "Sessão segura, feita para o dia a dia da sua operação" },
];

export function AdminAuthBanner() {
  const { data: config } = useConfiguracaoLoja();

  return (
    <div
      className="relative hidden overflow-hidden bg-admin-sidebar md:flex md:w-1/2 md:flex-col md:justify-between md:p-10 lg:p-14"
      style={{
        backgroundImage:
          "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.06) 1px, transparent 0), linear-gradient(135deg, var(--admin-sidebar) 0%, #14142b 100%)",
        backgroundSize: "24px 24px, 100% 100%",
      }}
    >
      <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-admin-primary/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-admin-primary/10 blur-3xl" />

      <div className="relative">
        <Brand config={config} className="text-white" imageClassName="h-10 w-[200px] rounded-md bg-white object-contain object-left p-1" priority />
      </div>

      <div className="relative mt-10 flex flex-col gap-6">
        <h2 className="text-3xl font-extrabold leading-tight text-white lg:text-4xl">
          Gerencie pedidos, produtos, clientes e acompanhe seu negócio em tempo real.
        </h2>

        <ul className="flex flex-col gap-4">
          {DESTAQUES.map(({ icon: Icon, texto }) => (
            <li key={texto} className="flex items-center gap-3 text-sm font-medium text-white/90">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
                <Icon className="h-4 w-4 text-admin-primary" />
              </span>
              {texto}
            </li>
          ))}
        </ul>
      </div>

      <p className="relative text-xs text-white/40">DeliveryHub Admin — painel de gestão do estabelecimento.</p>
    </div>
  );
}
