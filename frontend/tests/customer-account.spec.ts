import { test, expect, type Page } from '@playwright/test';

// O cenário percorre seis rotas; a primeira execução em next dev compila cada uma.
test.setTimeout(90_000);

const cliente={id:999998,nome:'Cliente de Teste',email:'cliente-com-endereco-longo@example.test',telefone:'11999999999',foto_perfil:null,tema_preferido:'light',boas_vindas_exibido:true,is_staff:false};
const produto={id:9000,nome:'Produto favorito',slug:'favorito-teste',preco:'20.00',preco_atual:'20.00',preco_promocional:null,imagem_principal:null,descricao:'Produto de teste',descricao_curta:'Produto de teste',tempo_preparo_minutos:15,disponivel:true,tem_adicionais:false};
const pedido=(n:number)=>({id:n,numero:String(n).padStart(6,'0'),criado_em:'2026-10-17T15:00:00Z',status:'entregue',tipo_atendimento:'retirada',forma_pagamento_nome:'Dinheiro',subtotal:'20.00',total:'20.00',desconto:'0.00',taxa_entrega:'0.00',troco_para:null,observacao:'',pode_cancelar:false,historico_status:[],itens:[{id:n,nome_produto:'Produto de teste',quantidade:1,preco_unitario:'20.00',subtotal:'20.00',adicionais:[],ingredientes_removidos:[],observacao:''}]});

async function simularConta(page:Page,vazia=false) {
  let autenticado=true;
  let favoritado=!vazia;
  await page.route('**/api/v1/**',async route=>{
    const req=route.request();const url=new URL(req.url());const path=url.pathname;
    if(path.endsWith('/accounts/auth/me/'))return route.fulfill({status:autenticado?200:401,json:autenticado?cliente:{detail:'Sem sessão'}});
    if(path.endsWith('/accounts/auth/logout/')){autenticado=false;return route.fulfill({status:204});}
    if(path.endsWith('/accounts/auth/refresh/'))return route.fulfill({status:401,json:{detail:'Sem sessão'}});
    if(path.endsWith('/favoritos/toggle/')){favoritado=!favoritado;return route.fulfill({json:{favoritado}});}
    if(path.endsWith('/favoritos/'))return route.fulfill({json:favoritado?[{id:1,produto,criado_em:'2026-10-17T15:00:00Z'}]:[]});
    if(path.endsWith('/enderecos/'))return route.fulfill({json:{count:0,next:null,previous:null,results:[]}});
    if(path.endsWith('/pedidos/')){
      const pagina=Number(url.searchParams.get('page')||1);
      return route.fulfill({json:{count:vazia?0:21,next:!vazia&&pagina===1?'http://localhost/api/v1/pedidos/?page=2':null,previous:pagina===2?'http://localhost/api/v1/pedidos/?page=1':null,results:vazia?[]:pagina===1?Array.from({length:20},(_,i)=>pedido(21-i)):[pedido(1)]}});
    }
    if(/\/pedidos\/\d+\/$/.test(path))return route.fulfill({json:pedido(Number(path.split('/').filter(Boolean).at(-1)))});
    if(req.method()!=='GET')return route.fulfill({status:400,json:{detail:'Escrita não prevista no teste'}});
    return route.continue();
  });
}

for(const largura of [320,390,1440]){
  test(`conta restaura menus, favoritos, configurações e pedidos em ${largura}px`,async ({page},testInfo)=>{
    await page.setViewportSize({width:largura,height:900});
    await simularConta(page);
    const erros:string[]=[];page.on('pageerror',e=>erros.push(e.message));
    await page.goto('/conta');
    const menu=page.getByRole('navigation',{name:'Menu da conta',exact:true});
    for(const nome of ['Visão geral','Meus pedidos','Endereços','Favoritos','Configurações','Segurança'])await expect(menu.getByRole('link',{name:nome,exact:true})).toBeVisible();
    await expect(page.getByTestId('account-content').getByRole('link',{name:'Pedidos 21'})).toBeVisible();
    const caixa=await page.getByTestId('account-shell').boundingBox();expect(caixa!.width).toBeLessThanOrEqual(Math.min(largura,1152));
    await page.screenshot({path:testInfo.outputPath('conta.png')});
    await menu.getByRole('link',{name:'Favoritos',exact:true}).click();
    await expect(menu.getByRole('link',{name:'Favoritos',exact:true})).toHaveAttribute('aria-current','page');
    await expect(page.getByTestId('account-content').getByText('Produto favorito',{exact:true})).toBeVisible();
    const cartao=page.locator('#produto-favorito-teste');
    const limites=await cartao.boundingBox();
    const botao=await cartao.getByRole('button',{name:/^(Adicionar|Loja fechada)$/}).boundingBox();
    expect(botao!.x+botao!.width).toBeLessThanOrEqual(limites!.x+limites!.width);
    await page.screenshot({path:testInfo.outputPath('favoritos.png')});
    await page.getByRole('button',{name:'Remover dos favoritos',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Nenhum favorito ainda'})).toBeVisible();
    await menu.getByRole('link',{name:'Configurações',exact:true}).click();
    await expect(page.getByLabel('Nome completo',{exact:true})).toHaveValue(cliente.nome);
    await expect(page.getByRole('button',{name:'Escuro',exact:true})).toBeVisible();
    await menu.getByRole('link',{name:'Segurança',exact:true}).click();
    await expect(page.getByLabel('Senha atual',{exact:true})).toBeVisible();
    await menu.getByRole('link',{name:'Endereços',exact:true}).click();
    await expect(page.getByRole('button',{name:'Novo endereço',exact:true})).toBeVisible();
    await menu.getByRole('link',{name:'Meus pedidos',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Pedido Nº 000021',exact:true})).toBeVisible();
    await page.getByRole('button',{name:'Próxima',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Pedido Nº 000001',exact:true})).toBeVisible();
    await page.evaluate(()=>scrollTo(0,0));
    await page.screenshot({path:testInfo.outputPath('pedidos.png')});
    await page.getByRole('link',{name:'Ver detalhes',exact:true}).click();
    await expect(page).toHaveURL(/\/conta\/pedidos\/000001/,{timeout:30_000});
    await expect(page.getByRole('heading',{name:'Pedido Nº 000001',exact:true})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)).toBe(false);
    expect(erros).toEqual([]);
    await page.getByRole('button',{name:'Sair da conta',exact:true}).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByTestId('account-content')).toHaveCount(0);
  });
}

test('conta recém-criada mantém atalhos e estados vazios',async ({page})=>{
  await simularConta(page,true);await page.goto('/conta');
  await expect(page.getByText('Você ainda não fez nenhum pedido.',{exact:true})).toBeVisible();
  await page.getByRole('navigation',{name:'Menu da conta',exact:true}).getByRole('link',{name:'Meus pedidos',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Nenhum pedido ainda'})).toBeVisible();
  await expect(page.getByRole('link',{name:'Ver cardápio',exact:true})).toBeVisible();
});

test('área da conta redireciona visitante sem sessão ao login',async ({page})=>{
  await page.goto('/conta/favoritos');
  await expect(page).toHaveURL(/\/login$/,{timeout:30_000});
  await expect(page.getByRole('navigation',{name:'Menu da conta',exact:true})).toHaveCount(0);
});
