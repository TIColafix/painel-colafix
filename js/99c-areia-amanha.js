/* Painel Colafix · 99c-areia-amanha.js — 14/12/2026. Pedido: "conseguimos uma nova aba no login do Fernando? para ele ver o que vai
   ser feito no outro dia na linha 1 e 2 com a quantidade de areia que vai" + "tem que ser didático que nem os silos".
   Aba "Areia de amanhã" (tela areiaamanha). 14/12: "o do Fernando por enquanto não vai ter os abastecimentos, hoje ele usa só o silo" →
   a aba saiu da Frota e fica junto dos silos: no Celular dos silos (módulo silocel, ao lado de Receber) e no módulo Silos.
   Só lê, não grava nada. Conta:
   - ordens abertas da Linha 1 e da Linha 2 marcadas para o dia (a mesma data do Calendário: ateIni), quantidade que falta
     (total − entregue) × "Kg de areia por saco" do cadastro de Itens (kgAreia; item marcado "não leva areia" conta 0);
   - o silo de areia de cada linha (Ajustes → Silos de cada linha: siloConsumoAreia, pode ser dividido em %), o nível de agora
     (saldoPorSilo), o que ainda sai hoje e o que sai no dia escolhido → quanto sobra (ou falta) no silo.
   Dia padrão: amanhã; se amanhã for sábado/domingo/feriado sem nada programado, o próximo dia com produção (até 7 dias). */
"use strict";
S.ar={dia:null};
const AR_COR='#C29A5B', AR_ESC='#8A6A35';
function arLinhas(){ const L=linhasOrd(); const xs=L.filter(l=>/^linha\s*0?[12]\b/i.test(String(l).trim())); return xs.length?xs:L.slice(0,2); }
function arOrdensDia(l,d){ return (S.ordens||[]).filter(o=>o.linha===l&&o.status==='aberta'&&ateIni(o)===d)
  .sort((a,b)=>((+a.seq||1e9)-(+b.seq||1e9))||String(a.num).localeCompare(String(b.num),'pt-BR',{numeric:true})); }
function arKg(o){ const cod=codigoDe(o), it=itemDe(cod); if(it&&it.semAreia) return {kg:0,sem:false,nao:true}; const kg=kgAreia(cod); return {kg,sem:!(kg>0),nao:false}; }
function arLinhaDia(l,d){ const usa=usaAreiaFab(l); const os=arOrdensDia(l,d).map(o=>{ const q=Math.max(0,(+o.total||0)-entregueDe(o)), k=arKg(o); return {o,q,kg:k.kg,sem:usa&&k.sem,nao:k.nao||!usa,t:usa?q*k.kg/1000:0}; }).filter(x=>x.q>0);
  return {l,usa,os,t:os.reduce((a,x)=>a+x.t,0),sacos:os.reduce((a,x)=>a+x.q,0),semKg:os.filter(x=>x.sem)}; }
function arTemProd(d){ return arLinhas().some(l=>arOrdensDia(l,d).some(o=>(+o.total||0)-entregueDe(o)>0)); }
function arPadrao(){ const h=hojeStr(); let d=addDias(h,1);
  for(let i=0;i<7;i++){ const w=new Date(d+'T12:00:00').getDay(), fer=typeof feriadoDe==='function'&&feriadoDe(d); if(!((w===0||w===6||fer)&&!arTemProd(d))) return d; d=addDias(d,1); }
  return addDias(h,1); }
function arDiaNome(d){ const h=hojeStr(); const dd=new Date(d+'T12:00:00'); const sem=dd.toLocaleDateString('pt-BR',{weekday:'long'});
  const rel=d===h?'hoje':d===addDias(h,1)?'amanhã':d===addDias(h,2)?'depois de amanhã':''; return {rel,sem,txt:(rel?rel+', ':'')+sem+', '+dm(d)}; }
const arT=t=>f1(Math.round(t*10)/10);
const arN=n=>Math.round(n).toLocaleString('pt-BR');
/* silo desenhado como nas telas dos silos: o que fica (cheio) e, por cima, listrado, o que vai sair */
function arTanque(pAgora,pDepois,cor){ const id='arh'+Math.random().toString(36).slice(2,7);
  return `<svg width="104" height="216" viewBox="0 0 72 150" aria-hidden="true"><defs><pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="${AR_COR}" opacity=".28"/><rect width="2.6" height="6" fill="${AR_COR}"/></pattern></defs>
    <path d="M12 104 L9 150 M60 104 L63 150" fill="none" stroke="var(--leg)" stroke-width="2"/>
    <path d="M6 12 Q6 4 14 4 H58 Q66 4 66 12 V108 L44 134 H28 L6 108 Z" fill="var(--tank)"/>
    ${pAgora>0?`<path d="${fillPath(pAgora)}" fill="url(#${id})"/>`:''}${pDepois>0?`<path d="${fillPath(pDepois)}" fill="${cor}"/>`:''}
    <path d="M6 12 Q6 4 14 4 H58 Q66 4 66 12 V108 L44 134 H28 L6 108 Z" fill="none" stroke="var(--tank-line)" stroke-width="1.5" stroke-linejoin="round"/></svg>`; }
function arSilos(d,linhasDia,linhasHoje){ const sal=saldoPorSilo(), por={}, semSilo=[];
  const soma=(ld,k)=>ld.forEach(x=>{ if(!x.usa||!(x.t>0)) return; const ss=smSilos('siloConsumoAreia',x.l); if(!ss.length){ if(k==='dia') semSilo.push(x.l); return; }
    ss.forEach(s=>{ const o=por[s.sid]||(por[s.sid]={sid:s.sid,dia:0,hoje:0,linhas:new Set()}); o[k]+=x.t*(+s.pct||0)/100; o.linhas.add(x.l); }); });
  soma(linhasDia,'dia'); if(linhasHoje) soma(linhasHoje,'hoje');
  arLinhas().forEach(l=>smSilos('siloConsumoAreia',l).forEach(s=>{ if(!por[s.sid]) por[s.sid]={sid:s.sid,dia:0,hoje:0,linhas:new Set([l])}; else por[s.sid].linhas.add(l); }));
  return {lista:Object.values(por).map(o=>{ const s=(S.cfg.silos||[]).find(x=>x.id===o.sid)||{id:o.sid,nome:o.sid,cap:0}, u=sal[o.sid]; return Object.assign(o,{s,u,agora:u?u.q:null}); }),semSilo:[...new Set(semSilo)]}; }
function arSiloCard(x,d,ehHoje){ const {s,u}=x, cap=+s.cap||0, nome=arDiaNome(d).rel||dm(d);
  const lin=[...x.linhas].join(' e ');
  if(!u) return `<div class="ar-sil"><div class="ar-tk">${arTanque(0,0,'var(--ok)')}</div><div class="ar-sc"><h3>${esc(s.nome)} <small>${esc(lin)}</small></h3>
    <p class="ar-avi">Este silo ainda não tem medição, então não dá para saber se a areia é suficiente.</p>
    <div class="ar-eq"><div class="ar-q"><span>${ehHoje?'Hoje':'No dia'} vai sair</span><b class="num">${arT(x.dia+x.hoje)} t</b></div></div></div></div>`;
  const sobra=x.agora-x.hoje-x.dia, p0=cap?x.agora/cap:0, p1=cap?Math.max(0,sobra)/cap:0, nv=nivel(cap?Math.max(0,sobra)/cap:0);
  const quando=dia(u.em)==='Hoje'?'hoje '+hora(u.em):dia(u.em).toLowerCase()+' '+hora(u.em);
  const passo=(rot,v,cls,sinal)=>`<div class="ar-q ${cls||''}"><span>${rot}</span><b class="num">${sinal||''}${arT(v)} t</b></div>`;
  const fim=sobra<0?`<div class="ar-res crit"><b>Falta ${arT(-sobra)} t</b><span>A areia do silo não dá. Precisa chegar areia ${ehHoje?'ainda hoje':'antes de '+esc(nome)}.</span></div>`
    :`<div class="ar-res ${nv.c}"><b>Sobram ${arT(sobra)} t</b><span>${cap?f1(Math.min(9.99,sobra/cap)*100)+'% do silo · '+nv.n.toLowerCase():''}${nv.c!=='ok'?' — bom programar areia':''}</span></div>`;
  return `<div class="ar-sil"><div class="ar-tk">${arTanque(p0,p1,nv.fill)}<small class="num">de ${cap} t</small></div>
    <div class="ar-sc"><h3>${esc(s.nome)} <small>${esc(lin)}</small></h3>
    <div class="ar-eq">${passo('No silo agora',x.agora,'')}${ehHoje?'':passo('Ainda sai hoje',x.hoje,'menos','− ')}${passo(ehHoje?'Sai hoje':'Sai '+esc(nome),x.dia,'menos','− ')}${fim}</div>
    <small class="ar-quando">${u.origem==='consumo'||u.origem==='estorno'?'⚙️ nível automático':'📏 medido'} ${esc(quando)}</small></div></div>`; }
function arLinhaCard(x,max){ const nome=esc(x.l);
  if(!x.usa) return `<section class="card ar-lin"><header><h2>${nome}</h2><span class="ar-lt">não usa areia</span></header></section>`;
  if(!x.os.length) return `<section class="card ar-lin"><header><h2>${nome}</h2><span class="ar-lt num">0 t</span></header><div class="ar-vz">Nada programado para esta linha neste dia.</div></section>`;
  const mx=Math.max(...x.os.map(r=>r.t),0.001);
  return `<section class="card ar-lin"><header><h2>${nome}</h2><span class="ar-lt"><b class="num">${arT(x.t)} t</b> de areia</span></header>
    <div class="ar-lsub num">${x.os.length} ${x.os.length===1?'ordem':'ordens'} · ${arN(x.sacos)} sacos</div>
    <table class="ar-tb"><thead><tr><th>Ordem</th><th>Produto</th><th class="r">Sacos</th><th class="r">Areia por saco</th><th class="r">Areia</th></tr></thead><tbody>
    ${x.os.map(r=>`<tr class="${r.sem?'sem':''}"><td class="num">${esc(r.o.num||'')}</td><td>${esc(r.o.produto||'')}</td><td class="r num">${arN(r.q)}</td>
      <td class="r num">${r.nao?'não leva':r.sem?'<span class="ar-falta">sem cadastro</span>':f1(r.kg)+' kg'}</td>
      <td class="r"><span class="ar-bar"><i style="width:${(r.t/mx*100).toFixed(1)}%"></i></span><b class="num">${r.sem?'?':arT(r.t)+' t'}</b></td></tr>`).join('')}</tbody></table>
    ${x.semKg.length?`<p class="ar-avi">${x.semKg.length} ${x.semKg.length===1?'produto está':'produtos estão'} sem "Kg de areia por saco" no cadastro de Itens e não entra${x.semKg.length===1?'':'m'} na conta.</p>`:''}</section>`; }
/* quem não carrega a produção (o Fernando só tem a Frota) lê o mínimo, e só quando abre esta aba: ordens abertas, itens e os
   apontamentos dos últimos 2 dias (para o que já foi feito hoje não contar de novo) */
function arAssina(){ try{ if(!S.db||!S.acs||!S.acs.pronto||leitPrecisa('prod')) return; const db=S.db;
    if(!_leit.arOrd){ _leit.arOrd=true; assinarQ(()=>db.collection('ordens').where('status','==','aberta').limit(1000),'_ordA'); }
    if(!_leit.arIt){ _leit.arIt=true; assinarQ(()=>db.collection('itens').limit(1000),'itens'); }
    if(!_leit.arEnt){ _leit.arEnt=true; const desde=new Date(Date.now()-2*864e5).toISOString(); assinarQ(()=>db.collection('entregas').where('em','>=',desde).orderBy('em','desc').limit(500),'_entViva'); } }catch(e){ console.warn('[areia]',e); } }
function vAreia(){ arAssina(); const h=hojeStr(); if(!S.ar.dia) S.ar.dia=arPadrao(); const d=S.ar.dia, ehHoje=d===h, nm=arDiaNome(d), L=arLinhas();
  const ld=L.map(l=>arLinhaDia(l,d)), lh=!ehHoje&&d>h?L.map(l=>arLinhaDia(l,h)):null;
  const tot=ld.reduce((a,x)=>a+x.t,0), sil=arSilos(d,ld,lh), max=Math.max(...ld.map(x=>x.t),0.001);
  const carregou=!!(S._ordA||(S.ordens||[]).length);
  const chip=(v,rot)=>`<button class="chip" data-act="ar-dia" data-v="${v}" aria-pressed="${d===v}">${rot}</button>`;
  const titulo=nm.rel?nm.rel.charAt(0).toUpperCase()+nm.rel.slice(1):dm(d);
  return `<div class="head"><div><div class="eyebrow">SILOS · AREIA</div><h1>Areia ${ehHoje?'de hoje':nm.rel==='amanhã'?'de amanhã':'do dia'}</h1>
      <div class="sub">O que a ${esc(L.join(' e a '))} vão produzir e quanta areia isso gasta. Só consulta: vem da programação e do cadastro dos itens.</div></div></div>
    <section class="card ar-dias"><button class="btn sec" data-act="ar-mv" data-v="-1" aria-label="Dia anterior">‹</button>
      <span class="ar-dt"><b>${esc(titulo)}</b> <span class="num">${esc(nm.sem)}, ${dm(d)}</span></span><button class="btn sec" data-act="ar-mv" data-v="1" aria-label="Próximo dia">›</button>
      <span class="ar-chips">${chip(h,'Hoje')}${chip(addDias(h,1),'Amanhã')}${chip(addDias(h,2),'Depois de amanhã')}</span></section>
    ${carregou?'':`<div class="banner">A programação ainda está carregando…</div>`}
    <section class="card ar-hero"><div class="ar-big"><span class="ar-ic" aria-hidden="true">${arMonte()}</span><div><b class="num">${arT(tot)} t</b><span>de areia ${ehHoje?'hoje':esc(nm.rel||'em '+dm(d))} na ${esc(L.join(' e na '))}</span></div></div>
      <div class="ar-hl">${ld.map(x=>`<div class="ar-hr"><span>${esc(x.l)}</span><span class="ar-bar g"><i style="width:${(x.t/max*100).toFixed(1)}%"></i></span><b class="num">${x.usa?arT(x.t)+' t':'—'}</b><small class="num">${x.os.length} ${x.os.length===1?'ordem':'ordens'}</small></div>`).join('')}</div></section>
    <div class="ar-lins">${ld.map(x=>arLinhaCard(x,max)).join('')}</div>
    ${sil.lista.length?`<section class="card ar-silos"><h2>O silo dá conta?</h2><div class="ar-leg"><span><i class="lis"></i>vai sair</span><span><i class="che"></i>fica no silo</span></div>
      <div class="ar-sils">${sil.lista.map(x=>arSiloCard(x,d,ehHoje)).join('')}</div></section>`:''}
    ${sil.semSilo.length?`<div class="banner">${esc(sil.semSilo.join(' e '))}: sem silo de areia marcado em Ajustes → Silos de cada linha, então não entra na conta do silo.</div>`:''}`; }
/* 14/12 15h22 (foto do celular do Fernando no Meu painel: "tem que ficar o mais fácil possível, é um senhor de idade; fica aqui o atalho
   para a areia, e a informação de que material e quanto tem que aparecer primeiro"): no Meu painel de quem vê a areia (e não é a
   administradora), logo abaixo do "Boa tarde", um quadro grande: o dia, os materiais de cada linha com os sacos e a areia, o total e se o
   silo dá conta; tocar abre a Areia de amanhã. */
function arHome(){ arAssina(); if(!(S._ordA||(S.ordens||[]).length)) return `<section class="card arh"><div class="arh-t"><b>Areia de amanhã</b></div><p class="arh-vz">Carregando a programação…</p></section>`;
  const h=hojeStr(), d=arPadrao(), nm=arDiaNome(d), L=arLinhas(), ld=L.map(l=>arLinhaDia(l,d)), lh=L.map(l=>arLinhaDia(l,h)), tot=ld.reduce((a,x)=>a+x.t,0);
  const sil=arSilos(d,ld,lh).lista.filter(x=>x.u), sobra=sil.length?sil.reduce((a,x)=>a+x.agora-x.hoje-x.dia,0):null;
  const quando=nm.rel?nm.rel.charAt(0).toUpperCase()+nm.rel.slice(1):dm(d);
  const linha=x=>`<div class="arh-l"><h3>${esc(x.l)}</h3>${x.os.length?x.os.map(r=>`<div class="arh-i"><span class="arh-p">${esc(String(r.o.produto||'').replace(/^[A-Z]{1,4}\d{3,6}\s*[-—]\s*/,''))}</span><span class="arh-q num">${arN(r.q)} <small>${esc(cpsUn(r.o))}</small></span><b class="num">${r.sem?'?':arT(r.t)+' t'}</b></div>`).join(''):'<p class="arh-vz">Nada para produzir.</p>'}</div>`;
  return `<button type="button" class="card arh" data-go="areiaamanha"><div class="arh-t"><span class="arh-ic" aria-hidden="true">${arMonte()}</span><div><b>Areia ${esc(nm.rel==='amanhã'?'de amanhã':nm.rel==='hoje'?'de hoje':'para '+nm.sem)}</b><span>${esc(quando)} · ${esc(nm.sem)}, ${esc(dm(d))}</span></div></div>
    ${ld.map(linha).join('')}
    <div class="arh-tot"><span>Total de areia</span><b class="num">${arT(tot)} t</b></div>
    ${sobra==null?'':sobra<0?`<div class="arh-s crit">Falta <b>${arT(-sobra)} t</b> no silo</div>`:`<div class="arh-s ok">O silo dá conta: sobram <b>${arT(sobra)} t</b></div>`}
    <span class="arh-ver">Ver tudo da areia ›</span></button>`; }
{ const _vp=vPainel; vPainel=function(){ const h=_vp.apply(this,arguments); try{ if(S.acs&&!S.acs.dono&&viewOk('areiaamanha')){ let c=arHome(); try{ if(cpsSimples()&&viewOk('silosver')) c+=cpsSilos(); }catch(e){ console.warn('[cps] silos',e); } try{ if(cpsSimples()&&viewOk('calendario')) c+=cpsHome(); }catch(e){ console.warn('[cps] meu painel',e); } const i=h.indexOf('<section'); return i<0?h+c:h.slice(0,i)+c+h.slice(i); } }catch(e){ console.warn('[areia] meu painel',e); } return h; }; }
document.head.insertAdjacentHTML('beforeend',`<style id="arh-css">
.arh{display:flex;flex-direction:column;gap:12px;width:100%;text-align:left;font:inherit;color:inherit;cursor:pointer;padding:20px;border:2px solid #E7D6B5;background:#FFFCF6;margin-bottom:16px}
.arh-t{display:flex;align-items:center;gap:14px}.arh-ic{width:60px;height:46px;border-radius:12px;background:#F6EEDF;display:grid;place-items:center;flex:none}.arh-t b{display:block;font-size:24px;color:${AR_ESC}}.arh-t span{font-size:16px;color:var(--muted)}
.arh-l h3{margin:6px 0 4px;font-size:18px}.arh-i{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:12px;align-items:baseline;padding:8px 0;border-bottom:1px solid var(--line);font-size:18px}
.arh-p{font-weight:600}.arh-q{white-space:nowrap}.arh-q small{font-size:13px;color:var(--muted)}.arh-i b{font-size:20px;color:${AR_ESC};white-space:nowrap}
.arh-tot{display:flex;justify-content:space-between;align-items:baseline;font-size:18px;padding-top:4px}.arh-tot b{font-size:30px;color:${AR_ESC}}
.arh-s{border-radius:12px;padding:12px 14px;font-size:18px}.arh-s.ok{background:var(--ok-bg,#E6F2EA);color:var(--ok-ink)}.arh-s.crit{background:var(--crit-bg,#F8E1DE);color:var(--crit-ink)}
.arh-ver{align-self:flex-end;font-weight:700;font-size:17px;color:var(--teal-strong,#163c52)}.arh-vz{margin:4px 0;color:var(--muted);font-size:16px}
@media (max-width:520px){ .arh-i{grid-template-columns:1fr auto;font-size:17px} .arh-i .arh-q{grid-column:1;grid-row:2;font-size:17px;font-weight:700} .arh-i b{grid-row:1/span 2;grid-column:2;align-self:center} }
</style>`);
function arMonte(){ return `<svg width="58" height="40" viewBox="0 0 58 40"><path d="M2 38 Q14 8 29 6 Q44 8 56 38 Z" fill="${AR_COR}"/><path d="M10 38 Q18 20 29 16" fill="none" stroke="${AR_ESC}" stroke-width="1.6" stroke-linecap="round" opacity=".5"/><circle cx="20" cy="30" r="1.2" fill="${AR_ESC}"/><circle cx="33" cy="24" r="1.2" fill="${AR_ESC}"/><circle cx="40" cy="32" r="1.2" fill="${AR_ESC}"/><circle cx="27" cy="34" r="1.2" fill="${AR_ESC}"/></svg>`; }
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act="ar-dia"],[data-act="ar-mv"]'); if(!b) return; ev.preventDefault();
  if(b.dataset.act==='ar-dia') S.ar.dia=b.dataset.v; else S.ar.dia=addDias(S.ar.dia||arPadrao(),+b.dataset.v); render(); });
document.head.insertAdjacentHTML('beforeend',`<style id="ar-css">
.ar-dias{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 16px}.ar-dias .btn{height:40px;padding:0 14px}
.ar-dt{font-size:17px;min-width:230px;text-align:center}.ar-dt b{font-size:19px;margin-right:6px}.ar-chips{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap}
.ar-hero{display:grid;grid-template-columns:minmax(260px,auto) 1fr;gap:28px;align-items:center;padding:22px 24px}
.ar-big{display:flex;align-items:center;gap:16px}.ar-big b{display:block;font-size:46px;line-height:1;color:${AR_ESC};font-weight:800}.ar-big span{display:block;color:var(--muted);font-size:15px;margin-top:6px;max-width:260px}
.ar-hl{display:grid;gap:12px}.ar-hr{display:grid;grid-template-columns:84px 1fr 72px 70px;align-items:center;gap:12px;font-size:15px}.ar-hr>span:first-child{font-weight:700}.ar-hr b{text-align:right;font-size:18px}.ar-hr small{color:var(--muted)}
.ar-bar{display:inline-block;height:10px;border-radius:5px;background:var(--line);overflow:hidden;vertical-align:middle}.ar-bar i{display:block;height:100%;background:${AR_COR};border-radius:5px}.ar-bar.g{height:16px;border-radius:8px;width:100%}
.ar-silos h2,.ar-lin h2{font-size:17px;margin:0}.ar-leg{display:flex;gap:16px;font-size:13px;color:var(--muted);margin:6px 0 10px}.ar-leg i{display:inline-block;width:14px;height:14px;border-radius:3px;vertical-align:-2px;margin-right:6px}
.ar-leg .lis{background:repeating-linear-gradient(45deg,${AR_COR} 0 3px,rgba(194,154,91,.3) 3px 6px)}.ar-leg .che{background:var(--ok)}
.ar-sils{display:grid;grid-template-columns:repeat(auto-fit,minmax(420px,1fr));gap:16px}
.ar-sil{display:flex;gap:22px;align-items:center;border:1px solid var(--line);border-radius:12px;padding:16px 20px;background:var(--surface)}
.ar-tk{display:flex;flex-direction:column;align-items:center;gap:4px}.ar-tk small{color:var(--muted)}.ar-sc{flex:1;min-width:0}.ar-sc h3{margin:0 0 10px;font-size:18px}.ar-sc h3 small{font-weight:500;color:var(--muted);font-size:13px;margin-left:6px}
.ar-eq{display:grid;gap:6px}.ar-q{display:flex;justify-content:space-between;align-items:baseline;font-size:15px;padding:6px 0;border-bottom:1px dashed var(--line)}.ar-q b{font-size:20px}.ar-q.menos b{color:${AR_ESC}}
.ar-res{display:grid;gap:2px;margin-top:6px;padding:10px 12px;border-radius:10px}.ar-res b{font-size:22px}.ar-res span{font-size:13px}
.ar-res.ok{background:var(--ok-bg,#E6F2EA);color:var(--ok-ink)}.ar-res.warn{background:var(--warn-bg,#FBF0DA);color:var(--warn-ink)}.ar-res.crit{background:var(--crit-bg,#F8E1DE);color:var(--crit-ink)}
.ar-quando{display:block;margin-top:8px;color:var(--muted);font-size:12px}
.ar-lins{display:grid;grid-template-columns:repeat(auto-fit,minmax(460px,1fr));gap:16px}
.ar-lin header{display:flex;justify-content:space-between;align-items:baseline;gap:10px}.ar-lt{color:var(--muted)}.ar-lt b{font-size:22px;color:${AR_ESC}}.ar-lsub{color:var(--muted);font-size:13px;margin:2px 0 10px}
.ar-tb{width:100%;border-collapse:collapse;font-size:14px}.ar-tb th{font-size:12px;color:var(--muted);text-align:left;font-weight:600;padding:6px 6px;border-bottom:1px solid var(--line)}.ar-tb td{padding:8px 6px;border-bottom:1px solid var(--line);vertical-align:middle}
.ar-tb .r{text-align:right;white-space:nowrap}.ar-tb td.r .ar-bar{width:56px;margin-right:8px}.ar-tb tr.sem td{background:rgba(214,69,69,.05)}.ar-falta{color:var(--crit-ink);font-weight:600}
.ar-vz{color:var(--muted);padding:18px 0 6px}.ar-avi{color:var(--warn-ink);font-size:13px;margin:10px 0 0}
@media (max-width:760px){ .ar-dt{min-width:0;flex:1;font-size:14px;text-align:left}.ar-dt b{font-size:17px;display:block} .ar-hero{grid-template-columns:1fr} .ar-sils,.ar-lins{grid-template-columns:1fr} .ar-sil{flex-direction:column;align-items:stretch} .ar-tk{align-self:center} .ar-hr{grid-template-columns:70px 1fr 64px} .ar-hr small{display:none} .ar-chips{margin-left:0} .ar-tb td:nth-child(4),.ar-tb th:nth-child(4){display:none} }
</style>`);
VIEWS.areiaamanha={nome:'Areia de amanhã',ic:'silo',mob:'Areia'}; CRUMB.areiaamanha='Areia de amanhã';
S.extViews=S.extViews||{}; S.extViews.areiaamanha=vAreia;
/* 14/12 15h11 (foto do acesso do Fernando: cargo "Silos e calendário (só consulta)" = módulos silosver + cal): a aba também fica em "Nível dos silos" */
['silocel','silos','silosver'].forEach(id=>{ const m=MODS.find(x=>x.id===id); if(m&&!m.views.includes('areiaamanha')) m.views.push('areiaamanha'); });
{ const _vo=viewOk; viewOk=function(v){ if(v==='areiaamanha'){ try{ const p=acsP(); if(p&&!p.tudo&&['silocel','silos','silosver'].some(m=>(p.mods||[]).includes(m))) return true; }catch(e){} } return _vo.apply(this,arguments); }; }
{ const _md=modDe; modDe=function(v){ if(v==='areiaamanha'){ try{ const p=acsP(); if(p&&!p.tudo&&!(p.mods||[]).includes('silocel')){ if((p.mods||[]).includes('silos')) return 'silos'; if((p.mods||[]).includes('silosver')) return 'silosver'; } }catch(e){} return 'silocel'; } return _md.apply(this,arguments); }; }
/* no Início do Celular dos silos: um atalho que já diz quanto de areia vai amanhã e se o silo dá conta */
function arResumo(){ arAssina(); if(!(S._ordA||(S.ordens||[]).length)) return ''; const h=hojeStr(), d=arPadrao(), L=arLinhas(), ld=L.map(l=>arLinhaDia(l,d)), lh=L.map(l=>arLinhaDia(l,h)), tot=ld.reduce((a,x)=>a+x.t,0);
  const sil=arSilos(d,ld,lh).lista.filter(x=>x.u), sobra=sil.length?sil.reduce((a,x)=>a+x.agora-x.hoje-x.dia,0):null, cap=sil.reduce((a,x)=>a+(+x.s.cap||0),0), nv=sobra!=null&&sobra>=0&&cap?nivel(sobra/cap):null;
  const nm=arDiaNome(d), quando=nm.rel||dm(d);
  const st=sobra==null?'':sobra<0?`<em class="crit">Falta ${arT(-sobra)} t</em>`:`<em class="${nv.c}">Sobram ${arT(sobra)} t</em>`;
  return `<button class="scl-bt ar-atl" data-go="areiaamanha"><i aria-hidden="true">${arMonte()}</i><div><b>Areia ${esc(quando)}: ${arT(tot)} t</b><span>${esc(L.join(' e '))} · toque para ver</span></div>${st}</button>`; }
{ const _sc=S.extViews.silocel; if(_sc) S.extViews.silocel=function(){ const h=_sc.apply(this,arguments); let r=''; try{ r=arResumo(); }catch(e){} if(!r) return h; const i=h.indexOf('<section class="card scl-pm"'); return i<0?h+r:h.slice(0,i)+r+h.slice(i); }; }
document.head.insertAdjacentHTML('beforeend',`<style id="ar-atl-css">.ar-atl{display:flex;align-items:center;gap:14px;width:100%;text-align:left}.ar-atl>i{width:52px;height:52px;border-radius:12px;background:#F6EEDF;display:grid;place-items:center;flex:none}.ar-atl>i svg{width:40px;height:28px}
.ar-atl>div{flex:1;min-width:0}.ar-atl b{display:block;font-size:17px}.ar-atl span{font-size:13px;color:var(--muted)}.ar-atl em{font-style:normal;font-weight:800;font-size:14px;padding:6px 10px;border-radius:10px;white-space:nowrap}
.ar-atl em.ok{background:var(--ok-bg,#E6F2EA);color:var(--ok-ink)}.ar-atl em.warn{background:var(--warn-bg,#FBF0DA);color:var(--warn-ink)}.ar-atl em.crit{background:var(--crit-bg,#F8E1DE);color:var(--crit-ink)}</style>`);
/* 14/12 15h52 ("o Calendário ele usa, mas fica muito difícil dele visualizar; poderia fazer que nem a areia"): no cargo `consulta`
   (Silos e calendário, só consulta) o Calendário vira uma tela simples como a da areia: um dia por vez (Hoje, Amanhã e os próximos dias
   úteis; setas), um quadro por linha com cada ordem em letra grande (produto sem o código, quantidade, situação: produzindo agora /
   feito X de Y / atrasada / programada). Embaixo, "Ver o calendário completo" abre o de sempre. Usa as mesmas leituras da areia. */
S.cps={completo:false};
const cpsSimples=()=>{ try{ return !!(S.acs&&!S.acs.dono&&((S.acs.doc||{}).perfil==='consulta')); }catch(e){ return false; } };
function cpsDias(){ const h=hojeStr(), xs=[h]; let d=h; for(let g=0;g<14&&xs.length<6;g++){ d=addDias(d,1); const w=new Date(d+'T12:00:00').getDay(); if(w===0) continue; if(w===6&&!(S.ordens||[]).some(o=>o.status==='aberta'&&ateIni(o)===d)) continue; xs.push(d); } return xs; }
function cpsUn(o){ let u='sc'; try{ u=uA(o)||'sc'; }catch(e){} return {sc:'sacos','un.':'unidades',un:'unidades',cx:'caixas',fd:'fardos',bd:'baldes',gl:'galões'}[String(u).toLowerCase()]||u; }
function cpsTitDia(d){ const h=hojeStr(), n=arDiaNome(d); const t=d===h?'Hoje':n.rel==='amanhã'?'Amanhã':n.sem.split('-')[0]; return t.charAt(0).toUpperCase()+t.slice(1); }
function cpsCard(l,d){ const h=hojeStr(), os=(S.ordens||[]).filter(o=>o.linha===l&&o.status==='aberta'&&ateIni(o)===d).sort((a,b)=>((+a.seq||1e9)-(+b.seq||1e9)));
  let roda=null; try{ roda=d===h?ordemRodando(l):null; }catch(e){}
  const linha=o=>{ const t=+o.total||0, f=entregueDe(o), un=(u=>({sc:'sacos','un.':'unidades',un:'unidades',cx:'caixas',fd:'fardos',bd:'baldes',gl:'galões'}[String(u).toLowerCase()]||u))((()=>{ try{ return uA(o); }catch(e){ return 'sc'; } })()), atr=dataEf(o)<h;
    const st=roda&&roda._id===o._id?['ok','Produzindo agora']:f>0?['and','Feito '+arN(f)+' de '+arN(t)]:atr?['atr','Atrasada · era '+dm(dataEf(o))]:['','Programada'];
    return `<div class="cps-o"><div class="cps-p"><b>${esc(String(o.produto||'').replace(/^[A-Z]{1,4}\d{3,6}\s*[-—]\s*/,''))}</b><span class="num">${arN(Math.max(0,t-f))} ${esc(un)}${f>0?` <small>de ${arN(t)}</small>`:''}</span></div><span class="cps-st ${st[0]}">${esc(st[1])}</span>${f>0&&t?`<span class="cps-bar"><i style="width:${Math.min(100,f/t*100).toFixed(0)}%"></i></span>`:''}</div>`; };
  return `<section class="card cps-l${os.length?'':' vz'}"><h2>${esc(l)}</h2>${os.length?os.map(linha).join(''):'<p class="cps-vz">Nada programado.</p>'}</section>`; }
/* um dia inteiro: faixa com o nome do dia e, embaixo, um quadro por linha */
/* 14/12 16h11 ("na parte do que vai ser produzido, o do Fernando tem que mostrar só a Fixcol"): no cargo `consulta` a produção mostra só
   a linha Fixcol (se não existir linha com esse nome, mostra todas). A areia continua com as linhas dela. */
function cpsLinhas(){ const L=linhasOrd(); const f=L.filter(l=>/fixcol/i.test(l)); return f.length?f:L; }
function cpsDia(d){ const L=cpsLinhas(), tem=l=>(S.ordens||[]).some(o=>o.linha===l&&o.status==='aberta'&&ateIni(o)===d), com=L.filter(tem), sem=L.filter(l=>!tem(l));
  /* organizado: linha sem nada não ganha quadro vazio; vira uma linha só embaixo ("Sem produção: Fixcol"); dia todo vazio vira uma faixa fina */
  const cab=`<h2 class="cps-dh${com.length?'':' vz'}"><b>${esc(cpsTitDia(d))}</b> <span>${esc(arDiaNome(d).sem)}, ${esc(dm(d))}</span>${com.length?'':'<em>Nada programado</em>'}</h2>`;
  return `<div class="cps-d" id="cps-${d}">${cab}${com.length?`<div class="cps-ls">${com.map(l=>cpsCard(l,d)).join('')}</div>${sem.length?`<p class="cps-sem">Sem produção: <b>${esc(sem.join(', '))}</b></p>`:''}`:''}</div>`; }
/* 14/12 15h55 ("pode tudo ficar na mesma tela, quanto menos cliques melhor, mas tem que ficar organizado"): sem escolher dia. A tela
   mostra todos os dias em sequência (Hoje, Amanhã e os próximos dias úteis), cada um com sua faixa; os botões de cima só rolam até o dia.
   No Meu painel dele, logo abaixo da areia, já vêm Hoje e Amanhã da produção, sem tocar em nada. */
function vCalSimples(){ arAssina(); const DS=cpsDias(), carregou=!!(S._ordA||(S.ordens||[]).length);
  return `<div class="head"><div><div class="eyebrow">PRODUÇÃO</div><h1>${esc(cpsLinhas().length===1?'Programação da '+cpsLinhas()[0]:'Programação das linhas')}</h1><div class="sub">O que cada linha vai produzir, dia por dia. Só consulta.</div></div></div>
    <nav class="cps-chips" aria-label="Ir para o dia">${DS.map(x=>`<button class="chip" data-act="cps-ir" data-v="${x}">${esc(cpsTitDia(x))} <small>${dm(x)}</small></button>`).join('')}</nav>
    ${carregou?DS.map(cpsDia).join(''):'<div class="banner">A programação ainda está carregando…</div>'}
    <p class="cps-full"><button class="lnk" data-act="cps-completo">Ver o calendário completo ›</button></p>`; }
/* 14/12 15h58 ("os silos também aparecem na tela principal"): no Meu painel dele, entre a areia e a produção, os tanques de cada grupo
   (cimento, areia) em tamanho de celular, com as toneladas e o nível. Tocar abre o Nível dos silos. */
function cpsSilos(){ const todos=S.cfg.silos||[]; if(!todos.length) return ''; const sal=saldoPorSilo(), gs=[...new Set(todos.map(x=>x.grupo||''))];
  const agora=Date.now(), velho=u=>u&&agora-new Date(u.em).getTime()>24*36e5;
  const quando=u=>{ try{ const d=dia(u.em); return (u.origem==='consumo'||u.origem==='estorno'?'calculado ':'medido ')+(d==='Hoje'?'hoje '+hora(u.em):d.toLowerCase()+' '+hora(u.em)); }catch(e){ return ''; } };
  const tk=x=>{ const u=sal[x.id], cap=+x.cap||0, pc=u&&cap?u.q/cap:0, nv=nivel(pc), v=velho(u);
    return `<div class="cpsk-t ${u?nv.c:''}${v?' vel':''}">${tankSvg(u?pc:0,u?nv.fill:'var(--ok)',50,104,1.5)}<b>${esc(x.nome)}</b><span class="num" style="color:${u?nv.ink:'inherit'}">${u?f1(u.q)+' t':'—'}</span><small class="num">${cap?'de '+cap+' t':''}</small><small class="num cpsk-pc">${u&&cap?f1(Math.min(9.99,pc)*100)+'% · '+nv.n:'sem medição'}</small>${u?`<small class="cpsk-h${v?' vel':''}">${v?'⚠ ':''}${esc(quando(u))}</small>`:''}</div>`; };
  const grp=g=>{ const ss=todos.filter(x=>(x.grupo||'')===g), tot=ss.reduce((a,x)=>a+(sal[x.id]?sal[x.id].q:0),0), cap=ss.reduce((a,x)=>a+(+x.cap||0),0), nv=nivel(cap?tot/cap:0);
    return `<div class="cpsk-g"><div class="cpsk-gh"><h3>${esc(g||'Silos')}</h3>${!ss.some(x=>sal[x.id])?'<span>sem medição</span>':cap?`<span class="num"><b style="color:${nv.ink}">${f1(tot)} t</b> de ${cap} t</span>`:''}</div><div class="cpsk-ts">${ss.map(tk).join('')}</div></div>`; };
  const nv=todos.filter(x=>velho(sal[x.id])).map(x=>x.nome);
  return `<button type="button" class="card cpsk" data-go="silosver"><div class="cps-ht"><b>Nível dos silos</b><span class="lnk">Ver maior ›</span></div>
    ${nv.length?`<div class="cpsk-av">⚠ ${esc(nv.join(', '))}: sem atualizar há mais de 24 horas. O número pode não ser o real.</div>`:''}
    ${gs.map(grp).join('')}</button>`; }
function cpsHome(){ if(!(S._ordA||(S.ordens||[]).length)) return ''; const h=hojeStr(), DS=cpsDias();
  return `<div class="cps-home"><div class="cps-ht"><b>${esc(cpsLinhas().length===1?'O que a '+cpsLinhas()[0]+' vai produzir':'O que as linhas vão produzir')}</b><button class="lnk" data-go="calendario">Ver os próximos dias ›</button></div>${[h,DS[1]].filter(Boolean).map(cpsDia).join('')}</div>`; }
{ const ant=S.extViews&&S.extViews.calendario; S.extViews=S.extViews||{};
  S.extViews.calendario=function(){ if(cpsSimples()&&!S.cps.completo) return vCalSimples(); return ant?ant.apply(this,arguments):vCalendario(); }; }
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act^="cps-"]'); if(!b) return; ev.preventDefault(); const a=b.dataset.act;
  if(a==='cps-ir'){ const el=document.getElementById('cps-'+b.dataset.v); if(el) el.scrollIntoView({behavior:'smooth',block:'start'}); return; }
  if(a==='cps-completo'){ S.cps.completo=true; render(); } });
{ const _go=go; go=function(v){ if(v!=='calendario'&&S.cps) S.cps.completo=false; return _go.apply(this,arguments); }; }
document.head.insertAdjacentHTML('beforeend',`<style id="cps-css">
.cps-chips{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 6px;position:sticky;top:0;z-index:3;background:var(--bg,#f2f4f6);padding:8px 0}
.cps-d{margin:14px 0 22px;scroll-margin-top:64px}#view .cps-dh{display:flex;align-items:baseline;gap:10px;margin:0 0 10px;padding:10px 16px;border-radius:12px;background:var(--teal-strong,#163c52);color:#fff;font-size:22px}#view .cps-dh b{font-weight:800}#view .cps-dh span{font-size:16px;font-weight:500;opacity:.85}
.cps-d:has(.cps-dh.vz){margin:6px 0}#view .cps-dh.vz{font-size:19px;margin:0;background:var(--surface-2,#e4e9ed);color:inherit;flex-wrap:wrap}#view .cps-dh em{margin-left:auto;font-style:normal;font-size:16px;font-weight:600;color:var(--muted)}.cps-sem{margin:10px 4px 0;font-size:16px;color:var(--muted)}.cps-sem b{color:var(--ink,#1c2830)}
.cps-home{margin:0 0 18px}.cpsk{display:block;width:100%;text-align:left;font:inherit;color:inherit;cursor:pointer;padding:16px 18px;margin:0 0 16px}.cpsk .cps-ht{margin:0 0 6px}.cpsk-gh{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin:10px 0 6px}.cpsk-gh span{font-size:15px;color:var(--muted)}.cpsk-gh b{font-size:18px}.cpsk-av{background:var(--crit-bg,#F8E1DE);color:var(--crit-ink);border-radius:10px;padding:10px 12px;font-size:16px;font-weight:700;margin:4px 0 4px}.cpsk-h{margin-top:3px;line-height:1.2}.cpsk-h.vel{color:var(--crit-ink)!important;font-weight:800}.cpsk-t.vel{border-color:var(--crit)}.cpsk-pc{font-weight:700}.cpsk-g h3{margin:0;font-size:15px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}.cpsk-ts{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:10px}.cpsk-t{display:flex;flex-direction:column;align-items:center;text-align:center;gap:1px;padding:10px 4px;border-radius:12px;background:var(--surface-2);border:1px solid var(--line)}.cpsk-t.crit{border-color:var(--crit);background:var(--crit-tint)}.cpsk-t b{font-size:15px;margin-top:4px}.cpsk-t span{font-size:20px;font-weight:800}.cpsk-t small{font-size:12.5px;color:var(--muted)}.cps-ht{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin:6px 2px 4px}.cps-ht b{font-size:21px}.cps-ht .lnk{font-size:16px;font-weight:700}.cps-chips .chip{font-size:16px;min-height:42px}.cps-chips small{font-size:13px;opacity:.75}
.cps-ls{display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:16px}#view .cps-l h2{margin:0 0 8px;font-size:23px;font-weight:800;color:var(--teal-strong,#163c52)}
.cps-o{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;align-items:center;padding:12px 0;border-bottom:1px solid var(--line)}.cps-o:last-child{border-bottom:0}
.cps-p b{display:block;font-size:19px;line-height:1.25}.cps-p span{font-size:18px;font-weight:700}.cps-p small{font-size:14px;font-weight:500;color:var(--muted)}
.cps-st{font-size:14px;font-weight:800;padding:6px 10px;border-radius:999px;background:var(--surface-2,#eef1f3);white-space:nowrap;text-align:center}.cps-st.ok{background:var(--ok-bg,#E6F2EA);color:var(--ok-ink)}.cps-st.and{background:#e3eefb;color:#1d4f91}.cps-st.atr{background:var(--warn-bg,#FBF0DA);color:var(--warn-ink)}
.cps-bar{grid-column:1/-1;height:8px;border-radius:4px;background:var(--line);overflow:hidden}.cps-bar i{display:block;height:100%;background:var(--ok)}
.cps-vz{color:var(--muted);font-size:17px;margin:6px 0}.cps-full{text-align:center;margin:18px 0 6px}.cps-full .lnk{font-size:16px}
@media (max-width:600px){ .cps-ls{grid-template-columns:1fr} .cps-o{grid-template-columns:1fr} .cps-st{justify-self:start} #view .cps-dh{font-size:20px;flex-wrap:wrap} .cps-ht{flex-direction:column;gap:2px} }
</style>`);
/* 14/12 16h16 ("ele não consegue voltar depois de apertar em algo; e os menus lá de cima não têm necessidade: a lupa, o lápis e o sino"):
   no cargo `consulta` (Fernando):
   - barra fixa embaixo, sempre visível, com 4 botões grandes: Início (Meu painel), Areia, Silos, Produção. Some a barra de baixo comum
     (que no Calendário/Silos não tinha como voltar);
   - o botão "voltar" do celular volta para a tela anterior em vez de sair do painel (history.pushState a cada troca de tela);
   - no topo somem a lupa (tp-busca), o lápis (tp-ajuste) e o sino (tp-sino). Fica o tema e a foto. */
const CPS_NAV=[['painel','grid','Início'],['areiaamanha','silo','Areia'],['silosver','silo','Silos'],['calendario','calendario','Produção']];
function cpsNav(){ const on=cpsSimples(); document.body.classList.toggle('cps-on',on); let n=document.getElementById('cps-nav');
  if(!on){ if(n) n.remove(); return; }
  const its=CPS_NAV.filter(x=>{ try{ return x[0]==='painel'||viewOk(x[0]); }catch(e){ return false; } }); if(its.length<2){ if(n) n.remove(); document.body.classList.remove('cps-on'); return; }
  if(!n){ n=document.createElement('nav'); n.id='cps-nav'; n.setAttribute('aria-label','Telas'); document.body.appendChild(n); }
  const h=its.map(x=>`<button type="button" data-go="${x[0]}"${S.view===x[0]?' aria-current="page"':''}>${ic(x[1],26,2)}<span>${x[2]}</span></button>`).join('');
  if(n.innerHTML!==h) n.innerHTML=h; n.style.gridTemplateColumns=`repeat(${its.length},1fr)`; }
{ const _r=render; render=function(){ const x=_r.apply(this,arguments); try{ cpsNav(); }catch(e){ console.warn('[cps] nav',e); } return x; }; }
let cpsVolta=false;
{ const _go2=go; go=function(v){ const ant=S.view, r=_go2.apply(this,arguments);
    try{ if(cpsSimples()&&!cpsVolta&&S.view!==ant){ if(!history.state||!history.state.cps) history.replaceState({cps:1,v:ant},''); history.pushState({cps:1,v:S.view},''); } }catch(e){}
    return r; }; }
window.addEventListener('popstate',ev=>{ try{ if(!cpsSimples()) return; const st=ev.state; const v=st&&st.cps?st.v:'painel';
  S.cps.completo=!!(st&&st.completo); cpsVolta=true; try{ if(v!==S.view) go(v); else render(); } finally{ cpsVolta=false; } }catch(e){ cpsVolta=false; } });
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act="cps-completo"]'); if(!b||!cpsSimples()) return; try{ history.pushState({cps:1,v:'calendario',completo:true},''); }catch(e){} },true);
document.head.insertAdjacentHTML('beforeend',`<style id="cps-nav-css">
body.cps-on #tp-busca,body.cps-on #tp-ajuste,body.cps-on #tp-sino{display:none!important}
#cps-nav{display:none}
@media (max-width:900px){ body.cps-on .bottomnav{display:none!important}
  body.cps-on #cps-nav{display:grid;position:fixed;left:0;right:0;bottom:0;z-index:60;background:var(--surface,#fff);border-top:1px solid var(--line);box-shadow:0 -4px 14px rgba(0,0,0,.08);padding:6px 6px calc(6px + env(safe-area-inset-bottom));gap:6px}
  #cps-nav button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;height:66px;border:0;border-radius:14px;background:transparent;color:var(--ink-2,#3a4a55);font:inherit;font-size:15px;font-weight:700;cursor:pointer}
  #cps-nav button[aria-current="page"]{background:var(--teal-strong,#163c52);color:#fff}
  body.cps-on .content{padding-bottom:110px!important} }
</style>`);
try{ window.Painel=window.Painel||{}; window.Painel.areia={render:()=>vAreia(),linhaDia:(l,d)=>arLinhaDia(l,d),padrao:()=>arPadrao()}; }catch(e){}
