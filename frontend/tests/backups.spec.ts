import { test, expect } from '@playwright/test';

for (const largura of [390, 1440]) {
  test(`backup ZIP pode ser selecionado e exige confirmação (${largura}px)`, async ({page}) => {
    await page.setViewportSize({width: largura, height: 1000});
    let restauracoes = 0;
    await page.route('**/api/v1/**', route => {
      const caminho = new URL(route.request().url()).pathname;
      if (caminho.endsWith('/accounts/csrf/')) return route.fulfill({json: {csrfToken: 'teste'}});
      if (caminho.endsWith('/accounts/admin/status/')) return route.fulfill({json: {existe_administrador: true}});
      if (caminho.endsWith('/accounts/admin/auth/me/')) return route.fulfill({json: {id: 99999, nome: 'Teste', is_staff: true, acessos: ['configuracoes', 'backup']}});
      if (caminho.endsWith('/admin/store/config/')) return route.fulfill({json: {nome_empresa: 'Loja teste', tipo_pessoa: 'fisica'}});
      if (caminho.endsWith('/backups/configuracao/')) return route.fulfill({json: {automatico_ativo: true, automatico_frequencia: 'diario', automatico_horario: '03:00:00', automatico_dia_semana: 6, retencao_quantidade: 14, agendador_online: true, fuso_horario: 'America/Sao_Paulo'}});
      if (caminho.endsWith('/backups/restaurar/')) {
        restauracoes++;
        expect(route.request().postDataBuffer()?.includes(Buffer.from('copia.zip'))).toBe(true);
        return route.fulfill({json: {detail: 'Backup restaurado com sucesso.'}});
      }
      return route.fulfill({json: {count: 0, results: [], next: null, previous: null}});
    });
    await page.goto('/admin/configuracoes');
    await page.getByRole('button', {name: 'Backup', exact: true}).click();
    await expect(page.getByText(/Cópia em ZIP dos dados, imagens e anexos/)).toBeVisible();
    await page.getByRole('button', {name: 'Restaurar Backup', exact: true}).click();
    const dialog = page.getByRole('dialog');
    const arquivo = dialog.locator('input[type=file]');
    await expect(arquivo).toHaveAttribute('accept', /\.zip/);
    await arquivo.setInputFiles({name: 'copia.zip', mimeType: 'application/zip', buffer: Buffer.from('ZIP simulado: validação real coberta pelo backend')});
    const restaurar = dialog.getByRole('button', {name: 'Restaurar Backup', exact: true});
    await expect(restaurar).toBeDisabled();
    await dialog.locator('input:not([type=file])').fill('RESTAURAR BACKUP');
    await restaurar.click();
    await expect(dialog.getByText('Backup restaurado com sucesso.')).toBeVisible();
    expect(restauracoes).toBe(1);
  });
}

test('ícones declarados no manifesto existem e possuem as dimensões corretas', async ({request}) => {
  const manifest = await (await request.get('/manifest.json')).json();
  for (const icon of manifest.icons) {
    const resposta = await request.get(icon.src);
    expect(resposta.status()).toBe(200);
    const png = await resposta.body();
    expect(png.subarray(1, 4).toString()).toBe('PNG');
    const [largura, altura] = icon.sizes.split('x').map(Number);
    expect(png.readUInt32BE(16)).toBe(largura);
    expect(png.readUInt32BE(20)).toBe(altura);
  }
});
