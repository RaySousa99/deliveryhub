import type { UsuarioAdmin } from '@/types/api';

export function podeAbrir(me:UsuarioAdmin,path:string) {
  const area=path.split('/')[2];
  if (area==='configuracoes')return true;
  if (area==='configurar-email')return me.acessos?.includes('email')??false;
  return me.acessos?.includes(area==='imprimir'?'pedidos':area)??false;
}

export function paginaInicial(me:UsuarioAdmin) {
  const area=['dashboard','pedidos','produtos','clientes','financeiro','relatorios'].find(a=>me.acessos?.includes(a));
  return area?`/admin/${area}`:'/admin/configuracoes';
}
