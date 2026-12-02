"use client";

import { Brand } from "@/components/brand";
import { Facebook, Instagram, MapPin, MessageCircle, Phone } from "lucide-react";
import { useConfiguracaoLoja, useHorarios } from "@/lib/queries/store";
import { useFormasPagamento } from "@/lib/queries/payments";
import { resolveFormaPagamentoIcon } from "@/lib/payment-icons";
import { formatarJanelas } from "@/lib/store-hours";

export function Footer() {
  const { data: config } = useConfiguracaoLoja();
  const { data: horarios } = useHorarios();
  const { data: formasPagamento } = useFormasPagamento();

  if (!config) return null;

  return (
    <footer className="mt-16 rounded-t-3xl border-t bg-surface">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Brand config={config} className="mb-2 text-primary" imageClassName="mb-3 h-auto w-[200px] max-w-full object-contain" priority />
          {config.descricao_curta && <p className="mb-4 text-sm text-muted-foreground">{config.descricao_curta}</p>}
          <div className="flex gap-2">
            {config.instagram && (
              <a
                href={`https://instagram.com/${config.instagram}`}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-muted transition-colors hover:bg-primary hover:text-white"
              >
                <Instagram className="h-4 w-4" />
              </a>
            )}
            {config.facebook && (
              <a
                href={`https://facebook.com/${config.facebook}`}
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-muted transition-colors hover:bg-primary hover:text-white"
              >
                <Facebook className="h-4 w-4" />
              </a>
            )}
            {config.whatsapp && (
              <a
                href={`https://wa.me/${config.whatsapp}`}
                target="_blank"
                rel="noreferrer"
                aria-label="WhatsApp"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-muted transition-colors hover:bg-primary hover:text-white"
              >
                <MessageCircle className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2.5 text-sm">
          <h4 className="mb-1 font-semibold">Contato</h4>
          {config.endereco_completo && (
            <p className="flex items-start gap-2 text-muted-foreground">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{config.endereco_completo}</span>
            </p>
          )}
          {config.telefone_contato && (
            <p className="flex items-center gap-2 text-muted-foreground">
              <Phone className="h-4 w-4 shrink-0" />
              {config.telefone_contato}
            </p>
          )}
          {config.whatsapp && (
            <p className="flex items-center gap-2 text-muted-foreground">
              <MessageCircle className="h-4 w-4 shrink-0" />
              {config.whatsapp}
            </p>
          )}
        </div>

        {horarios && horarios.length > 0 && (
          <div className="flex flex-col gap-1.5 text-sm">
            <h4 className="mb-1 font-semibold">Horário de funcionamento</h4>
            {horarios.map((horario) => (
              <p key={horario.dia_semana} className="flex justify-between gap-4 text-muted-foreground">
                <span>{horario.dia_semana_display}</span>
                <span>{formatarJanelas(horario)}</span>
              </p>
            ))}
          </div>
        )}

        {formasPagamento && formasPagamento.length > 0 && (
          <div className="flex flex-col gap-2 text-sm">
            <h4 className="mb-1 font-semibold">Formas de pagamento</h4>
            <div className="flex flex-wrap gap-2">
              {formasPagamento.map((forma) => {
                const Icone = resolveFormaPagamentoIcon(forma.tipo);
                return (
                  <span
                    key={forma.id}
                    className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-medium"
                  >
                    <Icone className="h-3.5 w-3.5" />
                    {forma.nome_exibicao}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="border-t py-5 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} {config.nome_empresa}. Todos os direitos reservados.
      </div>
    </footer>
  );
}
