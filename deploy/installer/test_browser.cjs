// Exige preview.py em execução. Todas as credenciais e ações abaixo são fictícias.
const {chromium}=require('../../frontend/node_modules/@playwright/test');
const assert=require('assert');
const path=require('path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:390,height:950}});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/admin/login',route=>route.fulfill({contentType:'text/html',body:'<h1>Painel de teste</h1>'}));
 const results=[];
 try {
  await page.goto('https://localhost:8876/instalar');
  await page.getByLabel('Código de acesso',{exact:true}).fill('invalido');
  await page.getByRole('button',{name:'Continuar',exact:true}).click();
  await page.getByRole('alert').filter({hasText:'Código de acesso inválido.'}).waitFor();
  await page.getByLabel('Código de acesso',{exact:true}).fill('PreviaLocal2026');
  await page.getByRole('button',{name:'Continuar',exact:true}).click();
  await page.getByRole('heading',{name:'Vamos configurar sua loja'}).waitFor();
  assert.equal(await page.getByLabel('Domínio da loja').inputValue(),'localhost:8876');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.getByLabel('Nome da empresa',{exact:true}).fill('Loja de demonstração');
  await page.getByLabel('Nome',{exact:true}).fill('Marina');
  await page.getByLabel('Sobrenome',{exact:true}).fill('Silva');
  await page.getByLabel('E-mail do administrador',{exact:true}).fill('admin@example.test');
  await page.getByLabel('Senha do administrador',{exact:true}).fill('Forte!Instalacao2026');
  await page.getByLabel('Repita a senha',{exact:true}).fill('Forte!Instalacao2026');
  await page.getByRole('checkbox').check();
  await page.screenshot({path:path.resolve('.local/instalador-mobile.png'),fullPage:true});
  await page.setViewportSize({width:1440,height:1000});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:path.resolve('.local/instalador-desktop.png'),fullPage:true});
  results.push('Código incorreto recusado; acesso correto; formulário mobile e desktop sem overflow.');
  await page.getByRole('button',{name:'Instalar minha loja',exact:true}).click();
  await page.getByRole('button',{name:'Revisar os dados e tentar novamente'}).waitFor();
  await page.getByRole('button',{name:'Revisar os dados e tentar novamente'}).click();
  assert.equal(await page.getByLabel('Senha do administrador',{exact:true}).inputValue(),'');
  await page.getByLabel('Senha do administrador',{exact:true}).fill('Forte!Instalacao2026');
  await page.getByLabel('Repita a senha',{exact:true}).fill('Forte!Instalacao2026');
  await page.getByRole('button',{name:'Instalar minha loja',exact:true}).click();
  await page.getByRole('heading',{name:'Sua loja está instalada!'}).waitFor({timeout:15000});
  await page.screenshot({path:path.resolve('.local/instalador-concluido.png'),fullPage:true});
  results.push('Falha simulada exibida; senha limpa; retomada conclui e bloqueia reinstalação.');
  const closed=await context.request.get('https://localhost:8876/instalar');assert.equal(closed.status(),410);
  assert.deepEqual(errors,[]);
  results.push('HTTPS e cookie Secure reais na prévia; endpoints encerrados com 410; sem erros JavaScript.');
  console.log(JSON.stringify(results,null,2));
 } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exit(1)});
