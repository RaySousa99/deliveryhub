import type { Banner, ConfiguracaoLoja, HorarioFuncionamento } from "@/types/api";

export type { Banner, ConfiguracaoLoja, HorarioFuncionamento };

export interface ConfiguracaoLojaAdmin extends ConfiguracaoLoja {
  mensagem_pedido_recebido: string;
  mensagem_pedido_confirmado: string;
  mensagem_pedido_pronto: string;
  mensagem_pedido_saiu_entrega: string;
  mensagem_pedido_entregue: string;
}

export interface BannerAdmin extends Banner {
  ativo: boolean;
}

export type BannerAdminWritePayload = Partial<Omit<BannerAdmin, "id" | "imagem" | "imagem_mobile">> & {
  imagem?: File | string;
  imagem_mobile?: File | string | null;
};

export interface JanelaHorarioInput {
  abre_em: string;
  fecha_em: string;
  ordem: number;
}

export interface HorarioFuncionamentoInput {
  dia_semana: number;
  fechado: boolean;
  janelas: JanelaHorarioInput[];
}

export interface Nicho {
  id: number;
  nome: string;
  slug: string;
  icone: string;
  cor: string;
  configuracoes: Record<string, unknown>;
  ativo: boolean;
  ordem: number;
  produtos_count: number;
}

export interface NichoWritePayload {
  nome: string;
  icone?: string;
  cor?: string;
  ativo?: boolean;
  ordem?: number;
}

export interface AreaEntrega {
  id: number;
  tipo: "bairro" | "cep" | "distancia";
  nome: string;
  bairro: string;
  cep_inicial: string;
  cep_final: string;
  raio_km: string | null;
  taxa_entrega: string;
  pedido_minimo: string;
  frete_gratis_acima_de: string | null;
  tempo_estimado_minutos: number;
  valor_por_km: string | null;
  principal: boolean;
  ativo: boolean;
}

export type AreaEntregaWritePayload = Partial<Omit<AreaEntrega, "id">>;

export interface FormaPagamentoAdmin {
  id: number;
  tipo: string;
  nome_exibicao: string;
  ativo: boolean;
  instrucoes: string;
  pix_nome_beneficiario: string;
  pix_cpf_cnpj: string;
  pix_banco: string;
  pix_chave: string;
  pix_payload: string | null;
  pix_qr_code_base64: string | null;
}

export type FormaPagamentoWritePayload = Partial<
  Pick<FormaPagamentoAdmin, "nome_exibicao" | "ativo" | "instrucoes" | "pix_nome_beneficiario" | "pix_cpf_cnpj" | "pix_banco" | "pix_chave">
>;

export interface AtualizarPerfilPayload {
  nome?: string;
  sobrenome?: string;
  email?: string;
  whatsapp?: string;
  foto?: File;
}

export interface AlterarSenhaPayload {
  senha_atual: string;
  nova_senha: string;
}

export interface ConfiguracaoSeguranca {
  tempo_sessao_minutos: number;
  lembrar_login_padrao: boolean;
}

export interface HistoricoLoginAdmin {
  id: number;
  usuario_nome: string;
  ip: string | null;
  user_agent: string;
  criado_em: string;
}

export interface InfoSistema {
  versao: string;
  banco_de_dados_conectado: boolean;
  api_online: boolean;
  ultimo_backup: string | null;
  ultima_atualizacao: string | null;
  espaco_em_disco: string | null;
  disco: {total_bytes: number; usado_bytes: number; livre_bytes: number; percentual_usado: number} | null;
}

export interface Backup {
  id: number;
  arquivo: string | null;
  tamanho_bytes: number;
  tipo: "manual" | "automatico";
  criado_por_nome: string | null;
  criado_em: string;
  sha256: string;
  expirado_em: string | null;
}

export interface ConfiguracaoBackup {
  automatico_ativo: boolean;
  automatico_frequencia: "diario" | "semanal";
  automatico_horario: string;
  automatico_dia_semana: number;
  retencao_quantidade: number;
  proxima_execucao: string | null;
  ultima_tentativa: string | null;
  ultimo_sucesso: string | null;
  ultimo_erro: string;
  ultima_verificacao: string | null;
  agendador_online: boolean;
  fuso_horario: string;
}

export type TipoEntidadeImportExport = "produtos" | "categorias" | "clientes" | "pedidos" | "configuracoes";
export type FormatoImportExport = "json" | "csv" | "excel";

export interface RelatorioImportacao {
  criados: number;
  atualizados: number;
  erros: { linha: number; mensagem: string }[];
}
