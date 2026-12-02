import { test, expect } from '@playwright/test';

const usuario={id:999999,nome:'Administrador de teste',email:'admin@example.test',is_staff:true,acessos:['dashboard']};

test('login sem segundo fator não mostra nem envia campo de código',async ({page})=>{
  let autenticado=false;
  let payload:Record<string,unknown>={};
  await page.route('**/accounts/admin/auth/me/',route=>route.fulfill({status:autenticado?200:401,json:autenticado?usuario:{detail:'Sem sessão'}}));
  await page.route('**/accounts/admin/auth/login/',async route=>{
    payload=route.request().postDataJSON();autenticado=true;
    await route.fulfill({json:usuario});
  });
  await page.goto('/admin/login');
  await expect(page.getByLabel('Código do autenticador',{exact:true})).toHaveCount(0);
  await page.getByLabel('E-mail',{exact:true}).fill(usuario.email);
  await page.getByLabel('Senha',{exact:true}).fill('Teste!Senha2026');
  await page.getByRole('button',{name:'Entrar',exact:true}).click();
  await expect(page).toHaveURL(/\/admin\/dashboard/);
  expect(payload).not.toHaveProperty('codigo');
});

test('segundo fator aparece só após confirmação da API e permite concluir login',async ({page})=>{
  let autenticado=false;
  const pedidos:Record<string,unknown>[]=[];
  await page.route('**/accounts/admin/auth/me/',route=>route.fulfill({status:autenticado?200:401,json:autenticado?usuario:{detail:'Sem sessão'}}));
  await page.route('**/accounts/admin/auth/login/',async route=>{
    const payload=route.request().postDataJSON();pedidos.push(payload);
    if(payload.codigo==='012345'){
      autenticado=true;await route.fulfill({json:usuario});
    }else await route.fulfill({status:400,json:{detail:'Informe um código válido.',mfa_required:true}});
  });
  await page.goto('/admin/login');
  const codigo=page.getByLabel('Código do autenticador',{exact:true});
  await expect(codigo).toHaveCount(0);
  await page.getByLabel('E-mail',{exact:true}).fill(usuario.email);
  await page.getByLabel('Senha',{exact:true}).fill('Teste!Senha2026');
  await page.getByRole('button',{name:'Entrar',exact:true}).click();
  await expect(codigo).toBeFocused();
  expect(pedidos[0]).not.toHaveProperty('codigo');
  await page.getByRole('button',{name:'Confirmar código',exact:true}).click();
  await expect(page.locator('form [role="alert"]')).toHaveText('Informe o código do autenticador ou de recuperação.');
  expect(pedidos).toHaveLength(1);
  await codigo.fill('012345');
  await page.getByRole('button',{name:'Confirmar código',exact:true}).click();
  await expect(page).toHaveURL(/\/admin\/dashboard/);
  expect(pedidos[1].codigo).toBe('012345');
});

test('alterar conta ou senha limpa o código e volta ao login inicial',async ({page})=>{
  let exigir=true;
  await page.route('**/accounts/admin/auth/login/',route=>route.fulfill({status:exigir?400:401,json:exigir?{detail:'Informe um código válido.',mfa_required:true}:{detail:'E-mail ou senha inválidos.'}}));
  await page.goto('/admin/login');
  await page.getByLabel('E-mail',{exact:true}).fill(usuario.email);
  await page.getByLabel('Senha',{exact:true}).fill('Teste!Senha2026');
  await page.getByRole('button',{name:'Entrar',exact:true}).click();
  const codigo=page.getByLabel('Código do autenticador',{exact:true});
  await expect(codigo).toBeVisible();await codigo.fill('recuperacao123456');
  await page.getByLabel('E-mail',{exact:true}).fill('outra@example.test');
  await expect(codigo).toHaveCount(0);
  exigir=false;
  await page.getByRole('button',{name:'Entrar',exact:true}).click();
  await expect(page.getByText('E-mail ou senha inválidos.',{exact:true})).toBeVisible();
  await expect(codigo).toHaveCount(0);
  exigir=true;
  await page.getByLabel('Senha',{exact:true}).fill('Outra!Senha2026');
  await page.getByRole('button',{name:'Entrar',exact:true}).click();
  await expect(codigo).toBeVisible();await expect(codigo).toHaveValue('');
});
