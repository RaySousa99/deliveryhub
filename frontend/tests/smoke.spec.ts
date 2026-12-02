import { test, expect } from '@playwright/test';

for (const prefixo of ['','/admin']) {
  test(`recuperação ${prefixo || 'cliente'} distingue senha recusada de link expirado`,async ({page})=>{
    let tentativa=0;
    await page.route('**/accounts/auth/redefinir-senha/',route=>route.fulfill({status:400,json:++tentativa===1 ? {nova_senha:['Escolha uma senha diferente dos dados da conta.']} : {detail:'Link inválido ou expirado.',code:'link_invalido'}}));
    await page.goto(`${prefixo}/redefinir-senha/uid-teste/token-teste`);
    await page.getByLabel('Nova senha',{exact:true}).fill('Changed!Email2026');
    await page.getByLabel('Confirmar nova senha',{exact:true}).fill('Changed!Email2026');
    await page.getByRole('button',{name:'Redefinir senha',exact:true}).click();
    await expect(page.getByText('Escolha uma senha diferente dos dados da conta.')).toBeVisible();
    await expect(page.getByRole('heading',{name:'Criar nova senha'})).toBeVisible();
    await page.getByRole('button',{name:'Redefinir senha',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Link inválido ou expirado'})).toBeVisible();
  });
}

for (const tema of ['light','dark']) {
  test(`nonce do painel preserva CSP e hidratação no tema ${tema}`,async ({page})=>{
    const erros:string[]=[];
    page.on('console',mensagem=>{
      if(mensagem.type()==='error' && /hydrat|didn't match|nonce/i.test(mensagem.text()))erros.push(mensagem.text());
    });
    page.on('pageerror',erro=>erros.push(erro.message));
    await page.addInitScript(tema=>localStorage.setItem('dh-admin-theme',tema),tema);
    const resposta=await page.goto('/admin/login');
    await expect(page.getByRole('button',{name:/entrar/i})).toBeVisible();
    if(tema==='dark')await expect(page.locator('#admin-root')).toHaveClass(/admin-dark/);
    else await expect(page.locator('#admin-root')).not.toHaveClass(/admin-dark/);
    const nonce=await page.locator('#admin-root > script').evaluate(script=>(script as HTMLScriptElement).nonce);
    expect(nonce).not.toBe('');
    expect(resposta?.headers()['content-security-policy']).toContain(`'nonce-${nonce}'`);
    await page.getByRole('link',{name:/esqueci minha senha/i}).click();
    await expect(page).toHaveURL(/\/admin\/esqueci-senha/);
    await page.goBack();
    await expect(page.getByRole('button',{name:/entrar/i})).toBeVisible();
    expect(erros).toEqual([]);
  });
}

test('recuperação remove cache antigo e preserva os dados locais',async ({page})=>{
  await page.goto('/offline.html');
  await page.evaluate(async()=>{
    const cache=await caches.open('deliveryhub-static-v1');
    await cache.put('/__teste-cache',new Response('antigo'));
    localStorage.setItem('deliveryhub-teste-recuperacao','preservado');
  });
  await page.goto('/recuperar-cache');
  await expect(page).toHaveURL(/\/$/);
  expect(await page.evaluate(async()=>(await caches.keys()).includes('deliveryhub-static-v1'))).toBe(false);
  expect(await page.evaluate(()=>localStorage.getItem('deliveryhub-teste-recuperacao'))).toBe('preservado');
  await page.evaluate(()=>localStorage.removeItem('deliveryhub-teste-recuperacao'));
  await expect(page.getByRole('banner')).toBeVisible();
});

test('vitrine carrega sem erros de execução ou scripts bloqueados',async ({page})=>{
  const erros:string[]=[];
  page.on('pageerror',e=>erros.push(e.message));
  await page.addInitScript(()=>{
    (window as unknown as {cspErrors:string[]}).cspErrors=[];
    document.addEventListener('securitypolicyviolation',e=>{
      (window as unknown as {cspErrors:string[]}).cspErrors.push(e.violatedDirective);
    });
  });
  const resposta=await page.goto('/');
  expect(resposta?.status()).toBe(200);
  await expect(page.getByRole('banner')).toBeVisible();
  await expect(page.getByRole('contentinfo')).toBeVisible();
  await expect(page.getByPlaceholder('Buscar produtos...').first()).toBeVisible();
  expect(erros).toEqual([]);
  expect(await page.evaluate(()=>(window as unknown as {cspErrors:string[]}).cspErrors)).toEqual([]);
  expect(resposta?.headers()['content-security-policy']).toContain("object-src 'none'");
});

test('área administrativa exige autenticação',async ({page})=>{
  await page.goto('/admin/dashboard');
  await expect(page).toHaveURL(/\/admin\/login/);
  await expect(page.getByRole('button',{name:/entrar/i})).toBeVisible();
});

test('login do cliente não é indexável e mostra os campos',async ({page})=>{
  await page.goto('/login');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content',/noindex/);
  await expect(page.getByLabel('Senha',{exact:true})).toBeVisible();
});

for (const largura of [390,1280]) {
  test(`busca abre produto fora da prévia em tela de ${largura}px`,async ({page})=>{
    await page.setViewportSize({width:largura,height:900});
    const produto={id:999999,nome:'Produto Busca Fora da Vitrine',slug:'produto-busca-teste',preco:'12.00',preco_atual:'12.00',preco_promocional:null,imagem_principal:null,descricao:'Produto de teste',ingredientes:[],grupos_adicionais:[]};
    await page.route('**/api/v1/produtos/**',async route=>{
      const url=new URL(route.request().url());
      if(url.searchParams.has('search'))return route.fulfill({json:{count:1,next:null,previous:null,results:[produto]}});
      if(url.pathname.endsWith('/produto-busca-teste/'))return route.fulfill({json:produto});
      return route.continue();
    });
    await page.goto('/');
    await page.locator('input[placeholder="Buscar produtos..."]:visible').fill('Busca');
    await page.getByRole('button',{name:/Produto Busca Fora da Vitrine/}).filter({visible:true}).click();
    await expect(page.getByRole('dialog').getByRole('heading',{name:produto.nome})).toBeVisible();
  });
}
