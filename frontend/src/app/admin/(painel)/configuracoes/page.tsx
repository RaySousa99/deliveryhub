"use client";

import { useState } from "react";
import {useAdminMe} from "@/lib/queries/admin-auth";
import { AbaBackup } from "@/components/admin/configuracoes/aba-backup";
import { AbaConta } from "@/components/admin/configuracoes/aba-conta";
import { AbaContato } from "@/components/admin/configuracoes/aba-contato";
import { AbaEmail } from '@/components/admin/configuracoes/aba-email';
import { AbaEmpresa } from "@/components/admin/configuracoes/aba-empresa";
import { AbaEntrega } from "@/components/admin/configuracoes/aba-entrega";
import { AbaHorario } from "@/components/admin/configuracoes/aba-horario";
import { AbaIdentidadeVisual } from "@/components/admin/configuracoes/aba-identidade-visual";
import { AbaImportarExportar } from "@/components/admin/configuracoes/aba-importar-exportar";
import { AbaNichos } from "@/components/admin/configuracoes/aba-nichos";
import { AbaPagamento } from "@/components/admin/configuracoes/aba-pagamento";
import { AbaSeguranca } from "@/components/admin/configuracoes/aba-seguranca";
import { AbaSeo } from "@/components/admin/configuracoes/aba-seo";
import { AbaSistema } from "@/components/admin/configuracoes/aba-sistema";
import { AbaTema } from "@/components/admin/configuracoes/aba-tema";
import { ConfiguracoesHeader, type AbaConfiguracao } from "@/components/admin/configuracoes/configuracoes-header";

export default function AdminConfiguracoesPage() {
  const {data:me}=useAdminMe();
  const [solicitada, setAbaAtiva] = useState<AbaConfiguracao>('empresa');
  const exigencias:Record<AbaConfiguracao,string[]>={empresa:['configuracoes'],'identidade-visual':['configuracoes'],horario:['horarios'],nichos:['nichos'],tema:['configuracoes'],pagamento:['pagamentos'],entrega:['entrega'],contato:['configuracoes'],email:['email'],seo:['configuracoes'],conta:[],seguranca:['seguranca'],sistema:['sistema'],backup:['backup'],'importar-exportar':['importacao','exportacao']};
  const permitidas=(Object.keys(exigencias) as AbaConfiguracao[]).filter(aba=>!exigencias[aba].length||exigencias[aba].some(p=>me?.acessos?.includes(p)));
  const abaAtiva=permitidas.includes(solicitada)?solicitada:'conta';

  return (
    <div className="flex flex-col gap-5">
      <ConfiguracoesHeader abaAtiva={abaAtiva} onChangeAba={setAbaAtiva} abasPermitidas={permitidas} />

      {abaAtiva === "empresa" && <AbaEmpresa />}
      {abaAtiva === "identidade-visual" && <AbaIdentidadeVisual />}
      {abaAtiva === "horario" && <AbaHorario />}
      {abaAtiva === "nichos" && <AbaNichos />}
      {abaAtiva === "tema" && <AbaTema />}
      {abaAtiva === "pagamento" && <AbaPagamento />}
      {abaAtiva === "entrega" && <AbaEntrega />}
      {abaAtiva === "contato" && <AbaContato />}
      {abaAtiva === "email" && <AbaEmail />}
      {abaAtiva === "seo" && <AbaSeo />}
      {abaAtiva === "conta" && <AbaConta />}
      {abaAtiva === "seguranca" && <AbaSeguranca />}
      {abaAtiva === "sistema" && <AbaSistema />}
      {abaAtiva === "backup" && <AbaBackup />}
      {abaAtiva === "importar-exportar" && <AbaImportarExportar />}
    </div>
  );
}
