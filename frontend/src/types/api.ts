export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface Categoria {
  id: number;
  nome: string;
  slug: string;
  icone: string;
  imagem: string | null;
  descricao: string;
  ordem: number;
  produtos_count: number;
}

export interface Nicho {
  id: number;
  nome: string;
  slug: string;
  icone: string;
  cor: string;
}

export interface Ingrediente {
  id: number;
  nome: string;
  icone: string;
  preco_adicional: string;
  disponivel: boolean;
}

export interface ImagemProduto {
  id: number;
  imagem: string;
  ordem: number;
}

export interface ItemAdicional {
  id: number;
  nome: string;
  preco_adicional: string;
  disponivel: boolean;
  ordem: number;
}

export interface GrupoAdicional {
  id: number;
  nome: string;
  obrigatorio: boolean;
  tipo_selecao: "unica" | "multipla";
  quantidade_minima: number;
  quantidade_maxima: number;
  ordem: number;
  itens: ItemAdicional[];
}

export interface Produto {
  id: number;
  nome: string;
  slug: string;
  descricao: string;
  imagem_principal: string | null;
  preco: string;
  preco_promocional: string | null;
  preco_atual: string;
  tempo_preparo_minutos: number;
  disponivel: boolean;
  destaque: boolean;
  ordem: number;
  categoria: number;
  categoria_slug: string;
  nicho: number | null;
}

export interface ProdutoDetail extends Produto {
  galeria: ImagemProduto[];
  ingredientes: Ingrediente[];
  grupos_adicionais: GrupoAdicional[];
  alergenicos: string;
  peso_gramas: number | null;
  codigo: string;
}

export interface Promocao {
  id: number;
  nome: string;
  tipo: string;
  descricao: string;
  imagem: string | null;
  percentual_desconto: string | null;
  valor_desconto: string | null;
  produtos: number[];
  categorias: number[];
}

export interface Banner {
  id: number;
  imagem: string;
  imagem_mobile: string | null;
  titulo: string;
  subtitulo: string;
  texto_botao: string;
  link: string;
  cor_texto: string;
  overlay_opacidade: number;
  preco_original: string | null;
  preco_promocional: string | null;
  ordem: number;
  valido_de: string | null;
  valido_ate: string | null;
}

export interface ConfiguracaoLoja {
  funcionamento?: { aberta: boolean; dia_semana: number; fecha_as: string | null; proxima_abertura: { hoje: boolean; diaLabel: string; hora: string } | null; modo: "automatico" | "manual" };
  aberta_agora?: boolean;
  nome_empresa: string;
  tipo_pessoa: "fisica" | "juridica";
  cpf: string;
  cnpj: string;
  site: string;
  descricao_curta: string;
  logo: string | null;
  favicon: string | null;
  banner: string | null;
  logo_tipo: "imagem" | "texto";
  logo_texto_parte1: string;
  logo_texto_parte2: string;
  logo_texto_cor1: string;
  logo_texto_cor2: string;
  logo_fonte: string;
  logo_tamanho: number;
  logo_peso: number;
  cor_primaria: string;
  cor_secundaria: string;
  fonte: string;
  tema_padrao: "claro" | "escuro" | "automatico";
  whatsapp: string;
  instagram: string;
  facebook: string;
  tiktok: string;
  telefone_contato: string;
  email_contato: string;
  cep: string;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
  pais: string;
  endereco_completo: string;
  tempo_preparo_padrao_minutos: number;
  status_manual: boolean | null;
  seo_titulo: string;
  seo_descricao: string;
  seo_palavras_chave: string;
  seo_autor: string;
  seo_idioma: string;
  seo_titulo_compartilhamento: string;
  seo_descricao_compartilhamento: string;
  seo_url_canonica: string;
  seo_og_imagem: string | null;
  seo_icone_compartilhamento: string | null;
}

export interface JanelaHorario {
  id: number;
  abre_em: string;
  fecha_em: string;
  ordem: number;
}

export interface HorarioFuncionamento {
  dia_semana: number;
  dia_semana_display: string;
  fechado: boolean;
  janelas: JanelaHorario[];
}

export interface FormaPagamento {
  simulado?: boolean;
  id: number;
  tipo: string;
  nome_exibicao: string;
  instrucoes: string;
}

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  telefone: string;
  is_staff: boolean;
  foto_perfil: string | null;
  tema_preferido: "light" | "dark" | "";
  boas_vindas_exibido: boolean;
  ultimo_acesso: string | null;
}

export interface UsuarioAdmin extends Usuario {
  acessos: string[];
  cargo: string | null;
  dois_fatores_ativo: boolean;
}

export interface Perfil {
  nome: string;
  telefone: string;
  email: string;
  foto_perfil: string | null;
  tema_preferido: "light" | "dark" | "";
  boas_vindas_exibido: boolean;
  ultimo_acesso: string | null;
}

export interface Favorito {
  id: number;
  produto: Produto;
  criado_em: string;
}

export interface Endereco {
  id: number;
  apelido: string;
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
  referencia: string;
  padrao: boolean;
}

export interface EnderecoEntrada {
  cep?: string;
  logradouro: string;
  numero: string;
  complemento?: string;
  bairro: string;
  cidade?: string;
  estado?: string;
  referencia?: string;
  salvar?: boolean;
  apelido?: string;
}

export interface AdicionalEntrada {
  item_adicional_id: number;
  quantidade: number;
}

export interface ItemPedidoEntrada {
  produto_id: number;
  quantidade: number;
  adicionais?: AdicionalEntrada[];
  ingredientes_removidos_ids?: number[];
  observacao?: string;
}

export interface PedidoEntrada {
  nome_contato: string;
  telefone_contato: string;
  tipo_atendimento: "delivery" | "retirada" | "local";
  endereco?: EnderecoEntrada;
  itens: ItemPedidoEntrada[];
  forma_pagamento_id: number;
  troco_para?: number;
  cupom_codigo?: string;
  observacao?: string;
}

export interface ItemPedidoAdicionalSaida {
  nome: string;
  preco_adicional: string;
  quantidade: number;
}

export interface ItemPedidoSaida {
  id: number;
  nome_produto: string;
  produto_imagem: string | null;
  preco_unitario: string;
  quantidade: number;
  observacao: string;
  ingredientes_removidos: string[];
  adicionais: ItemPedidoAdicionalSaida[];
  subtotal: number;
}

export interface HistoricoStatus {
  status: string;
  observacao: string;
  criado_em: string;
}

export interface TransacaoPix {
  identificador: string;
  qr_code_base64: string;
  copia_e_cola: string;
  status: string;
  expira_em: string | null;
  chave_pix: string;
  nome_beneficiario: string;
  banco: string;
}

export interface EnderecoSnapshot {
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
  referencia: string;
}

export interface Pedido {
  numero: string;
  nome_contato: string;
  telefone_contato: string;
  tipo_atendimento: "delivery" | "retirada" | "local";
  endereco_entrega: EnderecoSnapshot | null;
  forma_pagamento_tipo: string;
  forma_pagamento_nome: string;
  troco_para: string | null;
  subtotal: string;
  desconto: string;
  taxa_entrega: string;
  total: string;
  status: string;
  pode_cancelar: boolean;
  observacao: string;
  criado_em: string;
  itens: ItemPedidoSaida[];
  historico_status: HistoricoStatus[];
  transacao_pix: TransacaoPix | null;
}

export interface CupomValidado {
  codigo: string;
  tipo_desconto: "percentual" | "valor_fixo" | "frete_gratis";
  valor: string;
  desconto: string;
}
