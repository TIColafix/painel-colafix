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
function tvPcp(){ const X=tpcDados(); if(!X) return {k:'',h:'<p class="bd-tvvz">Carregando os agendamentos…</p>'};
  const {ds,linhas}=X, nmD=d=>(AGP_DS?AGP_DS[new Date(d+'T12:00:00').getDay()]+' ':'')+dm(d);
  const tot=k=>linhas.reduce((a,L)=>{ const c=k?L.c1:L.c0; a.pal+=c.pal; a.sc+=c.sc; return a; },{pal:0,sc:0});
  const cgT=k=>{ const s=new Set(); X.its.forEach(i=>i.o.cargas.filter(z=>z.k===k).forEach(z=>s.add(z.carga||z.id))); return s.size; };
  const t0=tot(0), t1=tot(1), nf=linhas.reduce((a,L)=>a+L.falta.length,0), nfH=linhas.reduce((a,L)=>a+L.falta.filter(f=>f.hoje).length,0), sem=linhas.reduce((a,L)=>a+L.falta.filter(f=>!f.os.length).length,0), curta=linhas.reduce((a,L)=>a+L.falta.filter(f=>f.os.length&&!f.cobre).length,0), feito=linhas.reduce((a,L)=>a+L.feito,0);
  const k=`<span>Cargas hoje <b>${cgT(0)}</b></span><span>Amanhã <b>${cgT(1)}</b></span><span>Falta produzir <b>${nf}</b></span><span>Feito hoje <b>${tpcN(feito)} sc</b></span>`;
  const st=a=>a?`<span class="tpc-st ${a.c}">${esc(a.st)}</span>`:'';
  const cgTile=(rot,c,d)=>`<div class="tpc-cg${c.mat?'':' vz'}"><small>${esc(rot)} <i>${esc(nmD(d))}</i></small>${c.mat?`<b class="num">${c.pal?tpcN(c.pal,1)+' <em>pal.</em>':tpcN(c.sc)+' <em>sc</em>'}</b><span>${c.pal?tpcN(c.sc)+' sc · ':''}${c.cargas} carga${c.cargas===1?'':'s'} · ${c.mat} ite${c.mat===1?'m':'ns'}</span>`:'<b>—</b><span>nada para carregar</span>'}</div>`;
  const ordL=o=>{ const f=entregueDe(o), t=+o.total||0, pc=t?Math.min(100,f/t*100):0; return `<button type="button" class="tpc-op" data-act="anl-ordem" data-id="${esc(o._id)}" title="${esc(o.produto||'')}"><span class="tpc-on num">${esc(String(o.num))}</span><span class="tpc-od">${esc(tpcCurto(o.produto))}</span><span class="tpc-ob"><i style="width:${pc.toFixed(0)}%"></i></span><span class="tpc-oq num">${tpcN(f)}/${tpcN(t)}</span></button>`; };
  const falL=f=>`<button type="button" class="tpc-fl${f.hoje?' hj':''}" data-act="cgd-it" data-c="${esc(f.c)}" title="${esc(f.d)}"><span class="tpc-fc"><b>${esc(f.c)}</b><small>${esc(tpcCurto(f.d))}</small></span><span class="tpc-fq num">−${tpcN(f.falta)} <small>${esc(String(f.un||'').toLowerCase())}</small><small class="tpc-fd">${f.hoje?'já hoje':'amanhã'}</small></span>
    <span class="tpc-fo">${f.os.length?`<b class="${f.cobre?'ok':'pa'}">OP ${esc(f.os.map(z=>z.o.num).slice(0,2).join(', '))}${f.os.length>2?' +'+(f.os.length-2):''}</b><small>${f.cobre?'cobre':'cobre '+tpcN(f.pend)+' de '+tpcN(f.falta)}</small>`:'<b class="sem">sem ordem</b>'}</span></button>`;
  const card=L=>`<section class="tpc-l"><header><h3>${esc(L.l||'Sem linha')}</h3>${st(L.agora)}</header>
    ${L.l?`<div class="tpc-ag">${L.agora&&L.agora.t?`<p class="tpc-at">${esc(L.agora.t)}${L.agora.s?` <small>${esc(L.agora.s)}</small>`:''}</p>`:''}
      <div class="tpc-sec"><b>Ordens de hoje</b><span class="num">feito hoje ${tpcN(L.feito)} sc</span></div>${L.hoje.length?L.hoje.slice(0,5).map(ordL).join('')+(L.hoje.length>5?`<small class="tpc-mais">+${L.hoje.length-5} ordens</small>`:''):'<p class="tpc-vz">Nenhuma ordem para hoje.</p>'}</div>`:''}
    <div class="tpc-sec"><b>Cargas</b></div><div class="tpc-cgs">${cgTile('Hoje',L.c0,ds[0])}${cgTile('Amanhã',L.c1,ds[1])}</div>
    <div class="tpc-sec"><b>Falta produzir</b><span>${L.falta.length?L.falta.length+' ite'+(L.falta.length===1?'m':'ns'):''}</span></div>${L.falta.length?L.falta.slice(0,6).map(falL).join('')+(L.falta.length>6?`<small class="tpc-mais">+${L.falta.length-6} itens</small>`:''):'<p class="tpc-vz ok">✓ O saldo cobre as cargas de hoje e amanhã.</p>'}</section>`;
  const res=`<div class="tpc-res"><div><small>Carregar hoje</small><b class="num">${t0.pal?tpcN(t0.pal,1)+' pal.':tpcN(t0.sc)+' sc'}</b><span>${tpcN(t0.sc)} sc · ${cgT(0)} carga${cgT(0)===1?'':'s'}</span></div><div><small>Carregar amanhã</small><b class="num">${t1.pal?tpcN(t1.pal,1)+' pal.':tpcN(t1.sc)+' sc'}</b><span>${tpcN(t1.sc)} sc · ${cgT(1)} carga${cgT(1)===1?'':'s'}</span></div>
    <div class="${nfH?'at':''}"><small>Sem saldo para hoje</small><b class="num">${nfH}</b><span>${nf} até amanhã</span></div><div class="${sem?'at':''}"><small>Sem ordem aberta</small><b class="num">${sem}</b><span>${sem?'precisa abrir ordem':nf?'todas com ordem':'nada faltando'}${curta?' · '+curta+' com ordem menor':''}</span></div><div><small>Feito hoje</small><b class="num">${tpcN(feito)} sc</b><span>todas as linhas</span></div></div>`;
  return {k,h:`<div class="tpc">${res}<div class="tpc-ls" style="--n:${Math.min(4,linhas.length)}">${linhas.map(card).join('')}</div></div>`}; }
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
.tpc-vz{margin:.2em 0;font-size:.8em;opacity:.65}.tpc-vz.ok{color:#2e9e5b;opacity:1;font-weight:600}.tpc-mais{font-size:.75em;opacity:.7;padding-left:.3em}
@media (max-width:1100px){ .tpc-ls{grid-template-columns:repeat(2,minmax(0,1fr))} .tpc-res{grid-template-columns:repeat(3,minmax(0,1fr))} }
@media (max-width:760px){ .tpc-ls{grid-template-columns:1fr} .tpc-res{grid-template-columns:1fr 1fr} .tpc{font-size:15px} }
</style>`);
