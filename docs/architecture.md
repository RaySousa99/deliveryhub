# DeliveryHub — arquitetura atual

Sistema para um estabelecimento, com Django 5.2/DRF/PostgreSQL e Next.js 15/React/TypeScript.
Versão 1.2.0. Operação local em Windows pelos scripts iniciar-local.ps1 e parar-local.ps1,
sem Docker ou Redis. Os Dockerfiles do backend e do frontend permitem rodar em contêineres.

## Backend

Apps separados por domínio: contas e cargos, clientes, catálogo, pedidos, pagamentos,
entrega, promoções, loja, financeiro, relatórios, notificações e backups. Serviços
concentram regras de negócio; serializers validam entradas; transações e bloqueios
no PostgreSQL protegem estoque, cupons, numeração e repetição de pedidos.

- API em /api/v1/; checkout em /api/v1/pedidos/. Idempotency-Key permite repetir uma
  tentativa sem duplicar o pedido, isolada por usuário ou cookie assinado do visitante.
  Preços e cobertura de entrega são conferidos na API.
- JWT em cookies HttpOnly separados para cliente e administrador. Cada token aponta
  para sessão revogável e assinatura da senha atual. Logout, troca de senha e
  restauração impedem reutilização das respectivas sessões antigas.
- Cargos e permissões Django controlam operações administrativas. Ser staff não
  concede acesso irrestrito. Superusuários ativos preservam acesso completo.
- Segundo fator opcional por aplicativo autenticador: TOTP com segredo cifrado,
  bloqueio de reutilização e códigos de recuperação de uso único. Ativação exige
  senha atual e confirmação pelo aplicativo. Também se aplica ao Django Admin.
- CSRF é exigido nas escritas da API, inclusive login/checkout. Há limites para
  autenticação, pedidos, arquivos, quantidade de itens e importações.
- Anexos financeiros ficam fora de MEDIA_ROOT, com download autenticado por cargo
  e como arquivo anexo. Backups também são privados. Fotos e banners são públicos.
- PIX estático usa a chave cadastrada e o total do pedido. Comprovante por WhatsApp
  e confirmação manual; não há conciliação bancária automática.
- Horários comportam janelas por dia e virada da meia-noite. Controle manual tem
  prioridade até retornar ao automático. Entrega depende de ativação, cidades
  cadastradas, frete configurado e bloqueios por CEP.

## Frontend

App Router com loja em (site), autenticação em (auth) e painel em admin/.
TanStack Query controla dados remotos; Zustand controla carrinho/UI; formulários
usam React Hook Form/Zod. O cache privado é limpo nas trocas de conta.

Configuração, horários e vitrine são carregados no servidor e entregues ao cache
do navegador. A vitrine envia quatro produtos por categoria; os demais são buscados
ao expandir a categoria, percorrendo todas as páginas. Cartões abaixo da área
visível são montados progressivamente. Busca começa com dois caracteres.
Imagens passam pela otimização do Next; CSP com nonce protege os scripts.

Service worker próprio guarda recursos estáticos e página offline. Não guarda
respostas da API nem oferece checkout offline. Atualizações usam consultas
periódicas; WebSocket e envio de push não estão implementados.

## Operação e testes

O processo agendar_backups executa a agenda sem depender de acesso ao painel.
O backup do painel é JSON do banco: não inclui mídia/documentos/chaves e reaplica
registros sem apagar posteriores. Para recuperação completa, copiar arquivos
privados/públicos e segredos, além de manter snapshots PostgreSQL e cópia externa.
A restauração encerra sessões e preserva a sequência dos pedidos.

Testes Django cobrem regras de negócio e regressões de segurança. Playwright verifica
fluxos iniciais da interface. .github/workflows/checks.yml configura CI com PostgreSQL,
testes do backend, lint e checagem de tipos do frontend, executado pelo GitHub Actions
a cada envio ao repositório.

Hospedagem exige HTTPS, origens/hosts reais, chave exclusiva, chave de cifra MFA
persistente, SMTP para recuperação de senha e processos supervisionados. Para
vários workers, usar cache compartilhado para limites globais de requisições.
Consulte [operação local](../LEIA-ME-LOCAL.md).
