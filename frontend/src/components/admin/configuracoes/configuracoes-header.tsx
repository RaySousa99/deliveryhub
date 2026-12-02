"use client";

import { cn } from "@/lib/utils";

export type AbaConfiguracao =
  | "empresa"
  | "identidade-visual"
  | "horario"
  | "nichos"
  | "tema"
  | "pagamento"
  | "entrega"
  | "contato"
  | "email"
  | "seo"
  | "conta"
  | "seguranca"
  | "sistema"
  | "backup"
  | "importar-exportar";

const ABAS: { valor: AbaConfiguracao; label: string }[] = [
  { valor: "empresa", label: "Empresa" },
  { valor: "identidade-visual", label: "Identidade Visual" },
  { valor: "horario", label: "Horário de Funcionamento" },
  { valor: "nichos", label: "Nichos" },
  { valor: "tema", label: "Tema" },
  { valor: "pagamento", label: "Formas de Pagamento" },
  { valor: "entrega", label: "Entrega" },
  { valor: "contato", label: "Contato" },
  { valor: "email", label: "E-mail" },
  { valor: "seo", label: "SEO" },
  { valor: "conta", label: "Conta do Administrador" },
  { valor: "seguranca", label: "Segurança" },
  { valor: "sistema", label: "Sistema" },
  { valor: "backup", label: "Backup" },
  { valor: "importar-exportar", label: "Importar/Exportar" },
];

interface ConfiguracoesHeaderProps {
  abasPermitidas?: AbaConfiguracao[];
  abaAtiva: AbaConfiguracao;
  onChangeAba: (aba: AbaConfiguracao) => void;
}

export function ConfiguracoesHeader({ abaAtiva, onChangeAba, abasPermitidas }: ConfiguracoesHeaderProps) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-admin-foreground">Configurações</h1>
        <p className="mt-1 text-sm text-admin-muted-foreground">
          Personalize o DeliveryHub sem alterar código — tudo aqui é salvo no banco e refletido no sistema.
        </p>
      </div>

      <div className="flex flex-wrap gap-1 overflow-x-auto border-b border-admin-border">
        {ABAS.filter((aba)=>!abasPermitidas||abasPermitidas.includes(aba.valor)).map((aba) => (
          <button
            key={aba.valor}
            type="button"
            onClick={() => onChangeAba(aba.valor)}
            className={cn(
              "shrink-0 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
              abaAtiva === aba.valor
                ? "border-admin-primary text-admin-primary"
                : "border-transparent text-admin-muted-foreground hover:text-admin-foreground"
            )}
          >
            {aba.label}
          </button>
        ))}
      </div>
    </div>
  );
}
