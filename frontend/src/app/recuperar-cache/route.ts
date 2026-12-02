export function GET(request: Request) {
  const nonce=request.headers.get('x-nonce') ?? '';
  return new Response(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>Atualizando o sistema</title></head><body><p id="mensagem">Atualizando os arquivos do sistema…</p><script nonce="${nonce}">
(async()=>{
  if('serviceWorker' in navigator){
    const registrations=await navigator.serviceWorker.getRegistrations();
    for(const registration of registrations){
      const worker=registration.active||registration.waiting||registration.installing;
      if(worker&&new URL(worker.scriptURL).origin===location.origin&&['/sw.js','/service-worker.js'].includes(new URL(worker.scriptURL).pathname))await registration.unregister();
    }
  }
  if('caches' in window){
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>key.startsWith('deliveryhub-')||key.startsWith('workbox-')).map(key=>caches.delete(key)));
  }
  location.replace('/');
})().catch(()=>{document.getElementById('mensagem').textContent='Feche esta aba e abra o sistema novamente para carregar os arquivos atualizados.';});
</script></body></html>`,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}
