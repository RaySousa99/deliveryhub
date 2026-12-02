import type { Paginated } from '@/types/api';

export async function paginasPublicas<T>(base: string, caminho: string): Promise<T[]> {
  const itens: T[] = [];
  for (let pagina = 1; ; pagina++) {
    const resposta = await fetch(`${base}${caminho}${caminho.includes('?') ? '&' : '?'}page=${pagina}`, {cache:'no-store', signal:AbortSignal.timeout(8000)});
    if (!resposta.ok) throw new Error('Consulta pública indisponível.');
    const dados = await resposta.json() as Paginated<T>;
    itens.push(...dados.results);
    if (!dados.next) return itens;
  }
}
