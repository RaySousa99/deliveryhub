import { test, expect, type BrowserContext, type Page } from '@playwright/test';

test.setTimeout(120_000);
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aY1sAAAAASUVORK5CYII=', 'base64');

async function simular(context: BrowserContext) {
  let config: Record<string, unknown> = {
    nome_empresa: 'Empresa Teste', tipo_pessoa: 'fisica', cpf: '', cnpj: '', tema_padrao: 'claro',
    logo: null, favicon: null, logo_tipo: 'imagem', logo_texto_parte1: '', logo_texto_parte2: '',
    logo_texto_cor1: '#123456', logo_texto_cor2: '#654321', logo_fonte: 'Georgia', logo_tamanho: 24, logo_peso: 700,
    cor_primaria: '#0EA5E9', cor_secundaria: '#18181B', descricao_curta: '',
  };
  await context.route('**/_next/image?**', route => route.fulfill({contentType: 'image/png', body: png}));
  await context.route('**/api/v1/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/accounts/admin/auth/me/')) return route.fulfill({json: {id: 999999, nome: 'Administrador teste', email: 'marca@example.test', is_staff: true, acessos: ['configuracoes']}});
    if (path.endsWith('/accounts/csrf/')) return route.fulfill({json: {csrfToken: 'token-teste'}});
    if (path.endsWith('/admin/store/config/')) {
      if (route.request().method() === 'PATCH') {
        const body = route.request().postDataBuffer()!.toString();
        const novo = {...config};
        for (const campo of Object.keys(config)) {
          const valor = body.match(new RegExp(`name="${campo}"\\r\\n\\r\\n([\\s\\S]*?)\\r\\n--`))?.[1];
          if (valor !== undefined) novo[campo] = ['logo', 'favicon'].includes(campo) && !valor ? null : ['logo_tamanho', 'logo_peso'].includes(campo) ? Number(valor) : valor;
          if (['logo', 'favicon'].includes(campo) && body.includes(`name="${campo}"; filename=`)) novo[campo] = `${new URL(route.request().url()).origin}/media/loja/${campo}-teste.png`;
        }
        config = novo;
      }
      return route.fulfill({json: config});
    }
    if (path.endsWith('/configuracao/')) return route.fulfill({json: config});
    if (path.includes('/accounts/')) return route.fulfill({status: 401, json: {detail: 'Sem sessão'}});
    return route.fulfill({json: {count: 0, next: null, previous: null, results: []}});
  });
  return {config: () => config};
}

async function abrirIdentidade(page: Page) {
  await page.goto('/admin/configuracoes');
  await page.getByRole('button', {name: 'Identidade Visual', exact: true}).click();
  await expect(page.getByRole('button', {name: 'Logo em Texto', exact: true})).toBeVisible();
}

async function salvar(page: Page) {
  await page.getByRole('button', {name: 'Salvar Alterações', exact: true}).click();
  await expect(page.getByRole('button', {name: 'Salvar Alterações', exact: true})).toHaveCount(0);
}

test('logo textual aparece na administração, loja e telas de login; texto vazio usa empresa', async ({page, context}) => {
  await simular(context);
  await abrirIdentidade(page);
  await page.getByRole('button', {name: 'Logo em Texto', exact: true}).click();
  await page.getByLabel('Primeira palavra', {exact: true}).fill('Minha');
  await page.getByLabel('Segunda palavra', {exact: true}).fill('Marca');
  await salvar(page);
  await expect(page.locator('aside').getByLabel('Minha Marca', {exact: true})).toBeVisible();
  await expect(page.locator('aside').getByLabel('Minha Marca', {exact: true})).toHaveCSS('font-family', 'Georgia');
  await page.getByRole('button', {name: 'Recolher menu', exact: true}).click();
  await expect(page.locator('aside [title="Minha Marca"]')).toHaveText('M');
  // O indicador do next dev ocupa o canto do menu recolhido; valida também o teclado.
  await page.getByRole('button', {name: 'Expandir menu', exact: true}).focus();
  await page.getByRole('button', {name: 'Expandir menu', exact: true}).press('Enter');
  await page.goto('/');
  await expect(page.locator('header').getByLabel('Minha Marca', {exact: true})).toBeVisible({timeout: 30_000});
  await expect(page.locator('footer').getByLabel('Minha Marca', {exact: true})).toBeVisible();
  await page.goto('/login');
  await expect(page.getByLabel('Minha Marca', {exact: true})).toBeVisible({timeout: 30_000});
  await abrirIdentidade(page);
  await page.getByLabel('Primeira palavra', {exact: true}).fill('');
  await page.getByLabel('Segunda palavra', {exact: true}).fill('');
  await salvar(page);
  await expect(page.locator('aside').getByText('Empresa Teste', {exact: true})).toBeVisible();
  await page.route('**/accounts/admin/auth/me/', route => route.fulfill({status: 401, json: {detail: 'Sem sessão'}}));
  await page.goto('/admin/login');
  await expect(page.getByText('Empresa Teste', {exact: true})).toBeVisible({timeout: 30_000});
});

test('upload e remoção atualizam logo e favicon inclusive em outra aba aberta', async ({page, context}) => {
  const mock = await simular(context);
  await abrirIdentidade(page);
  const loja = await context.newPage();
  await loja.goto('/');
  await page.getByText('Enviar imagem', {exact: true}).locator('input').setInputFiles({name: 'logo.png', mimeType: 'image/png', buffer: png});
  await page.getByText('Enviar favicon', {exact: true}).locator('input').setInputFiles({name: 'favicon.png', mimeType: 'image/png', buffer: png});
  await salvar(page);
  await expect(page.locator('aside img[alt="Empresa Teste"]')).toBeVisible();
  await expect(loja.locator('header img[alt="Empresa Teste"]')).toBeVisible({timeout: 30_000});
  await expect(loja.locator('footer img[alt="Empresa Teste"]')).toBeVisible();
  for (const aba of [page, loja]) await expect(aba.locator('link[rel="icon"]')).toHaveAttribute('href', String(mock.config().favicon));
  await page.getByRole('button', {name: 'Remover logo', exact: true}).click();
  await page.getByRole('button', {name: 'Remover favicon', exact: true}).click();
  await salvar(page);
  expect(mock.config().logo).toBeNull(); expect(mock.config().favicon).toBeNull();
  await expect(loja.locator('header').getByText('Empresa Teste', {exact: true})).toBeVisible();
  await expect(page.locator('aside').getByText('Empresa Teste', {exact: true})).toBeVisible();
  for (const aba of [page, loja]) await expect(aba.locator('link[rel="icon"]')).toHaveAttribute('href', /^data:image\/svg\+xml,/);
  await loja.setViewportSize({width: 320, height: 900});
  expect(await loja.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)).toBe(false);
});

test('sem logo, alterar Dados da Empresa atualiza nome e inicial do favicon na loja', async ({page, context}) => {
  await simular(context);
  await page.goto('/admin/configuracoes');
  const loja = await context.newPage();
  await loja.goto('/');
  await page.getByLabel('Nome da Pessoa Física', {exact: true}).fill('Outra Loja');
  await salvar(page);
  await expect(page.locator('aside').getByText('Outra Loja', {exact: true})).toBeVisible();
  await expect(loja.locator('header').getByText('Outra Loja', {exact: true})).toBeVisible();
  await expect(loja.locator('footer').getByText('Outra Loja', {exact: true})).toBeVisible();
  const icone = await loja.locator('link[rel="icon"]').getAttribute('href');
  expect(decodeURIComponent(icone!)).toContain('>O</text>');
});
