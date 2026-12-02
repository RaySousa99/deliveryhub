# DeliveryHub

Plataforma completa de delivery para um estabelecimento (restaurante, lanchonete, pizzaria): loja online para o cliente pedir pelo celular e painel administrativo para gerenciar pedidos, cardápio, entregas, promoções, financeiro e relatórios.

**Versão 1.2.0** · Django 5.2 + Django REST Framework + PostgreSQL no backend · Next.js 15 + React + TypeScript no frontend

[![Verificações](https://github.com/RaySousa99/deliveryhub/actions/workflows/checks.yml/badge.svg)](https://github.com/RaySousa99/deliveryhub/actions/workflows/checks.yml)

![Capa do DeliveryHub](docs/img/capa.webp)

## Funcionalidades

### Loja (cliente)
- Vitrine por categorias com busca, banners e carregamento progressivo
- Carrinho e checkout com entrega ou retirada, cupons de desconto e cálculo de frete por cidade/CEP
- Pagamento via **PIX** com QR Code e copia e cola gerados no padrão BR Code do Banco Central
- Acompanhamento do pedido e histórico de compras
- Conta do cliente: perfil, endereços, favoritos e segurança
- Funciona como **PWA** (pode ser instalado no celular), com página offline

### Painel administrativo
- **Dashboard** com indicadores de vendas
- **Pedidos** com status, numeração sequencial sem duplicação e impressão do pedido
- **Produtos**, categorias, estoque e **banners** da vitrine
- **Clientes** e **cupons/promoções**
- **Financeiro** com anexos privados e **relatórios** exportáveis (PDF e Excel)
- **Configurações** da loja: horários com várias janelas por dia (inclusive madrugada), abrir/fechar manual ou automático, áreas de entrega e frete, formas de pagamento
- **Cargos e permissões** por função; ser funcionário não dá acesso total
- **Backups** agendados, restauração e cópia externa
- Configuração de e-mail (SMTP/Gmail) para recuperação de senha

### Segurança
- Login com JWT em cookies HttpOnly separados para cliente e administrador, com sessões revogáveis
- **Autenticação em dois fatores** (TOTP por aplicativo) com códigos de recuperação
- Proteção CSRF, limites de requisição, Content Security Policy com nonce
- Pedidos idempotentes (repetir a tentativa não duplica o pedido) e bloqueios no banco para estoque, cupons e numeração
- Preços e cobertura de entrega sempre conferidos no servidor

## Arquitetura

```
backend/            API Django (apps separados por domínio)
  apps/accounts       contas, cargos, 2FA, e-mail
  apps/catalog        produtos e categorias
  apps/orders         pedidos e checkout
  apps/payments       PIX
  apps/delivery       áreas de entrega e frete
  apps/promotions     cupons
  apps/store          configurações e horários da loja
  apps/financeiro     lançamentos e anexos
  apps/relatorios     relatórios
  apps/backups        backups e restauração
  ...
frontend/           Next.js (App Router)
  src/app/(site)      loja do cliente
  src/app/(auth)      login, cadastro e recuperação de senha
  src/app/admin       painel administrativo
deploy/             serviços systemd, Caddy (HTTPS) e instalador para VPS
docs/               documentação técnica
```

Detalhes em [docs/architecture.md](docs/architecture.md).

**Frontend:** TanStack Query (dados do servidor), Zustand (carrinho e interface), React Hook Form + Zod (formulários), Tailwind CSS, Radix UI, Recharts.

## Rodar localmente

Requisitos: Python 3.12, Node.js 20+ e PostgreSQL.

```bash
# 1. Configuração
cp .env.example .env

# 2. Backend
cd backend
python -m venv .venv
.venv/bin/pip install -r requirements/dev.txt      # Windows: .venv\Scripts\pip
.venv/bin/python manage.py migrate
.venv/bin/python manage.py seed_demo               # dados de exemplo (opcional)
.venv/bin/python manage.py runserver

# 3. Frontend (em outro terminal)
cd frontend
npm install
npm run dev
```

Loja em `http://localhost:3000` e API em `http://localhost:8000/api/v1/`.
No Windows há scripts prontos: `iniciar-local.ps1` e `parar-local.ps1` (veja [LEIA-ME-LOCAL.md](LEIA-ME-LOCAL.md)).

## Testes

```bash
cd backend && python manage.py test --settings=config.settings.test
cd frontend && npm run lint && npx tsc --noEmit
cd frontend && npm run test:e2e        # Playwright, com backend e frontend ligados
```

Mais de 200 testes no backend cobrem regras de negócio e regressões de segurança. O GitHub Actions roda os testes do backend com PostgreSQL, o lint e a checagem de tipos do frontend a cada envio.

## Publicação

O projeto inclui um instalador guiado para VPS Ubuntu 24.04 (Caddy com HTTPS automático, PostgreSQL, serviços systemd e backups). Veja [docs/INSTALADOR.md](docs/INSTALADOR.md) e [docs/PUBLICACAO.md](docs/PUBLICACAO.md).

## Documentação

- [Arquitetura](docs/architecture.md)
- [PIX e numeração de pedidos](docs/PIX-E-NUMERACAO.md)
- [Horários e entrega](docs/HORARIOS-E-ENTREGA.md)
- [Backup e sistema](docs/BACKUP-E-SISTEMA.md)
- [Recuperação de senha](docs/RECUPERACAO-DE-SENHA.md)
- [Instalador](docs/INSTALADOR.md) · [Publicação](docs/PUBLICACAO.md)

---

Desenvolvido por [Ray Sousa](https://raysousa99.github.io/portfolio/).
