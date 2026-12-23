/* Painel Colafix · 99h-item-situacao.js — 22/12/2026 11h23 ("Controle PCP: tem que ser mais completa e assertiva; pode incluir uma pesquisa
   por item pra eu saber a situação dele e me indique mais coisa").
   1) 🔎 Buscar item: na TV do Controle PCP (ao lado de Por linha · Cargas do dia) e nas Cargas do dia. Digita código ou nome, toca no item.
   2) A janela do item (a mesma de tocar num item das decisões / cargas, js/99b cgdCorpo) ganha em cima o VEREDITO da Análise (com a
      produção programada: falta já / vai faltar em dd/mm / abaixo do seg. / coberto até dd/mm, e a ação: antecipar/programar/nova ordem),
      os números que decidem (venda média, cobertura em dias, feito hoje, previsão do mês) e os próximos 10 dias úteis com entra/sai/saldo.
   Tudo vem do que já existe (anlDados, anlMesDados, ordens, entregas): nada novo é gravado. */
"use strict";
const isN=(x,d)=>Number(x||0).toLocaleString('pt-BR',{maximumFractionDigits:d==null?0:d});
function isFeitoHoje(c){ try{ const h=hojeStr(); let t=0; (S.entregas||[]).forEach(e=>{ const o=ordById(e.ordem); if(!o||codigoDe(o)!==c) return; const d=String(e.em||e.quando||e.criado||'').slice(0,10); if(d===h) t+=+e.qtd||0; }); return t; }catch(e){ return 0; } }
function isMes(R,c){ try{ if(typeof anlMesDados!=='function') return null; const M=anlMesDados(R,hojeStr().slice(0,7)); return M&&M.rows.find(r=>r.c===c)||null; }catch(e){ return null; } }
function isVeredito(x){ const u=String(x.un||'').toLowerCase(), h=hojeStr(), q=d=>typeof anlQuando==='function'?anlQuando(d):dm(d);
  const dR=x.iR>=0&&x.proj[x.iR]?x.proj[x.iR].d:null, dS=x.iS>=0&&x.proj[x.iS]?x.proj[x.iS].d:null, a=(x.acoes||[])[0];
  const acao=a?(a.t==='antecipar'?`Antecipar a OP ${a.o.num} (${isN(a.q)} ${u})`:a.t==='programar'?`Programar a OP ${a.o.num} (${isN(a.q)} ${u})`:`Abrir ordem de ${isN(a.q)} ${u}`)+(a.ate?(q(a.ate)==='hoje'?' para hoje':' até '+q(a.ate)):''):'';
  if(x.st==='sem') return anlCfg().dem==='ag'&&x.it&&x.it.sal?{c:'ok',t:'Sem carga agendada',s:`Nenhuma carga agendada com este item nos próximos dias${x.seg?'':' e sem estoque de segurança definido'}. Saldo ${isN(x.saldo)} ${u}.`}:{c:'neu',t:'Fora da base da Análise',s:'Sem saldo importado para este código. Importe o Saldo em Produção › Importar dados.'};
  if(x.st==='falta'){ const ja=dR&&dR<=h; return {c:'crit',t:ja?'Falta já: o saldo não cobre o que sai hoje':`Vai faltar ${q(dR)==='amanhã'?'amanhã':'em '+q(dR)}`,s:`${x.need>0?'Produzir '+isN(Math.ceil(x.need))+' '+u+(x.prazo?(q(x.prazo)==='hoje'?' para hoje':' até '+q(x.prazo)):'')+'. ':''}${acao?acao+'.':(x.ordens||[]).length?'As ordens abertas não chegam a tempo.':'Não há ordem aberta.'}`}; }
  const abx=x.seg>0&&x.saldo<x.seg;
  if(x.st==='seg'||abx) return {c:'warn',t:abx?'Abaixo do estoque de segurança':`Fica abaixo do estoque de segurança ${q(dS)==='hoje'?'hoje':'em '+q(dS)}`,s:`Saldo ${isN(x.saldo)} de ${isN(x.seg)} ${u}. ${x.need>0?'Produzir '+isN(Math.ceil(x.need))+' '+u+'. ':''}${acao?acao+'.':''}`};
  if(x.st==='tend') return {c:'warn',t:'Tendência de queda',s:`O saldo cai nos próximos dias. ${acao?acao+'.':'Acompanhe.'}`};
  const cob=x.media>0?Math.floor(x.saldo/x.media):null;
  return {c:'ok',t:'Coberto',s:`${cob!=null?'O saldo dá para cerca de '+isN(cob)+' dia'+(cob===1?'':'s')+' úteis de venda':'Sem venda média para calcular a cobertura'}${(x.ordens||[]).length?' · '+x.ordens.length+' ordem'+(x.ordens.length>1?'s':'')+' aberta'+(x.ordens.length>1?'s':''):''}.`}; }
function isTopo(c){ try{ const R=typeof anlDados==='function'?anlDados():null, x=R&&R.por[c]; if(!x) return '';
    const V0=isVeredito(x), V=R.soAg&&!R.agOn?{c:'neu',t:'Carregando os agendamentos…',s:'A conta usa só as cargas agendadas; os agendamentos ainda não chegaram nesta tela.'}:V0, u=String(x.un||'').toLowerCase(), fe=isFeitoHoje(c), M=isMes(R,c), cob=x.media>0?x.saldo/x.media:null;
    let foto=''; try{ itFotoLe(c); const f=S.itFoto&&S.itFoto[c]; if(f) foto=`<img class="isx-ft" src="${esc(f)}" alt="">`; }catch(e){}
    const kv=(t,v,s,cl)=>`<div class="isx-k ${cl||''}"><small>${t}</small><b class="num">${v}</b><span>${s||'&nbsp;'}</span></div>`;
    const ks=kv('Venda média/dia',x.media?isN(x.media,1):'—',x.fonte==='vendas'?'NFS recentes':x.fonte==='parametro'?'consumo do cadastro':'sem dado')
      +kv('Cobertura',cob==null?'—':isN(cob,cob<10?1:0)+' d',cob==null?'':'dias úteis de venda',cob!=null&&cob<3?'neg':'')
      +kv('Est. segurança',x.seg?isN(x.seg):'—',x.seg?(x.saldo<x.seg?'abaixo':'acima'):'não definido',x.seg&&x.saldo<x.seg?'neg':'')
      +kv('Feito hoje',fe?isN(fe):'—',fe?u:'nada apontado')
      +(M?kv('Previsão do mês',M.pct==null?'—':M.pct+'%',`${isN(M.fat)} de ${isN(M.prev)} · no ritmo ${M.pp==null?'—':M.pp+'%'}`,M.prodF>0?'neg':''):'');
    /* próximos 10 dias úteis com a produção: entra, sai, saldo */
    const pj=(x.proj||[]).slice(0,10), mx=Math.max(1,...pj.map(p=>Math.abs(p.s)),x.seg||0);
    const dd=pj.map(p=>{ const w=Math.min(100,Math.abs(p.s)/mx*100), neg=p.s<0, bx=x.seg>0&&p.s<x.seg; const dt=new Date(p.d+'T12:00:00');
      return `<div class="isx-d ${neg?'neg':bx?'warn':''}"><b>${['dom','seg','ter','qua','qui','sex','sáb'][dt.getDay()]} ${p.d.slice(8,10)}/${p.d.slice(5,7)}</b><i class="isx-b"><i style="height:${w.toFixed(0)}%"></i></i><span class="num">${neg?'−'+isN(-p.s):isN(p.s)}</span><small>${p.ent?'+'+isN(p.ent):''}${p.ent&&p.sai?' ':''}${p.sai?'−'+isN(p.sai):''}${!p.ent&&!p.sai?'—':''}</small></div>`; }).join('');
    const ac=(x.acoes||[]).slice(0,4).map(a=>`<li><b>${a.t==='antecipar'?'Antecipar OP '+esc(String(a.o.num)):a.t==='programar'?'Programar OP '+esc(String(a.o.num)):'Nova ordem'}</b> ${isN(a.q)} ${esc(u)}${a.ate?(anlQuando(a.ate)==='hoje'?' · para hoje':' · até '+esc(anlQuando(a.ate))):''}${a.o&&a.o.linha?' · '+esc(a.o.linha):''}</li>`).join('');
    return `<div class="isx"><div class="isx-v ${V.c}">${foto}<div><b>${esc(V.t)}</b><span>${esc(V.s)}</span>${x.linhas&&x.linhas.length?`<small>Produz em: ${esc(x.linhas.join(', '))}</small>`:''}</div></div>
      <div class="isx-ks">${ks}</div>
      ${pj.length?`<h4 class="cgw-h">Próximos ${pj.length} dias úteis <small>barra = saldo no fim do dia · +entra = ordens programadas · −sai = ${R.soAg?'cargas agendadas':'pedidos em carteira no Focco'+(pj.some(p=>p.m>0)?' e venda média':'')}</small></h4><div class="isx-ds">${dd}</div>${isConta(x,pj,u,R.soAg)}`:''}${isCargasSem(c,u)}
      ${ac?`<h4 class="cgw-h">O que fazer <small>sugestão da Análise</small></h4><ul class="isx-ac">${ac}</ul>`:''}</div>`; }catch(e){ console.warn('[item]',e); return ''; } }

/* 22/12 15h58 ("não está fazendo muito sentido como ele chega nesses números"): a conta escrita, com os números do próprio item */
function isConta(x,pj,u,soAg){ try{ const p0=pj[0]; if(!p0) return ''; const sg=v=>v<0?'−'+isN(-v):isN(v), h=hojeStr();
    const partes=[p0.c>0?(soAg?`cargas agendadas ${isN(p0.c)}`:`pedidos ${isN(p0.c)}`):'',p0.p>0?`pedidos semanais ${isN(Math.round(p0.p))}`:'',p0.m>0?`venda média ${isN(Math.round(p0.m))}`:''].filter(Boolean);
    const at=(x.ordens||[]).filter(o=>o&&dataEf(o)&&dataEf(o)<h);
    let mi=0; pj.forEach((p,i)=>{ if(p.s<pj[mi].s) mi=i; }); const pm=pj[mi], dt=d=>{ const t=new Date(d+'T12:00:00'); return ['dom','seg','ter','qua','qui','sex','sáb'][t.getDay()]+' '+d.slice(8,10)+'/'+d.slice(5,7); };
    const a=(x.acoes||[])[0];
    const L=[`<li><b>Hoje:</b> saldo ${isN(Math.round(x.saldo))}${p0.ent?` + ordens ${isN(p0.ent)}${at.length?` (a OP ${esc(String(at[0].num))} era para ${esc(dm(dataEf(at[0])))} e entra hoje)`:''}`:''} − sai ${isN(Math.round(p0.sai))}${partes.length?` (${partes.join(' + ')})`:''} = <b class="${p0.s<0?'neg':''}">${sg(Math.round(p0.s))}</b>.${p0.c>0?(soAg?' As cargas de hoje incluem as agendadas para dias anteriores que ainda não carregaram.':' Os pedidos de hoje incluem os que já estão com a data vencida no Focco e ainda não saíram.'):''}</li>`];
    if(!(pm&&pm.s<0)&&x.seg>0&&x.need>0) L.push(`<li><b>Estoque de segurança:</b> ${isN(x.seg)} ${esc(u)}. O saldo fica em ${sg(Math.round(x.minS))}, então precisa entrar ${isN(Math.ceil(x.need))} ${esc(u)}${(x.acoes||[])[0]&&x.acoes[0].q?`; a sugestão arredonda para ${isN(x.acoes[0].q)} (palete ou lote do item)`:''}.</li>`);
    if(pm&&pm.s<0) L.push(`<li><b>Pior dia:</b> ${esc(dt(pm.d))}, com ${sg(Math.round(pm.s))}${x.seg>0?` (e o estoque de segurança é ${isN(x.seg)})`:''}. Para não faltar até lá, precisa entrar ${isN(Math.ceil(x.need||(-pm.s)))} ${esc(u)}${a&&a.q?`; a sugestão arredonda para ${isN(a.q)} (palete ou lote do item)`:''}.</li>`);
    L.push(soAg?`<li>Só entram as <b>cargas agendadas</b> e o <b>estoque de segurança</b>; pedido em carteira e venda média estão desligados (Análise › Ajustes › O que sai).</li>`:`<li><b>Embaixo, “Cargas”</b> conta só o que já está agendado como carga. Por isso pode dar 0 mesmo com pedido em carteira.</li>`);
    return `<div class="isx-ct"><b>Como chega nesses números</b><ul>${L.join('')}</ul></div>`; }catch(e){ return ''; } }

/* 23/12 09h13 ("o que mais me interessa aqui é saber qual o total do autonivelante nos dias das próximas semanas e de quais cargas"):
   as cargas agendadas com o item nas próximas 4 semanas, dia a dia — total do dia (e paletes) e cada carga (nº, cliente, empresa, quantidade).
   Agendamento aberto de dia que já passou entra em hoje, como atrasado. Mesma quantidade das Cargas do dia (a da carga do Focco). */
function isCargasSem(c,u){ try{ const A=window.__agend; if(!(A&&A.lido&&A.lido.a)) return '<p class="isx-mut">Carregando os agendamentos…</p>';
    /* 23/12 10h10 ("não é só isso de carga, ele está considerando só os caminhões que estão aqui"): além dos agendamentos com data,
       entram (2) as cargas montadas no Focco (Gerenciar cargas = ainda não faturadas totalmente) que não têm agendamento no painel,
       na data da carga no Focco; e (3) os pedidos esperando data (sem carga montada), à parte. Cada carga conta uma vez. */
    const h=hojeStr(), fim=addDias(h,28), C=String(c).toUpperCase(), usado={}, dias={}, vistos=new Set(), espera=[];
    const nk=v=>String(v||'').replace(/\D/g,'').replace(/^0+(?=\d)/,''), ek=e=>{ const m=String(e||'').match(/\d+/); return m?m[0]:''; };
    const poe=(d,z)=>{ const o=dias[d]||(dias[d]={d,q:0,cs:[]}); const ja=z.cg&&o.cs.find(y=>y.cg===z.cg&&y.emp===z.emp); if(ja) ja.q+=z.q; else o.cs.push(z); o.q+=z.q; };
    (A.abertos||[]).slice().sort((a,b)=>String(a.data||'').localeCompare(String(b.data||''))).forEach(x=>{ if(x.aberto===false) return; const cg=nk(x.carga), em=(x.empresa&&x.empresa.nome)||'';
      if(x.status==='agendado'&&x.data){ if(cg){ vistos.add(cg+'|'+ek(x.empresa&&x.empresa.cod)); vistos.add(cg+'|'); } if(x.data>fim) return;
        anlAgItens(x,usado).forEach(i=>{ if(i.c===C) poe(x.data<h?h:x.data,{cg,cli:x.cliente||'',emp:em,q:i.q,atr:x.data<h?x.data:'',src:'ag'}); }); return; }
      if(x.status==='aguardando'){ const q=(x.itens||[]).filter(i=>String(i.cod||'').toUpperCase().trim()===C).reduce((t,i)=>t+Math.max(0,+i.pend||0),0); if(q) espera.push({x,cg,q}); } });
    const G=(A.ger&&A.ger.cargas)||{};
    Object.keys(G).forEach(k=>{ [G[k]].concat(G[k].outras||[]).forEach(cr=>{ const cg=nk(k), e=ek(cr.emp); if(vistos.has(cg+'|'+e)||(vistos.has(cg+'|')&&!(G[k].outras||[]).length)) return;
      let q=0; (cr.peds||[]).forEach(p=>(p.it||[]).forEach(i=>{ if(String(i.c||'').toUpperCase().trim()===C) q+=Math.max(0,(+i.q||0)-(+i.ca||0)); })); if(!q) return;
      const dd=String(cr.dia||'').slice(0,10), d=!dd||dd<h?h:dd; if(d>fim) return; vistos.add(cg+'|'+e);
      poe(d,{cg,cli:((cr.peds||[])[0]||{}).cli||cr.cli||'',emp:cr.emp||'',q,atr:dd&&dd<h?dd:'',src:'foc',semData:!dd}); }); });
    const esp=espera.filter(z=>!(z.cg&&[...vistos].some(v=>v.startsWith(z.cg+'|'))));
    const L=Object.values(dias).sort((a,b)=>a.d.localeCompare(b.d)), tot=L.reduce((t,o)=>t+o.q,0), nC=L.reduce((t,o)=>t+o.cs.length,0), tE=esp.reduce((t,z)=>t+z.q,0);
    const pal=q=>{ try{ const r=window.Painel&&window.Painel.agSomaItens?window.Painel.agSomaItens([{c:C,q}]):null; const p=r&&r.porCod&&r.porCod[C]; return p>0?` · ${isN(Math.round(p*10)/10)} pal.`:''; }catch(e){ return ''; } };
    const sem=d=>{ const t=new Date(d+'T12:00:00'); return ['dom','seg','ter','qua','qui','sex','sáb'][t.getDay()]+' '+d.slice(8,10)+'/'+d.slice(5,7); };
    const emp=e=>/fixcol/i.test(e)?'Fixcol':/colafix/i.test(e)?'Colafix':e, dmc=d=>d.slice(8,10)+'/'+d.slice(5,7);
    const semanas={}; L.forEach(o=>{ const t=new Date(o.d+'T12:00:00'); t.setDate(t.getDate()-((t.getDay()+6)%7)); const k=t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0'); (semanas[k]=semanas[k]||{k,q:0}).q+=o.q; });
    const nF=L.reduce((t,o)=>t+o.cs.filter(z=>z.src==='foc').length,0);
    const lin=z=>`<div class="isx-cgl"><span class="num">${z.cg?'Carga '+esc(z.cg):'Sem nº de carga'}</span><span>${esc(z.cli)}${z.emp?` <i class="isx-emp">${esc(emp(z.emp))}</i>`:''}${z.src==='foc'?` <i class="isx-foc">${z.semData?'Focco, sem data':'Focco, sem agendamento'}</i>`:''}${z.atr?` <em class="isx-atr">${z.src==='foc'?'carga de':'atrasada de'} ${esc(dmc(z.atr))}</em>`:''}</span><b class="num">${isN(z.q)}</b></div>`;
    return `<h4 class="cgw-h">Cargas com este item <small>próximas 4 semanas · ${isN(tot)} ${esc(u)}${pal(tot)} em ${nC} carga${nC===1?'':'s'}${nF?` (${nF} montada${nF===1?'':'s'} no Focco sem agendamento: vale a data da carga no Focco)`:''}</small></h4>
      ${L.length||esp.length?`<div class="isx-sems">${Object.values(semanas).map(w=>`<span><small>semana de ${esc(dmc(w.k))}</small><b class="num">${isN(w.q)}</b></span>`).join('')}${tE?`<span class="isx-semE"><small>esperando data</small><b class="num">${isN(tE)}</b></span>`:''}</div>
      <div class="isx-cgs">${L.map(o=>`<div class="isx-cgd"><div class="isx-cgdh"><b>${esc(o.d===h?'Hoje · '+sem(o.d):sem(o.d))}</b><span class="num"><b>${isN(o.q)}</b> ${esc(u)}${pal(o.q)}</span></div>${o.cs.map(lin).join('')}</div>`).join('')}
      ${esp.length?`<div class="isx-cgd isx-cgdE"><div class="isx-cgdh"><b>Esperando data</b><span class="num"><b>${isN(tE)}</b> ${esc(u)}${pal(tE)}</span></div>${esp.map(z=>`<div class="isx-cgl"><span class="num">Pedido ${esc(String((z.x.pedidos||[z.x.pedido]).filter(Boolean).join(', ')))}</span><span>${esc(z.x.cliente||'')}${z.x.empresa&&z.x.empresa.nome?` <i class="isx-emp">${esc(emp(z.x.empresa.nome))}</i>`:''}</span><b class="num">${isN(z.q)}</b></div>`).join('')}</div>`:''}</div>`:'<p class="isx-mut">Nenhuma carga com este item nas próximas 4 semanas (nem agendada, nem montada no Focco, nem pedido esperando data).</p>'}`; }catch(e){ console.warn('[item] cargas',e); return ''; } }
{ const _cc=cgdCorpo; cgdCorpo=function(c,ext){ const h=_cc.apply(this,arguments); const t=isTopo(String(c||'').toUpperCase()); return t?h.replace('<div class="cgw">','<div class="cgw">'+t):h; }; }
/* ---------- Buscar item ---------- */
let isJan=null; S.isq='';
function isLista(q){ const R=typeof anlDados==='function'?anlDados():null, m=new Map();
  (R&&R.itens||[]).forEach(x=>m.set(x.c,{c:x.c,d:x.d,st:x.st,x}));
  (S.itens||[]).filter(i=>i.ativo!==false&&i.codigo&&i.tipo!=='mp').forEach(i=>{ const c=String(i.codigo).toUpperCase(); if(!m.has(c)) m.set(c,{c,d:i.descricao||'',st:'sem'}); });
  const t=String(q||'').trim().toLowerCase().split(/\s+/).filter(Boolean); let xs=[...m.values()];
  if(t.length) xs=xs.filter(o=>{ const b=(o.c+' '+o.d).toLowerCase(); return t.every(w=>b.includes(w)); });
  const rk={falta:0,seg:1,tend:2,ok:3,sem:4}; const q0=(t[0]||''), ex=o=>o.c.toLowerCase()===q0?0:1, pf=o=>q0&&o.c.toLowerCase().startsWith(q0)?0:1, fb=o=>o.st==='sem'?1:0;
  xs.sort((a,b)=>ex(a)-ex(b)||fb(a)-fb(b)||pf(a)-pf(b)||rk[a.st]-rk[b.st]||a.c.localeCompare(b.c)); return xs; }
const isPill=st=>({falta:['crit','Vai faltar'],seg:['warn','Abaixo do seg.'],tend:['warn','Em queda'],ok:['ok','Coberto'],sem:['neu','Fora da base']})[st]||['neu','—'];
function isResH(){ const xs=isLista(S.isq).slice(0,40); return xs.length?xs.map(o=>{ const p=isPill(o.st), x=o.x; return `<button type="button" class="isx-r" data-act="isx-abre" data-c="${esc(o.c)}"><b>${esc(o.c)}</b><span>${esc(o.d)}</span>${x&&x.st!=='sem'?`<small class="num">saldo ${isN(x.saldo)}</small>`:''}<em class="${p[0]}">${p[1]}</em></button>`; }).join(''):'<p class="cgw-vz">Nenhum item com esse código ou nome.</p>'; }
function isBusca(){ const P=window.Painel; if(!P||!P.ui||!P.ui.janela) return; try{ if(isJan) isJan.fechar(); }catch(e){}
  isJan=P.ui.janela({id:'isx-jan',tit:'Buscar item',sub:'Situação do item: saldo, o que sai, ordens, previsão e o que fazer',corpo:`<div class="isx-bs"><input id="isx-q" type="search" placeholder="Código ou nome (ex.: AC0019, rejunte cinza)" value="${esc(S.isq)}" autocomplete="off" aria-label="Código ou nome do item"><div class="isx-rs" id="isx-rs">${isResH()}</div></div>`,larga:true,foco:false,aoFechar:()=>{ isJan=null; }});
  setTimeout(()=>{ const i=document.getElementById('isx-q'); if(i){ i.focus(); i.select(); } },60); }
document.addEventListener('input',ev=>{ const t=ev.target; if(!t||t.id!=='isx-q') return; S.isq=t.value; const r=document.getElementById('isx-rs'); if(r) r.innerHTML=isResH(); });
document.addEventListener('keydown',ev=>{ const t=ev.target; if(!t||t.id!=='isx-q'||ev.key!=='Enter') return; ev.preventDefault(); const b=document.querySelector('#isx-rs [data-act="isx-abre"]'); if(b) b.click(); });
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act="isx-busca"],[data-act="isx-abre"]'); if(!b) return; ev.preventDefault(); ev.stopPropagation();
  if(b.dataset.act==='isx-busca'){ isBusca(); return; } const c=b.dataset.c; try{ if(isJan) isJan.fechar(); }catch(e){} cgdAbre(c); },true);
/* botão na TV do Controle PCP e nas Cargas do dia */
{ const _tv=tvPcp; tvPcp=function(){ const r=_tv.apply(this,arguments); if(r&&r.h) r.h=r.h.replace('</nav>','</nav><button type="button" class="isx-bt" data-act="isx-busca"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>Buscar item</button>'); return r; }; }
{ const _vc=vCgd; vCgd=function(){ const h=_vc.apply(this,arguments); return S.tpcVis==='cgd'&&/tv=/.test(location.search)?h:h.replace('<div class="cgd-dbar">','<div class="cgd-dbar"><button type="button" class="isx-bt sm" data-act="isx-busca"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>Buscar item</button>'); }; }
document.head.insertAdjacentHTML('beforeend',`<style>
.isx-bt{display:inline-flex;align-items:center;gap:8px;font:inherit;font-weight:800;font-size:15px;border:0;border-radius:999px;padding:8px 16px;background:#0f2b3d;color:#fff;cursor:pointer;margin-left:10px}.isx-bt svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round}.isx-bt.sm{font-size:14px;padding:8px 14px;margin:0}
.isx{display:flex;flex-direction:column;gap:12px}
.isx-v{display:flex;gap:16px;align-items:center;padding:16px 18px;border-radius:14px;border:2px solid}.isx-v b{display:block;font-size:22px;line-height:1.2}.isx-v span{display:block;font-size:16px;margin-top:4px}.isx-v small{display:block;font-size:13px;opacity:.8;margin-top:4px}
.isx-v.crit{background:#fcebeb;border-color:#e24b4a;color:#791f1f}.isx-v.warn{background:#faeeda;border-color:#ef9f27;color:#633806}.isx-v.ok{background:#e1f5ee;border-color:#5dcaa5;color:#085041}.isx-v.neu{background:#eef2f5;border-color:#c8d2da;color:#33424e}
.isx-ft{width:84px;height:84px;object-fit:contain;border-radius:12px;background:#fff;flex-shrink:0}
.isx-ks{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.isx-k{background:var(--surface-2,#f3f6f8);border-radius:12px;padding:10px 14px}.isx-k small{display:block;font-size:12.5px;color:var(--muted,#6b7a86);font-weight:700}.isx-k b{display:block;font-size:24px;line-height:1.15}.isx-k span{display:block;font-size:12.5px;color:var(--muted,#6b7a86)}.isx-k.neg b{color:#c0392b}
.isx-ds{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:6px}
.isx-d{display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 4px;border-radius:10px;background:var(--surface-2,#f3f6f8);text-align:center}.isx-d b{font-size:12px}.isx-d span{font-size:14px;font-weight:800}.isx-d small{font-size:11px;color:var(--muted,#6b7a86);min-height:14px}
.isx-b{display:flex;align-items:flex-end;width:20px;height:54px;background:#e3e9ed;border-radius:5px;overflow:hidden}.isx-b>i{display:block;width:100%;background:#1d9e75}.isx-d.warn .isx-b>i{background:#ef9f27}.isx-d.neg .isx-b>i{background:#e24b4a}.isx-d.neg span{color:#c0392b}
.isx-ac{margin:0;padding-left:20px;font-size:15px;display:flex;flex-direction:column;gap:4px}
.isx-bs{display:flex;flex-direction:column;gap:12px}.isx-bs input{font:inherit;font-size:20px;padding:14px 16px;border-radius:12px;border:2px solid var(--line,#d6dde3);width:100%;box-sizing:border-box}
.isx-rs{display:flex;flex-direction:column;gap:6px;max-height:60vh;overflow:auto}
.isx-r{display:grid;grid-template-columns:110px minmax(0,1fr) auto auto;gap:12px;align-items:center;text-align:left;font:inherit;font-size:15px;border:1px solid var(--line,#e3e9ed);border-radius:10px;padding:10px 12px;background:var(--surface,#fff);color:inherit;cursor:pointer}.isx-r:hover{background:var(--surface-2,#f3f6f8)}
.isx-r b{color:var(--teal-strong,#0f2b3d)}.isx-r small{color:var(--muted,#6b7a86)}.isx-r em{font-style:normal;font-size:12.5px;font-weight:800;padding:3px 9px;border-radius:99px}
.isx-r em.crit{background:#e24b4a;color:#fff}.isx-r em.warn{background:#faeeda;color:#633806}.isx-r em.ok{background:#e1f5ee;color:#085041}.isx-r em.neu{background:#eef2f5;color:#5e6e7a}
@media (max-width:900px){.isx-ds{grid-template-columns:repeat(5,minmax(0,1fr))}.isx-r{grid-template-columns:90px minmax(0,1fr) auto}.isx-r small{display:none}}
.isx-ct{background:var(--cq-card,#f7f9fa);border:1px solid #e3e8ec;border-radius:14px;padding:12px 16px;font-size:14.5px;line-height:1.45}.isx-ct>b{display:block;font-size:13px;letter-spacing:.05em;text-transform:uppercase;color:#5e6e7a;margin-bottom:4px}.isx-ct ul{margin:0;padding-left:18px}.isx-ct li{margin:3px 0}.isx-ct .neg{color:#c0392b}
.isx-mut{color:#5e6e7a;margin:4px 0 0}.isx-sems{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 10px}.isx-sems span{background:#f3f6f8;border-radius:12px;padding:8px 14px;display:flex;flex-direction:column}.isx-sems small{font-size:12.5px;color:#5e6e7a}.isx-sems b{font-size:22px}
.isx-cgs{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:10px}.isx-cgd{border:1px solid #e3e8ec;border-radius:14px;padding:10px 14px}.isx-cgdh{display:flex;justify-content:space-between;align-items:baseline;gap:10px;border-bottom:1px solid #edf1f4;padding-bottom:6px;margin-bottom:4px}.isx-cgdh b{font-size:16px}.isx-cgl{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:center;padding:5px 0;font-size:14px}.isx-cgl>span:nth-child(2){color:#33424e;line-height:1.5}.isx-emp{font-style:normal;font-size:11.5px;font-weight:700;background:#eef2f5;border-radius:6px;padding:1px 6px;margin-left:4px}.isx-atr{font-style:normal;font-size:11.5px;font-weight:700;color:#8a3b12;background:#fdeee0;border-radius:6px;padding:1px 6px;margin-left:4px}
.isx-foc{font-style:normal;font-size:11.5px;font-weight:700;background:#e8f0fb;color:#1f4f8a;border-radius:6px;padding:1px 6px;margin-left:4px}.isx-semE{background:#fdf3e2!important}.isx-cgdE{border-style:dashed}
</style>`);
/* ===FIM ITEM=== */
