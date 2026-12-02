import { test, expect } from '@playwright/test';

test.setTimeout(90_000);

for (const largura of [390, 1440]) {
  test(`checkout logado calcula frete com centavos e finaliza entrega em ${largura}px`, async ({page}) => {
    await page.setViewportSize({width: largura, height: 900});
    await page.addInitScript(() => {
      localStorage.setItem('deliveryhub-cart', JSON.stringify({state: {items: [{chave: 'item-teste', produtoId: 999999, nome: 'Produto teste', precoUnitario: 19.90, quantidade: 3, adicionais: [], ingredientesRemovidosIds: [], observacao: ''}]}, version: 0}));
    });
    const cotacoes: {subtotal: unknown; endereco: {numero: string}}[] = [];
    let enviado: Record<string, unknown> | null = null;
    let subtotalCupom: unknown;
    const pedido = {id: 999999, numero: '000999', criado_em: '2026-10-17T15:00:00Z', status: 'entregue', tipo_atendimento: 'delivery', forma_pagamento_nome: 'Dinheiro', subtotal: '59.70', taxa_entrega: '7.50', desconto: '0.00', total: '67.20', itens: [], historico_status: [], pode_cancelar: false};
    await page.route('**/api/v1/**', async route => {
      const caminho = new URL(route.request().url()).pathname;
      if (caminho.endsWith('/accounts/auth/me/')) return route.fulfill({json: {id: 999999, nome: 'Cliente teste', email: 'cliente@example.test', telefone: '11999999999', boas_vindas_exibido: true}});
      if (caminho.endsWith('/accounts/csrf/')) return route.fulfill({json: {csrfToken: 'token-teste'}});
      if (caminho.endsWith('/configuracao/')) return route.fulfill({json: caminho.includes('/entrega/') ? {ativa: true, disponivel: true, taxa_entrega: '7.50', pedido_minimo: '0.00', tempo_estimado_minutos: 40} : {nome_empresa: 'Loja teste', tema_padrao: 'claro', aberta_agora: true, funcionamento: {aberta: true, dia_semana: 5, proxima_abertura: null}}});
      if (caminho.includes('/entrega/cep/')) return route.fulfill({json: {logradouro: 'Praça da Sé', bairro: 'Sé', cidade: 'São Paulo', estado: 'SP'}});
      if (caminho.endsWith('/entrega/cotar/')) {
        const dados = route.request().postDataJSON(); cotacoes.push(dados);
        // A falha original é reproduzida se o navegador enviar o resíduo de ponto flutuante.
        if (dados.subtotal !== '59.70') return route.fulfill({status: 400, json: {subtotal: ['Certifique-se de que não haja mais de 10 dígitos no total.']}});
        return route.fulfill({json: {taxa_entrega: '7.50', pedido_minimo: '0.00', area_id: 1}});
      }
      if (caminho.endsWith('/formas-pagamento/')) return route.fulfill({json: {results: [{id: 1, tipo: 'dinheiro', nome_exibicao: 'Dinheiro', ativo: true}]}});
      if (caminho.endsWith('/cupons/validar/')) {
        subtotalCupom = route.request().postDataJSON().subtotal;
        if (subtotalCupom !== '59.70') return route.fulfill({status: 400, json: {subtotal: ['Certifique-se de que não haja mais de 10 dígitos no total.']}});
        return route.fulfill({json: {codigo: 'TESTE', tipo_desconto: 'valor_fixo', desconto: '0.00'}});
      }
      if (caminho.endsWith('/pedidos/') && route.request().method() === 'POST') {
        enviado = route.request().postDataJSON();
        return route.fulfill({status: 201, json: pedido});
      }
      if (caminho.endsWith('/pedidos/000999/')) return route.fulfill({json: pedido});
      return route.fulfill({json: {count: 0, next: null, previous: null, results: []}});
    });
    const erros: string[] = []; page.on('pageerror', erro => erros.push(erro.message));
    await page.goto('/checkout');
    const configuracao = page.waitForResponse(resposta => resposta.url().endsWith('/api/v1/configuracao/'), {timeout: 30_000});
    await page.getByPlaceholder('CEP', {exact: true}).fill('01001000');
    await expect(page.getByPlaceholder('Rua', {exact: true})).toHaveValue('Praça da Sé');
    for (const numero of ['1', '12345', '12A', 'S/N']) {
      const cotacao = page.waitForResponse(resposta => resposta.url().endsWith('/entrega/cotar/'));
      await page.getByRole('textbox', {name: 'Número do endereço', exact: true}).fill(numero);
      expect((await cotacao).status()).toBe(200);
    }
    await configuracao;
    await page.getByRole('button', {name: 'Dinheiro', exact: true}).click();
    await page.getByRole('button', {name: 'Não', exact: true}).click();
    await page.getByPlaceholder('Cupom de desconto', {exact: true}).fill('TESTE');
    await page.getByRole('button', {name: 'Aplicar', exact: true}).click();
    await expect(page.getByText('Cupom TESTE aplicado', {exact: true})).toBeVisible();
    expect(subtotalCupom).toBe('59.70');
    await expect(page.getByText(/Certifique-se de que não haja mais de 10 dígitos/)).toHaveCount(0);
    expect(cotacoes.length).toBeGreaterThanOrEqual(4);
    expect(cotacoes.every(cotacao => cotacao.subtotal === '59.70')).toBe(true);
    await page.getByRole('button', {name: /^Finalizar Pedido/}).filter({visible: true}).click();
    await expect(page).toHaveURL(/\/pedido\/000999$/, {timeout: 30_000});
    await expect(page.getByRole('heading', {name: 'Pedido realizado com sucesso!', exact: true})).toBeVisible();
    expect(enviado).toMatchObject({tipo_atendimento: 'delivery', endereco: {numero: 'S/N'}, itens: [{produto_id: 999999, quantidade: 3}]});
    expect(erros).toEqual([]);
  });
}
