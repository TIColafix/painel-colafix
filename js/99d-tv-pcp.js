/* Painel Colafix · 99d-tv-pcp.js — 14/12/2026. Aba "Controle PCP" na TV do diário (só a administradora), ao lado de Diário de bordo e Agendados.
   Pedido: "vai ser uma aba só pra mim na TV do diário, assim como do diário de bordo e agendado, vai ser uma tela de controle PCP" — escolhas:
   cargas por linha + falta produzir + produção de hoje ("uma tela de controle com tudo o que preciso"), hoje e amanhã, tocar abre os detalhes.
   Um cartão por linha (ordem de linhasOrd; "Sem linha" só se tiver algo):
   - Agora: o que a linha está fazendo (gxLinhaAgora: produzindo / parada / setup / sem ordem) e as ordens de hoje com feito × total.
   - Cargas: hoje e amanhã (o que falta carregar das cargas agendadas: sacos, paletes, cargas), como nas Cargas do dia.
   - Falta produzir: material das cargas de hoje + amanhã sem saldo na base da Análise, com a ordem aberta que cobre (ou "sem ordem").
   A linha do material: cadastro de Itens (cgdLinhas, js/99b); material com mais de uma linha conta na primeira.
   Tocar no material abre a janela das Cargas do dia (cgdAbre). Só lê o que o painel já carrega. modulos/bordo.js chama window.Painel.tvPcp(). */
"use strict";
function tpcN(x,d){ return Number(x||0).toLocaleString('pt-BR',{maximumFractionDigits:d==null?0:d}); }
function tpcCurto(t){ return String(t||'').replace(/^[A-Z]{1,4}\d{3,6}\s*[-—]\s*/,'').replace(/^ARGAMASSA\s+/i,''); }
function tpcDados(){ const A=window.__agend; if(!A||!A.lido||!A.lido.a) return null;
  const D=cgdDados(), R=(()=>{ try{ return anlDados(); }catch(e){ return null; } })(), h=hojeStr(), ds=D.ds, LT=linhasOrd();
  const lin=c=>{ const ls=cgdLinhas(c); return ls.find(l=>LT.includes(l))||ls[0]||''; };
  const its=Object.values(D.m).map(o=>{ const x=R&&R.por[o.c], saldo=x?Math.max(0,+x.base||0):null, q0=o.q[0]||0, q1=o.q[1]||0;
    return {o,c:o.c,d:o.d||(x&&x.d)||'',un:o.un,q0,q1,saldo,dep0:saldo==null?null:saldo-q0,dep1:saldo==null?null:saldo-q0-q1,l:lin(o.c)}; }).filter(i=>i.q0||i.q1);
  const pal=xs=>{ try{ const P=window.Painel; return P&&P.agSomaItens?P.agSomaItens(xs):null; }catch(e){ return null; } };
  const lado=(xs,k)=>{ const q=i=>k?i.q1:i.q0, ys=xs.filter(i=>q(i)>0), r=pal(ys.map(i=>({c:i.c,d:i.d,un:i.un,q:q(i)}))), cg=new Set();
    ys.forEach(i=>i.o.cargas.filter(z=>z.k===k).forEach(z=>cg.add(z.carga||z.id)));
    return {sc:ys.filter(i=>String(i.un||'').toUpperCase()==='SC').reduce((a,i)=>a+q(i),0),pal:r&&r.pal>0?r.pal:0,cargas:cg.size,mat:ys.length}; };
  const abertas=(typeof ordAbertas==='function'?ordAbertas():(S.ordens||[]).filter(o=>o.status==='aberta'));
  const ordDe=c=>abertas.filter(o=>codigoDe(o)===c).map(o=>({o,pend:Math.max(0,(+o.total||0)-entregueDe(o))})).filter(z=>z.pend>0).sort((a,b)=>dataEf(a.o).localeCompare(dataEf(b.o)));
  const feitoHoje=l=>{ let t=0; (S.entregas||[]).forEach(e=>{ if(e.anula||e.anulada||!e.em||hojeStr(new Date(e.em))!==h) return; const o=ordById(e.ordem); if((o&&o.linha||e.linha)===l) t+=+e.qtd||0; }); return t; };
  const linhas=LT.concat(its.some(i=>!i.l)?['']:[]).map(l=>{ const xs=its.filter(i=>i.l===l);
    const falta=xs.filter(i=>i.dep1!=null&&i.dep1<0).map(i=>{ const os=ordDe(i.c), pend=os.reduce((a,z)=>a+z.pend,0), f=-i.dep1; return Object.assign({},i,{falta:f,hoje:i.dep0<0,os,pend,cobre:pend>=f}); }).sort((a,b)=>(b.hoje-a.hoje)||b.falta-a.falta);
    const hoje=l?abertas.filter(o=>o.linha===l&&ateIni(o)===h).sort((a,b)=>((+a.seq||1e9)-(+b.seq||1e9))):[];
    let agora=null; try{ if(l&&typeof gxLinhaAgora==='function') agora=gxLinhaAgora(l); }catch(e){}
    return {l,c0:lado(xs,0),c1:lado(xs,1),falta,hoje,agora,feito:l?feitoHoje(l):0}; }).filter(L=>L.l||L.c0.mat||L.c1.mat||L.falta.length);
  return {ds,linhas,its}; }
/* 14/12 12h14 ("essa parte é essencial, como podemos incluir?", foto da tela Cargas do dia da Análise): o Controle PCP tem 2 visões —
   "Por linha" (os cartões) e "Cargas do dia" (a tela inteira das Cargas do dia: dias, totais, empresas, sem saldo, filtros de empresa e linha,
   a tabela e o PDF), numa área que rola dentro da TV. A escolha fica guardada no aparelho (tpcVis). */
S.tpcVis=(()=>{ try{ return localStorage.getItem('tpcVis')||'lin'; }catch(e){ return 'lin'; } })();
const tpcSeg=()=>`<nav class="tpc-seg" aria-label="Visão">${[['lin','Por linha'],['cgd','Cargas do dia']].map(([v,t])=>`<button type="button" data-act="tpc-vis" data-v="${v}" aria-pressed="${S.tpcVis===v}">${t}</button>`).join('')}</nav>`;
function tvPcp(){ const X=tpcDados(); if(!X) return {k:'',h:'<p class="bd-tvvz">Carregando os agendamentos…</p>'};
  if(S.tpcVis==='cgd'){ let c=''; try{ c=vCgd(); }catch(e){ console.warn('[tv pcp] cargas do dia',e); c='<section class="card"><div class="empty">Não foi possível montar as Cargas do dia.</div></section>'; }
    Promise.resolve().then(tpcCabe); setTimeout(tpcCabe,250);
    const ds=X.ds, cg=k=>{ const s0=new Set(); X.its.forEach(i=>i.o.cargas.filter(z=>z.k===k).forEach(z=>s0.add(z.carga||z.id))); return s0.size; };
    return {k:`<span>Cargas hoje <b>${cg(0)}</b></span><span>Amanhã <b>${cg(1)}</b></span>`,h:`<div class="tpc tpc-cv">${tpcSeg()}<div class="tpc-cgw">${c}</div></div>`}; }
  const {ds,linhas}=X, nmD=d=>(AGP_DS?AGP_DS[new Date(d+'T12:00:00').getDay()]+' ':'')+dm(d);
  const tot=k=>linhas.reduce((a,L)=>{ const c=k?L.c1:L.c0; a.pal+=c.pal; a.sc+=c.sc; return a; },{pal:0,sc:0});
  const cgT=k=>{ const s=new Set(); X.its.forEach(i=>i.o.cargas.filter(z=>z.k===k).forEach(z=>s.add(z.carga||z.id))); return s.size; };
  const t0=tot(0), t1=tot(1), nf=linhas.reduce((a,L)=>a+L.falta.length,0), nfH=linhas.reduce((a,L)=>a+L.falta.filter(f=>f.hoje).length,0), sem=linhas.reduce((a,L)=>a+L.falta.filter(f=>!f.os.length).length,0), curta=linhas.reduce((a,L)=>a+L.falta.filter(f=>f.os.length&&!f.cobre).length,0), feito=linhas.reduce((a,L)=>a+L.feito,0);
  const k=`<span>Cargas hoje <b>${cgT(0)}</b></span><span>Amanhã <b>${cgT(1)}</b></span><span>Falta produzir <b>${nf}</b></span><span>Feito hoje <b>${tpcN(feito)} sc</b></span>`;
  const st=a=>a?`<span class="tpc-st ${a.c}">${esc(a.st)}</span>`:'';
  const cgTile=(rot,c,d)=>`<div class="tpc-cg${c.mat?'':' vz'}"><small>${esc(rot)} <i>${esc(nmD(d))}</i></small>${c.mat?`<b class="num">${c.pal?tpcN(c.pal,1)+' <em>pal.</em>':tpcN(c.sc)+' <em>sc</em>'}</b><span>${c.pal?tpcN(c.sc)+' sc · ':''}${c.cargas} carga${c.cargas===1?'':'s'} · ${c.mat} ite${c.mat===1?'m':'ns'}</span>`:'<b>—</b><span>nada para carregar</span>'}</div>`;
  const ordL=o=>{ const f=entregueDe(o), t=+o.total||0, pc=t?Math.min(100,f/t*100):0; return `<button type="button" class="tpc-op" data-act="tpc-op" data-v="${esc(o._id)}" title="${esc(o.produto||'')}"><span class="tpc-on num">${esc(String(o.num))}</span><span class="tpc-od">${esc(tpcCurto(o.produto))}</span><span class="tpc-ob"><i style="width:${pc.toFixed(0)}%"></i></span><span class="tpc-oq num">${tpcN(f)}/${tpcN(t)}</span></button>`; };
  const falL=f=>`<button type="button" class="tpc-fl${f.hoje?' hj':''}" data-act="cgd-it" data-c="${esc(f.c)}" title="${esc(f.d)}"><span class="tpc-fc"><b>${esc(f.c)}</b><small>${esc(tpcCurto(f.d))}</small></span><span class="tpc-fq num">−${tpcN(f.falta)} <small>${esc(String(f.un||'').toLowerCase())}</small><small class="tpc-fd">${f.hoje?'já hoje':'amanhã'}</small></span>
    <span class="tpc-fo">${f.os.length?`<b class="${f.cobre?'ok':'pa'}">OP ${esc(f.os.map(z=>z.o.num).slice(0,2).join(', '))}${f.os.length>2?' +'+(f.os.length-2):''}</b><small>${f.cobre?'cobre':'cobre '+tpcN(f.pend)+' de '+tpcN(f.falta)}</small>`:'<b class="sem">sem ordem</b>'}</span></button>`;
  const card=(L,mx0)=>{ const mx=S.tpcAb&&S.tpcAb[L.l]?99:mx0; return `<section class="tpc-l"><header><h3>${esc(L.l||'Sem linha')}</h3>${st(L.agora)}</header>
    ${L.l?`<div class="tpc-ag">${L.agora&&L.agora.t?`<p class="tpc-at">${esc(L.agora.t)}${L.agora.s?` <small>${esc(L.agora.s)}</small>`:''}</p>`:''}
      <div class="tpc-sec"><b>Ordens de hoje</b><span class="num">feito hoje ${tpcN(L.feito)} sc</span></div>${L.hoje.length?L.hoje.slice(0,mx).map(ordL).join('')+(L.hoje.length>mx?`<button type="button" class="tpc-mais" data-act="tpc-mais" data-v="${esc(L.l)}">+${L.hoje.length-mx} ordem${L.hoje.length-mx===1?'':'s'}</button>`:''):'<p class="tpc-vz">Nenhuma ordem para hoje.</p>'}</div>`:''}
    <div class="tpc-sec"><b>Cargas</b></div><div class="tpc-cgs">${cgTile('Hoje',L.c0,ds[0])}${cgTile('Amanhã',L.c1,ds[1])}</div>
    <div class="tpc-sec"><b>Falta produzir</b><span>${L.falta.length?L.falta.length+' ite'+(L.falta.length===1?'m':'ns'):''}</span></div>${L.falta.length?L.falta.slice(0,mx+1).map(falL).join('')+(L.falta.length>mx+1?`<button type="button" class="tpc-mais" data-act="tpc-mais" data-v="${esc(L.l)}">+${L.falta.length-mx-1} ite${L.falta.length-mx-1===1?'m':'ns'}</button>`:''):'<p class="tpc-vz ok">✓ O saldo cobre as cargas de hoje e amanhã.</p>'}${mx===99?`<button type="button" class="tpc-mais" data-act="tpc-mais" data-v="${esc(L.l)}">mostrar menos</button>`:''}</section>`; };
  const res=`<div class="tpc-res"><div><small>Carregar hoje</small><b class="num">${t0.pal?tpcN(t0.pal,1)+' pal.':tpcN(t0.sc)+' sc'}</b><span>${tpcN(t0.sc)} sc · ${cgT(0)} carga${cgT(0)===1?'':'s'}</span></div><div><small>Carregar amanhã</small><b class="num">${t1.pal?tpcN(t1.pal,1)+' pal.':tpcN(t1.sc)+' sc'}</b><span>${tpcN(t1.sc)} sc · ${cgT(1)} carga${cgT(1)===1?'':'s'}</span></div>
    <div class="${nfH?'at':''}"><small>Sem saldo para hoje</small><b class="num">${nfH}</b><span>${nf} até amanhã</span></div><div class="${sem?'at':''}"><small>Sem ordem aberta</small><b class="num">${sem}</b><span>${sem?'precisa abrir ordem':nf?'todas com ordem':'nada faltando'}${curta?' · '+curta+' com ordem menor':''}</span></div><div><small>Feito hoje</small><b class="num">${tpcN(feito)} sc</b><span>todas as linhas</span></div></div>`;
  /* 14/12 12h10 ("está cortando as outras linhas"): todas as linhas numa fileira (até 6; mais que isso, 2 fileiras), linha sem nada hoje
     e amanhã vira só o nome numa faixa, e a tela toda diminui a letra até caber em cima do rodapé (tpcCabe) */
  const vazia=L=>L.l&&!L.c0.mat&&!L.c1.mat&&!L.falta.length&&!L.hoje.length&&(!L.agora||L.agora.c==='neu');
  const vis=linhas.filter(L=>!vazia(L)), par=linhas.filter(vazia), n=vis.length, cols=n<=6?n:Math.ceil(n/2), mx=n>4?4:5;
  Promise.resolve().then(tpcCabe); setTimeout(tpcCabe,250);
  /* 14/12 12h52 ("ficou muito pequeno, acho que pode ser por linha e eu vou mudando de linha"): uma linha por vez, grande, com os botões
     das linhas em cima (bolinha = situação, número = itens faltando); ← → também trocam. A linha escolhida fica guardada no aparelho (tpcLin). */
  const LS=linhas.filter(L=>L.l||!vazia(L)); let sel=LS.find(L=>L.l===S.tpcLin); if(!sel) sel=vis[0]||LS[0];
  const chipL=L=>`<button type="button" data-act="tpc-lin" data-v="${esc(L.l)}" aria-pressed="${L===sel}" class="${vazia(L)?'vz':''}"><i class="tpc-dot ${L.agora?L.agora.c:'neu'}"></i>${esc(L.l||'Sem linha')}${L.falta.length?`<small>${L.falta.length}</small>`:''}</button>`;
  return {k,h:`<div class="tpc">${tpcSeg()}${res}<nav class="tpc-lsel" aria-label="Linha">${LS.map(chipL).join('')}</nav>${sel?cardG(sel):''}</div>`}; }
function cardG(L){ const st=a=>a?`<span class="tpc-st ${a.c}">${esc(a.st)}</span>`:'';
  const ordL=o=>{ const f=entregueDe(o), t=+o.total||0, pc=t?Math.min(100,f/t*100):0; return `<button type="button" class="tpc-op" data-act="tpc-op" data-v="${esc(o._id)}" title="${esc(o.produto||'')}"><span class="tpc-on num">${esc(String(o.num))}</span><span class="tpc-od">${esc(tpcCurto(o.produto))}</span><span class="tpc-ob"><i style="width:${pc.toFixed(0)}%"></i></span><span class="tpc-oq num">${tpcN(f)}/${tpcN(t)}</span></button>`; };
  const ds=tpcDados().ds, nmD=d=>(AGP_DS?AGP_DS[new Date(d+'T12:00:00').getDay()]+' ':'')+dm(d);
  const cgTile=(rot,c,d)=>`<div class="tpc-cg${c.mat?'':' vz'}"><small>${esc(rot)} <i>${esc(nmD(d))}</i></small>${c.mat?`<b class="num">${c.pal?tpcN(c.pal,1)+' <em>pal.</em>':tpcN(c.sc)+' <em>sc</em>'}</b><span>${c.pal?tpcN(c.sc)+' sc · ':''}${c.cargas} carga${c.cargas===1?'':'s'} · ${c.mat} ite${c.mat===1?'m':'ns'}</span>`:'<b>—</b><span>nada para carregar</span>'}</div>`;
  const falL=f=>`<button type="button" class="tpc-fl${f.hoje?' hj':''}" data-act="cgd-it" data-c="${esc(f.c)}" title="${esc(f.d)}"><span class="tpc-fc"><b>${esc(f.c)}</b><small>${esc(tpcCurto(f.d))}</small></span><span class="tpc-fq num">−${tpcN(f.falta)} <small>${esc(String(f.un||'').toLowerCase())}</small><small class="tpc-fd">${f.hoje?'já hoje':'amanhã'}</small></span>
    <span class="tpc-fo">${f.os.length?`<b class="${f.cobre?'ok':'pa'}">OP ${esc(f.os.map(z=>z.o.num).slice(0,2).join(', '))}${f.os.length>2?' +'+(f.os.length-2):''}</b><small>${f.cobre?'cobre':'cobre '+tpcN(f.pend)+' de '+tpcN(f.falta)}</small>`:'<b class="sem">sem ordem</b>'}</span></button>`;
  return `<section class="tpc-g"><header><h3>${esc(L.l||'Sem linha')}</h3>${st(L.agora)}${L.agora&&L.agora.t?`<p class="tpc-at">${esc(L.agora.t)}${L.agora.s?` <small>${esc(L.agora.s)}</small>`:''}</p>`:''}</header>
    <div class="tpc-gc"><div class="tpc-gb"><div class="tpc-sec"><b>Ordens de hoje</b><span class="num">feito hoje ${tpcN(L.feito)} sc</span></div>${L.l?(L.hoje.length?L.hoje.map(ordL).join(''):'<p class="tpc-vz">Nenhuma ordem para hoje.</p>'):'<p class="tpc-vz">—</p>'}</div>
    <div class="tpc-gb"><div class="tpc-sec"><b>Cargas</b></div><div class="tpc-cgs v">${cgTile('Hoje',L.c0,ds[0])}${cgTile('Amanhã',L.c1,ds[1])}</div></div>
    <div class="tpc-gb"><div class="tpc-sec"><b>Falta produzir</b><span>${L.falta.length?L.falta.length+' ite'+(L.falta.length===1?'m':'ns'):''}</span></div>${L.falta.length?L.falta.map(falL).join(''):'<p class="tpc-vz ok">✓ O saldo cobre as cargas de hoje e amanhã.</p>'}</div></div></section>`; }
S.tpcLin=(()=>{ try{ return localStorage.getItem('tpcLin')||''; }catch(e){ return ''; } })();
document.addEventListener('keydown',ev=>{ if(!document.querySelector('.tpc-lsel')||document.querySelector('dialog[open]')) return; const a=document.activeElement; if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)) return;
  if(ev.key!=='ArrowRight'&&ev.key!=='ArrowLeft') return; const bs=[...document.querySelectorAll('.tpc-lsel button')], i=bs.findIndex(b=>b.getAttribute('aria-pressed')==='true'); if(!bs.length) return; ev.preventDefault();
  const b=bs[(i+(ev.key==='ArrowRight'?1:-1)+bs.length)%bs.length]; S.tpcLin=b.dataset.v; try{ localStorage.setItem('tpcLin',S.tpcLin); }catch(e){} render(); });
function tpcCabe(){ let st=document.getElementById('tpc-fit'); if(!st){ st=document.createElement('style'); st.id='tpc-fit'; document.head.appendChild(st); }
  const el=document.querySelector('.tpc'); if(!el||innerWidth<760){ if(st.textContent) st.textContent=''; return; }
  const ftp=document.querySelector('.bd-tvf'), lim0=innerHeight-(ftp?ftp.offsetHeight:0)-24; /* pela altura da janela: o rodapé desce junto se a lista crescer */
  /* 14/12 13h08 ("Cargas do dia também está pequeno"): a tela das Cargas do dia é feita em px para o computador; na TV ganha zoom pela largura da tela (1450px = 1×, até 1,6×; 1920 ≈ 1,3×) */
  const w=el.querySelector('.tpc-cgw'); if(w){ const z=Math.max(1,Math.min(1.6,innerWidth/1450)).toFixed(2); const css=`.tpc-cgw{height:${Math.max(200,Math.floor(lim0-w.getBoundingClientRect().top))}px}.tpc-cgw>*{zoom:${z}}`; if(st.textContent!==css) st.textContent=css; return; }
  const ft=document.querySelector('.bd-tvf'), lim=(ft?ft.getBoundingClientRect().top:innerHeight)-8; let f=1, css='';
  st.textContent=''; while(el.getBoundingClientRect().bottom>lim&&f>0.56){ f=Math.round((f-0.04)*100)/100; css=`.tpc{font-size:${f}em}`; st.textContent=css; } }
addEventListener('resize',()=>{ if(document.querySelector('.tpc')) tpcCabe(); });
/* 14/12 12h10 ("quando eu aperto na ordem sai da tela de TV"): a ordem abre numa janela por cima da TV, sem sair dela */
let tpcJan=null;
function tpcOrdem(id){ const o=ordById(id), P=window.Painel; if(!o||!P||!P.ui||!P.ui.janela) return; try{ if(tpcJan) tpcJan.fechar(); }catch(e){}
  const un=typeof ttUn==='function'?ttUn(o):'sc', f=entregueDe(o), t=+o.total||0, pc=t?Math.min(100,f/t*100):0, h=hojeStr();
  const es=entregasDe(o._id).filter(e=>!e.anulada&&!e.anula).sort((a,b)=>String(b.em).localeCompare(String(a.em))), eh=es.filter(e=>e.em&&hojeStr(new Date(e.em))===h), fh=eh.reduce((a,e)=>a+(+e.qtd||0),0);
  const roda=(()=>{ try{ const r=ordemRodando(o.linha); return !!r&&r._id===o._id; }catch(e){ return false; } })();
  const cod=codigoDe(o), it=(()=>{ try{ return tpcDados().its.find(i=>i.c===cod); }catch(e){ return null; } })();
  const tile=(r,v,sub)=>`<div class="tpo-t"><small>${esc(r)}</small><b class="num">${v}</b>${sub?`<span>${esc(sub)}</span>`:''}</div>`;
  const corpo=`<div class="tpo"><div class="tpo-h"><span class="tpc-st ${roda?'ok':''}">${roda?'Produzindo agora':o.status==='aberta'?'Aberta':esc(o.status||'')}</span><span>${esc(o.linha||'')} · ${esc(dm(dataEf(o)))}${o.turno?' · '+esc(o.turno):''}</span></div>
    <div class="tpo-bar"><i style="width:${pc.toFixed(0)}%"></i></div>
    <div class="tpo-ts">${tile('Feito',tpcN(f)+' <i>'+esc(un)+'</i>',tpcN(pc)+'% da ordem')}${tile('Total',tpcN(t)+' <i>'+esc(un)+'</i>','')}${tile('Falta',tpcN(Math.max(0,t-f))+' <i>'+esc(un)+'</i>','')}${tile('Feito hoje',tpcN(fh)+' <i>'+esc(un)+'</i>',eh.length+' apontamento'+(eh.length===1?'':'s'))}</div>
    ${it?`<p class="tpo-cg">Nas cargas: <b>${tpcN(it.q0)}</b> hoje e <b>${tpcN(it.q1)}</b> amanhã${it.saldo!=null?` · saldo da base <b>${tpcN(it.saldo)}</b>`:''}${it.dep1!=null&&it.dep1<0?` · <b>falta ${tpcN(-it.dep1)}</b> até amanhã`:''}</p>`:''}
    <h3>Últimos apontamentos</h3>${es.length?`<div class="tpo-es">${es.slice(0,8).map(e=>`<div><span>${esc(dm(hojeStr(new Date(e.em))))} ${esc(new Date(e.em).toTimeString().slice(0,5))}</span><b class="num">${tpcN(e.qtd)} ${esc(un)}</b></div>`).join('')}</div>`:'<p class="tpc-vz">Nenhum apontamento ainda.</p>'}</div>`;
  tpcJan=P.ui.janela({id:'tpc-jan',tit:'OP '+o.num+' · '+tpcCurto(o.produto),sub:cod,corpo,foco:false,aoFechar:()=>{ tpcJan=null; }}); }
/* 14/12 13h11 ("esse está muito pequeno também", foto da janela da OP): na TV as janelas (da OP e do material) ganham zoom pela largura
   da tela (1150px = 1×, até 1,7×; 1920 ≈ 1,67×), com a altura máxima corrigida para não passar da tela */
function tpcJanZoom(){ let st=document.getElementById('tpc-jan-z'); if(!st){ st=document.createElement('style'); st.id='tpc-jan-z'; document.head.appendChild(st); }
  const z=innerWidth<760?1:Math.max(1,Math.min(1.7,innerWidth/1150)), css=z>1?`body.bd-tvon dialog.pc-jan:not(.gaveta){zoom:${z.toFixed(2)};max-height:${Math.floor(innerHeight*.94/z)}px}`:''; if(st.textContent!==css) st.textContent=css; }
tpcJanZoom(); addEventListener('resize',tpcJanZoom);
S.tpcAb=S.tpcAb||{};
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act="tpc-op"],[data-act="tpc-mais"],[data-act="tpc-vis"],[data-act="tpc-lin"]'); if(!b) return; ev.preventDefault(); ev.stopPropagation();
  if(b.dataset.act==='tpc-op') tpcOrdem(b.dataset.v);
  else if(b.dataset.act==='tpc-lin'){ S.tpcLin=b.dataset.v; try{ localStorage.setItem('tpcLin',S.tpcLin); }catch(e){} render(); }
  else if(b.dataset.act==='tpc-vis'){ S.tpcVis=b.dataset.v==='cgd'?'cgd':'lin'; try{ localStorage.setItem('tpcVis',S.tpcVis); }catch(e){} render(); } else { const l=b.dataset.v; S.tpcAb[l]=!S.tpcAb[l]; render(); } },true);
try{ window.Painel=window.Painel||{}; window.Painel.tvPcp=()=>{ try{ return tvPcp(); }catch(e){ console.warn('[tv pcp]',e); return {k:'',h:'<p class="bd-tvvz">Não foi possível montar o Controle PCP.</p>'}; } }; }catch(e){}
document.head.insertAdjacentHTML('beforeend',`<style id="tpc-css">
.tpc{display:flex;flex-direction:column;gap:.8em;padding:.2em 0 .6em}
.tpc-res{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:.6em}.tpc-res>div{border:1px solid rgba(127,140,150,.28);border-radius:.6em;padding:.55em .8em;background:rgba(127,140,150,.07)}
.tpc-res small{display:block;font-size:.72em;font-weight:700;letter-spacing:.04em;text-transform:uppercase;opacity:.75}.tpc-res b{display:block;font-size:1.6em;line-height:1.15;font-weight:800}.tpc-res span{font-size:.78em;opacity:.75}.tpc-res .at b{color:#d38a12}
.tpc-ls{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:.7em;align-items:start}
.tpc-l{border:1px solid rgba(127,140,150,.28);border-radius:.7em;padding:.7em .85em;background:rgba(127,140,150,.06);display:flex;flex-direction:column;gap:.35em;min-width:0}
.tpc-l header{display:flex;align-items:center;justify-content:space-between;gap:.5em}.tpc-l h3{margin:0;font-size:1.3em;font-weight:800}
.tpc-st{font-size:.72em;font-weight:800;text-transform:uppercase;letter-spacing:.04em;padding:.2em .6em;border-radius:999px;background:rgba(127,140,150,.18)}.tpc-st.ok{background:rgba(46,158,91,.18);color:#2e9e5b}.tpc-st.crit{background:rgba(211,138,18,.2);color:#d38a12}.tpc-st.info{background:rgba(79,163,209,.2);color:#3d8fbd}
.tpc-at{margin:0;font-size:.85em;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tpc-at small{opacity:.7;font-weight:500}
.tpc-sec{display:flex;justify-content:space-between;align-items:baseline;margin-top:.45em;padding-top:.4em;border-top:1px dashed rgba(127,140,150,.3);font-size:.78em}.tpc-sec b{text-transform:uppercase;letter-spacing:.05em;opacity:.8}.tpc-sec span{opacity:.75}
.tpc-op,.tpc-fl{display:grid;align-items:center;gap:.5em;width:100%;text-align:left;font:inherit;color:inherit;background:transparent;border:0;border-radius:.4em;padding:.28em .3em;cursor:pointer}.tpc-op:hover,.tpc-fl:hover{background:rgba(127,140,150,.12)}
.tpc-op{grid-template-columns:auto minmax(0,1fr) 3.5em auto;font-size:.82em}.tpc-on{font-weight:800}.tpc-od{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tpc-ob{height:.45em;border-radius:.25em;background:rgba(127,140,150,.25);overflow:hidden}.tpc-ob i{display:block;height:100%;background:#2e9e5b}.tpc-oq{font-weight:700;white-space:nowrap}
.tpc-cgs{display:grid;grid-template-columns:1fr 1fr;gap:.45em}.tpc-cg{border-radius:.5em;padding:.4em .6em;background:rgba(127,140,150,.1)}.tpc-cg small{display:block;font-size:.72em;font-weight:700;text-transform:uppercase;letter-spacing:.04em;opacity:.8}.tpc-cg small i{font-style:normal;font-weight:500;text-transform:none;letter-spacing:0}
.tpc-cg b{display:block;font-size:1.35em;font-weight:800;line-height:1.2}.tpc-cg b em{font-style:normal;font-size:.6em;font-weight:700;opacity:.8}.tpc-cg span{font-size:.72em;opacity:.75}.tpc-cg.vz b,.tpc-cg.vz span{opacity:.45}
.tpc-fl{grid-template-columns:minmax(0,1fr) auto auto;font-size:.84em;border-left:3px solid rgba(127,140,150,.35);border-radius:0 .4em .4em 0;padding-left:.5em}.tpc-fl.hj{border-left-color:#d38a12}
.tpc-fc{min-width:0}.tpc-fc b{display:block}.tpc-fc small{display:block;font-size:.8em;opacity:.7;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tpc-fq{text-align:right;font-weight:800;white-space:nowrap}.tpc-fq small{font-weight:600;opacity:.7}.tpc-fd{display:block;font-size:.72em;font-weight:600;opacity:.7}
.tpc-fo{text-align:right;min-width:6.5em}.tpc-fo b{display:block;font-size:.85em;white-space:nowrap}.tpc-fo b.ok{color:#2e9e5b}.tpc-fo b.pa{color:#d38a12}.tpc-fo b.sem{display:inline-block;padding:.1em .5em;border-radius:999px;border:1px solid currentColor;opacity:.85}.tpc-fo small{display:block;font-size:.72em;opacity:.7}
.tpo{display:flex;flex-direction:column;gap:12px;font-size:15px}.tpo-h{display:flex;gap:10px;align-items:center;color:var(--muted)}.tpo-h .tpc-st{font-size:12px}
.tpo-bar{height:10px;border-radius:5px;background:var(--surface-2,#eef1f3);overflow:hidden}.tpo-bar i{display:block;height:100%;background:#2e9e5b}
.tpo-ts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.tpo-t{border:1px solid var(--line);border-radius:10px;padding:8px 12px}.tpo-t small{display:block;font-size:12px;color:var(--muted);font-weight:600}.tpo-t b{font-size:22px}.tpo-t b i{font-style:normal;font-size:13px;color:var(--muted)}.tpo-t span{display:block;font-size:12px;color:var(--muted)}
.tpo-cg{margin:0;font-size:14px}.tpo h3{margin:4px 0 0;font-size:13px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted)}.tpo-es div{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--line)}
@media (max-width:640px){ .tpo-ts{grid-template-columns:1fr 1fr} }
.tpc-seg{display:flex;gap:.3em;align-self:flex-start;background:rgba(127,140,150,.12);border-radius:999px;padding:.2em}.tpc-seg button{font:inherit;font-size:.85em;font-weight:700;color:inherit;opacity:.75;background:none;border:0;border-radius:999px;padding:.35em 1.1em;cursor:pointer}.tpc-seg button[aria-pressed="true"]{opacity:1;background:#2f6f97;color:#fff}
.tpc-cgw{overflow-y:auto;overflow-x:hidden;border-radius:.6em;background:#eef2f5;color:#1d2b33;padding:10px;font-size:15px;scrollbar-width:thin}.tpc-cgw .card{margin-bottom:10px}body.bd-tvon [data-act="cgd-anl"]{display:none}.tpc-cgw .cgd-tt .sub{display:none}.tpc-cgw .cgd-top{gap:10px;padding:14px 18px}.tpc-cgw .agp-t thead th{position:sticky;top:0;z-index:1;background:#f4f6f8}
.tpc-lsel{display:flex;flex-wrap:wrap;gap:.4em}.tpc-lsel button{font:inherit;font-size:1em;font-weight:700;color:inherit;background:rgba(127,140,150,.1);border:1px solid rgba(127,140,150,.3);border-radius:999px;padding:.35em .9em;cursor:pointer;display:inline-flex;align-items:center;gap:.4em}
.tpc-lsel button[aria-pressed="true"]{background:#2f6f97;border-color:#2f6f97;color:#fff}.tpc-lsel button.vz{opacity:.55}.tpc-lsel small{font-size:.75em;font-weight:800;background:#d38a12;color:#fff;border-radius:999px;padding:0 .45em}
.tpc-dot{width:.6em;height:.6em;border-radius:50%;background:rgba(127,140,150,.6)}.tpc-dot.ok{background:#2e9e5b}.tpc-dot.crit{background:#d38a12}.tpc-dot.info{background:#3d8fbd}
.tpc-g{border:1px solid rgba(127,140,150,.28);border-radius:.8em;padding:.9em 1.1em;background:rgba(127,140,150,.06);font-size:1.25em}
.tpc-g header{display:flex;align-items:center;gap:.7em;flex-wrap:wrap}.tpc-g h3{margin:0;font-size:1.5em;font-weight:800}.tpc-g header .tpc-at{flex-basis:100%;font-size:.95em;white-space:normal}
.tpc-gc{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.6fr) minmax(0,1.25fr);gap:1.2em;margin-top:.4em}.tpc-gb{min-width:0}.tpc-cgs.v{grid-template-columns:1fr;gap:.5em}.tpc-cgs.v .tpc-cg b{font-size:1.6em}
@media (max-width:1100px){ .tpc-gc{grid-template-columns:1fr 1fr} .tpc-gb:last-child{grid-column:1/-1} }
@media (max-width:760px){ .tpc-gc{grid-template-columns:1fr} .tpc-g{font-size:1em} }
.tpc-par{margin:0;font-size:.8em;opacity:.75}.tpc-mais{font:inherit;color:inherit;background:none;border:0;cursor:pointer;text-decoration:underline}
.tpc-vz{margin:.2em 0;font-size:.8em;opacity:.65}.tpc-vz.ok{color:#2e9e5b;opacity:1;font-weight:600}.tpc-mais{font-size:.75em;opacity:.7;padding-left:.3em}
@media (max-width:1100px){ .tpc-ls{grid-template-columns:repeat(2,minmax(0,1fr))} .tpc-res{grid-template-columns:repeat(3,minmax(0,1fr))} }
@media (max-width:760px){ .tpc-ls{grid-template-columns:1fr} .tpc-res{grid-template-columns:1fr 1fr} .tpc{font-size:15px} }
</style>`);
