function luminosidade(hex: string) {
  const v = hex.replace('#','').match(/.{2}/g)!.map((s) => parseInt(s,16)/255).map((n) => n<=0.04045 ? n/12.92 : ((n+0.055)/1.055)**2.4);
  return v[0]*0.2126 + v[1]*0.7152 + v[2]*0.0722;
}

export function contraste(a: string, b: string) {
  const x=luminosidade(a),y=luminosidade(b);
  return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);
}

export function corAcessivel(cor: string, escuro: boolean) {
  if (!/^#[0-9a-f]{6}$/i.test(cor)) return escuro ? '#fb923c' : '#b45309';
  let atual=cor;
  for (let i=0;i<30 && contraste(atual,escuro?'#09090b':'#ffffff')<5;i++) {
    const rgb=atual.slice(1).match(/.{2}/g)!.map((v) => Math.round(parseInt(v,16)*0.9 + (escuro?255:0)*0.1));
    atual='#'+rgb.map((v) => v.toString(16).padStart(2,'0')).join('');
  }
  return atual;
}
