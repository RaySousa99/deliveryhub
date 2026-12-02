import { test, expect, type Page } from '@playwright/test';

test.setTimeout(90_000);
const segredo = 'abcdefghijklmnop';
const administrador = {id: 999999, nome: 'Administrador teste', email: 'admin@example.test', is_staff: true, acessos: ['dashboard', 'configuracoes', 'email']};

async function simular(page: Page, primeiro = false, principal = true) {
  let criado = !primeiro;
  let falhar = false;
  let estado = {remetente: '', configurado: false, origem: 'nenhuma', validado_em: null as string | null, destinatario_teste: administrador.email};
  const chamadas: {metodo: string; dados: Record<string, string>}[] = [];
  let cadastro: Record<string, unknown> = {};
  await page.route('**/api/v1/**', async route => {
    const caminho = new URL(route.request().url()).pathname;
    const metodo = route.request().method();
    if (caminho.endsWith('/accounts/csrf/')) return route.fulfill({json: {csrfToken: 'csrf-teste'}});
    if (caminho.endsWith('/accounts/admin/status/')) return route.fulfill({json: {existe_administrador: criado}});
    if (caminho.endsWith('/accounts/admin/primeiro-acesso/')) {
      cadastro = route.request().postDataJSON(); criado = true;
      return route.fulfill({status: 201, json: administrador});
    }
    if (caminho.endsWith('/accounts/admin/auth/me/')) return route.fulfill({status: criado ? 200 : 401, json: criado ? {...administrador, acessos: principal ? administrador.acessos : ['configuracoes']} : {detail: 'Sem sessão'}});
    if (caminho.includes('/accounts/admin/configuracoes/email/')) {
      if (!principal) return route.fulfill({status: 403, json: {detail: 'Acesso restrito'}});
      if (metodo === 'GET') return route.fulfill({json: estado});
      if (metodo === 'DELETE') {estado = {...estado, remetente: '', configurado: false, origem: 'painel', validado_em: null}; return route.fulfill({json: estado});}
      const dados = route.request().postDataJSON(); chamadas.push({metodo, dados});
      if (falhar) return route.fulfill({status: 400, json: {senha_aplicativo: ['O Google recusou a autorização. Confira o e-mail remetente e a senha de aplicativo.']}});
      if (caminho.endsWith('/testar/')) return route.fulfill({json: {detail: 'Mensagem aceita pelo servidor de envio. Confira sua caixa de entrada e o spam.'}});
      estado = {...estado, remetente: dados.remetente, configurado: true, origem: 'painel', validado_em: '2026-10-17T20:00:00Z'};
      return route.fulfill({json: estado});
    }
    if (caminho.endsWith('/admin/store/config/')) return route.fulfill({json: {nome_empresa: 'Loja teste', tipo_pessoa: 'fisica'}});
    return route.fulfill({json: {count: 0, results: [], next: null, previous: null}});
  });
  return {chamadas, cadastro: () => cadastro, falhar: (valor: boolean) => {falhar = valor;}};
}

test('primeiro administrador chega à etapa opcional e pode configurar depois', async ({page}) => {
  const mock = await simular(page, true);
  await page.goto('/admin/primeiro-acesso');
  await page.getByLabel('Nome', {exact: true}).fill('Administrador');
  await page.getByLabel('Sobrenome', {exact: true}).fill('Teste');
  await page.getByLabel('Empresa', {exact: true}).fill('Loja teste');
  await page.getByLabel('E-mail', {exact: true}).fill(administrador.email);
  await page.getByLabel('Senha', {exact: true}).fill('Teste!EmailInicial2026');
  await page.getByLabel('Confirmar senha', {exact: true}).fill('Teste!EmailInicial2026');
  await page.getByRole('button', {name: 'Criar Administrador', exact: true}).click();
  await expect(page).toHaveURL(/\/admin\/configurar-email$/, {timeout: 30_000});
  await expect(page.getByLabel('E-mail remetente', {exact: true})).toHaveValue(administrador.email);
  expect(mock.cadastro()).not.toHaveProperty('senha_aplicativo');
  await page.getByRole('link', {name: 'Configurar depois', exact: true}).click();
  await expect(page).toHaveURL(/\/admin\/dashboard$/, {timeout: 30_000});
  expect(mock.chamadas).toEqual([]);
});

for (const largura of [390, 1440]) {
  test(`painel testa, salva, substitui e remove autorização em ${largura}px`, async ({page}, testInfo) => {
    await page.setViewportSize({width: largura, height: 900});
    const mock = await simular(page);
    const erros: string[] = []; page.on('pageerror', erro => erros.push(erro.message));
    await page.goto('/admin/configuracoes');
    await page.getByRole('button', {name: 'E-mail', exact: true}).click();
    const senha = page.getByLabel('Senha de aplicativo do Google', {exact: true});
    await expect(senha).toHaveAttribute('type', 'password');
    await expect(senha).toHaveValue('');
    const link = page.getByRole('link', {name: 'Criar senha de aplicativo no Google', exact: true});
    await expect(link).toHaveAttribute('href', 'https://myaccount.google.com/apppasswords');
    await expect(link).toHaveAttribute('target', '_blank');
    await senha.fill('abcd efgh ijkl mnop');
    await page.getByRole('button', {name: 'Testar envio', exact: true}).click();
    await expect(page.getByText(/O teste foi enviado para admin@example.test/)).toBeVisible();
    expect(mock.chamadas[0].dados).toEqual({remetente: administrador.email, senha_aplicativo: segredo});
    await page.getByRole('button', {name: 'Salvar configuração', exact: true}).click();
    await expect(page.getByText(/Configuração salva\./)).toBeVisible();
    await expect(senha).toHaveValue('');
    await page.getByRole('button', {name: 'Testar envio', exact: true}).click();
    await expect(page.getByText(/O teste foi enviado para admin@example.test/)).toBeVisible();
    expect(mock.chamadas.at(-1)!.dados).not.toHaveProperty('senha_aplicativo');
    await senha.fill('ponmlkjihgfedcba');
    await page.getByRole('button', {name: 'Salvar configuração', exact: true}).click();
    await expect(page.getByText(/Configuração salva\./)).toBeVisible();
    await expect(senha).toHaveValue('');
    expect(mock.chamadas.at(-1)!.dados.senha_aplicativo).toBe('ponmlkjihgfedcba');
    const storage = await page.evaluate(() => JSON.stringify({local: {...localStorage}, session: {...sessionStorage}}));
    expect(storage).not.toContain(segredo);
    await page.screenshot({path: testInfo.outputPath('configuracao-email.png'), fullPage: true});
    await page.getByRole('button', {name: 'Remover autorização', exact: true}).click();
    await expect(page.getByText(/A recuperação por e-mail ficará indisponível/)).toBeVisible();
    await page.getByRole('button', {name: 'Confirmar remoção', exact: true}).click();
    await expect(page.getByText(/Autorização removida do sistema/)).toBeVisible();
    await expect(page.getByRole('button', {name: 'Remover autorização', exact: true})).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)).toBe(false);
    expect(erros).toEqual([]);
  });
}

test('falha do Google mantém conta acessível e permite configurar depois', async ({page}) => {
  const mock = await simular(page); mock.falhar(true);
  await page.goto('/admin/configurar-email');
  await page.getByLabel('Senha de aplicativo do Google', {exact: true}).fill(segredo);
  await page.getByRole('button', {name: 'Salvar configuração', exact: true}).click();
  await expect(page.getByRole('alert').filter({hasText: 'O Google recusou a autorização'})).toBeVisible();
  await expect(page.getByRole('link', {name: 'Configurar depois', exact: true})).toBeVisible();
  await page.getByRole('link', {name: 'Configurar depois', exact: true}).click();
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
});

test('funcionário não tem acesso à configuração de credenciais', async ({page}) => {
  await simular(page, false, false);
  await page.goto('/admin/configuracoes');
  await expect(page.getByRole('button', {name: 'E-mail', exact: true})).toHaveCount(0);
  await page.goto('/admin/configurar-email');
  await expect(page.getByRole('heading', {name: 'Acesso restrito', exact: true})).toBeVisible();
  await expect(page.getByLabel('Senha de aplicativo do Google', {exact: true})).toHaveCount(0);
});
