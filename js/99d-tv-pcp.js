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
/* 14/12 13h38 ("os dias de hoje e amanhã podem ser filtros de dia, pra gente ver o que falta produzir dos dias"): o Controle PCP por linha
   tem os dias (Hoje · próximo dia útil · o seguinte · "Até <3º dia>", como nas Cargas do dia). Para o dia escolhido: as cargas desse dia
   e o que falta produzir para elas = itens que saem nesse dia com saldo da base − tudo que sai de hoje até esse dia < 0 (falta = o que
   desse dia não está coberto; "já hoje" = já falta para as cargas de hoje). Dia guardado no aparelho (tpcDia). */
S.tpcDia=(()=>{ try{ const v=localStorage.getItem('tpcDia'); return v==='ac'?'ac':(v!=null&&+v>=0&&+v<=2?+v:0); }catch(e){ return 0; } })();
function tpcDados(k){ const A=window.__agend; if(!A||!A.lido||!A.lido.a) return null; if(k==null) k=S.tpcDia;
  const D=cgdDados(), R=(()=>{ try{ return anlDados(); }catch(e){ return null; } })(), h=hojeStr(), ds=D.ds, LT=linhasOrd();
  /* 15/12 11h07 ("não está puxando os itens de algumas linhas, ex. Linha 2 e Máquina 2 zerados"): o item ia só para a 1ª linha do cadastro;
     agora entra em TODAS as linhas que fazem o item (cadastro ou ordens). Os totais do topo contam cada item uma vez. */
  const linsDe=c=>{ const ls=cgdLinhas(c).filter(l=>LT.includes(l)); return ls; };
  const lin=c=>{ const ls=cgdLinhas(c); return ls.find(l=>LT.includes(l))||ls[0]||''; };
  const its=Object.values(D.m).map(o=>{ const x=R&&R.por[o.c], saldo=x?Math.max(0,+x.base||0):null, q=[o.q[0]||0,o.q[1]||0,o.q[2]||0];
    return {o,c:o.c,d:o.d||(x&&x.d)||'',un:o.un,q,q0:q[0],q1:q[1],saldo,l:lin(o.c),ls:linsDe(o.c)}; }).filter(i=>i.q[0]||i.q[1]||i.q[2]);
  const qd=(i,kk)=>kk==='ac'?i.q[0]+i.q[1]+i.q[2]:i.q[kk], cum=(i,kk)=>kk==='ac'?qd(i,'ac'):i.q.slice(0,kk+1).reduce((a,b)=>a+b,0);
  const pal=xs=>{ try{ const P=window.Painel; return P&&P.agSomaItens?P.agSomaItens(xs):null; }catch(e){ return null; } };
  const lado=(xs,kk)=>{ const ys=xs.filter(i=>qd(i,kk)>0), r=pal(ys.map(i=>({c:i.c,d:i.d,un:i.un,q:qd(i,kk)}))), cg=new Set();
    ys.forEach(i=>i.o.cargas.filter(z=>kk==='ac'||z.k===kk).forEach(z=>cg.add(z.carga||z.id)));
    /* 15/12 10h00 ("esse daqui tem que ajudar mais, ele só mostra um número e mais nada"): o quadro Cargas da linha agora traz o total em
       cada unidade (sc, fd, cx…), os itens (quanto vai em cada carga somado, e se o saldo cobre) e as cargas com o cliente */
    const un={}; ys.forEach(i=>{ const u=String(i.un||'').toUpperCase()||'UN'; un[u]=(un[u]||0)+qd(i,kk); });
    const cgs={}; ys.forEach(i=>i.o.cargas.filter(z=>kk==='ac'||z.k===kk).forEach(z=>{ const id=z.carga||z.id; const o=cgs[id]||(cgs[id]={n:z.carga||'',cli:z.cli||'',emp:z.emp||'',its:new Set(),k:z.k}); o.its.add(i.c); }));
    const itl=ys.map(i=>({c:i.c,d:i.d,un:i.un,q:qd(i,kk),ou:(i.ls||[]).filter(z=>z!==xs.__l),ok:i.saldo==null?null:i.saldo-cum(i,kk)>=0,falta:i.saldo==null?0:Math.max(0,Math.min(qd(i,kk),cum(i,kk)-i.saldo))})).sort((a,b)=>(a.ok===false?0:1)-(b.ok===false?0:1)||b.q-a.q);
    return {sc:ys.filter(i=>String(i.un||'').toUpperCase()==='SC').reduce((a,i)=>a+qd(i,kk),0),pal:r&&r.pal>0?r.pal:0,cargas:cg.size,mat:ys.length,un,itl,cgs:Object.values(cgs).map(o=>Object.assign(o,{n_it:o.its.size}))}; };
  const abertas=(typeof ordAbertas==='function'?ordAbertas():(S.ordens||[]).filter(o=>o.status==='aberta'));
  const ordDe=c=>abertas.filter(o=>codigoDe(o)===c).map(o=>({o,pend:Math.max(0,(+o.total||0)-entregueDe(o))})).filter(z=>z.pend>0).sort((a,b)=>dataEf(a.o).localeCompare(dataEf(b.o)));
  const feitoHoje=l=>{ let t=0; (S.entregas||[]).forEach(e=>{ if(e.anula||e.anulada||!e.em||hojeStr(new Date(e.em))!==h) return; const o=ordById(e.ordem); if((o&&o.linha||e.linha)===l) t+=+e.qtd||0; }); return t; };
  /* 17/12 ("vamos encontrar falhas nessas telas"): "feito hoje" por unidade (rejunte é fardo, não saco) */
  const feitoUn=l=>{ const m={}; (S.entregas||[]).forEach(e=>{ if(e.anula||e.anulada||!e.em||hojeStr(new Date(e.em))!==h) return; const o=ordById(e.ordem); if(l&&(o&&o.linha||e.linha)!==l) return; const u=(o&&typeof unidDe==='function'&&unidDe(o))||'SC'; m[u]=(m[u]||0)+(+e.qtd||0); }); return m; };
  const faltaDe=xs=>xs.filter(i=>i.saldo!=null&&qd(i,k)>0&&i.saldo-cum(i,k)<0).map(i=>{ const f=Math.min(qd(i,k),cum(i,k)-i.saldo), os=ordDe(i.c), pend=os.reduce((a,z)=>a+z.pend,0);
      return Object.assign({},i,{falta:f,hoje:i.saldo-i.q[0]<0,os,pend,cobre:pend>=f}); }).sort((a,b)=>(b.hoje-a.hoje)||b.falta-a.falta);
  const linhas=LT.concat(its.some(i=>!i.ls.length)?['']:[]).map(l=>{ const xs=its.filter(i=>l?i.ls.includes(l):!i.ls.length);
    const hoje=l?abertas.filter(o=>o.linha===l&&ateIni(o)===h).sort((a,b)=>((+a.seq||1e9)-(+b.seq||1e9))):[];
    let agora=null; try{ if(l&&typeof gxLinhaAgora==='function') agora=gxLinhaAgora(l); }catch(e){}
    xs.__l=l; const c=lado(xs,k); return {l,c,tem:xs.length>0,falta:faltaDe(xs),hoje,agora,feito:l?feitoHoje(l):0,feitoU:l?feitoUn(l):{}}; }).filter(L=>L.l||L.tem||L.falta.length);
  const cargasDia=kk=>{ const s0=new Set(); its.forEach(i=>i.o.cargas.filter(z=>kk==='ac'||z.k===kk).forEach(z=>s0.add(z.carga||z.id))); return s0.size; };
  return {ds,linhas,its,k,lado:kk=>lado(its,kk),cargasDia,feitoTodas:feitoUn('')}; }
function tpcNomeDia(k,ds){ const h=hojeStr(), d=k==='ac'?ds[2]:ds[k], w=AGP_DS[new Date(d+'T12:00:00').getDay()];
  return k==='ac'?{t:'Até '+w+' '+dm(d),c:'até '+w+' '+dm(d)}:k===0?{t:'Hoje · '+w+' '+dm(d),c:'hoje'}:d===addDias(h,1)?{t:'Amanhã · '+w+' '+dm(d),c:'amanhã'}:{t:w+' '+dm(d),c:w+' '+dm(d)}; }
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
  const {ds,linhas}=X, k0=X.k, nd=tpcNomeDia(k0,ds), T=X.lado(k0), nC=X.cargasDia(k0);
  const FU=[...new Map(linhas.flatMap(L=>L.falta).map(f=>[f.c,f])).values()], nf=FU.length, nfH=FU.filter(f=>f.hoje).length, sem=FU.filter(f=>!f.os.length).length, curta=FU.filter(f=>f.os.length&&!f.cobre).length, feito=linhas.reduce((a,L)=>a+L.feito,0);
  let segN=0, segF=0; try{ const R=typeof anlDados==='function'?anlDados():null; if(R){ const LT=linhasOrd(); R.itens.forEach(x=>{ if(!(x.linhas||[]).some(l=>LT.includes(l))) return; if(x.st==='falta'){ segF++; segN++; } else if(x.seg>0&&x.saldo<x.seg&&x.st!=='sem'||x.st==='seg') segN++; }); } }catch(e){}
  const unTx=m=>{ const e=Object.entries(m||{}).filter(([,q])=>q>0).sort((a,b)=>b[1]-a[1]); return e.length?e.map(([u,q])=>tpcN(q)+' '+((typeof UNID!=='undefined'&&UNID[u]&&UNID[u].a)||u.toLowerCase())).join(' + '):'0'; };
  const k=`<span title="Cargas que ainda têm algo para carregar ${esc(nd.c)} (sem as que já saíram ou já foram faturadas inteiras)">A carregar ${esc(nd.c)} <b>${nC}</b></span><span>Falta produzir <b>${nf}</b></span><span>Feito hoje <b>${unTx(X.feitoTodas)}</b></span>`;
  const dias=`<nav class="tpc-dias" aria-label="Dia">${[0,1,2,'ac'].map(kk=>`<button type="button" data-act="tpc-dia" data-v="${kk}" aria-pressed="${kk===k0}">${esc(tpcNomeDia(kk,ds).t)}<small>${X.cargasDia(kk)} a carregar</small></button>`).join('')}</nav>`;
  const res=`<div class="tpc-res"><div><small>Carregar ${esc(nd.c)}</small><b class="num">${T.pal?tpcN(T.pal,1)+' pal.':tpcN(T.sc)+' sc'}</b><span>${tpcN(T.sc)} sc · ${nC} carga${nC===1?'':'s'}</span></div>
    <div class="${nf?'at':''}"><small>Sem saldo ${esc(nd.c)}</small><b class="num">${nf}</b><span>${nfH&&k0!==0?nfH+' já faltam hoje':nf?'itens das cargas':'o saldo cobre'}</span></div><div class="${sem?'at':''}"><small>Sem ordem aberta</small><b class="num">${sem}</b><span>${sem?'precisa abrir ordem':nf?'todas com ordem':'nada faltando'}${curta?' · '+curta+' com ordem menor':''}</span></div><div class="${segN?'at':''}"><small>Abaixo do est. seg.</small><b class="num">${segN}</b><span>${segN?(segF?segF+' vão faltar · ':'')+'ver decisões das linhas':'todos acima do seg.'}</span></div>${(()=>{ const P=tpcPrev(''); if(!P||P.vazio) return ''; return `<div class="${P.pp<90?'at':''}"><small>Previsão do mês</small><b class="num">${P.pct}% <em>atendido</em></b><span>${P.pp}% no ritmo · esperado hoje ${P.esp}%</span></div>`; })()}<div><small>Feito hoje</small><b class="num">${tpcN(feito)} sc</b><span>todas as linhas</span></div></div>`;
  const vazia=L=>L.l&&!L.c.mat&&!L.falta.length&&!L.hoje.length&&(!L.agora||L.agora.c==='neu');
  Promise.resolve().then(tpcCabe); setTimeout(tpcCabe,250);
  /* 14/12 12h52: uma linha por vez (botões das linhas; ← → trocam; tpcLin guardado no aparelho) */
  const LS=linhas.filter(L=>L.l||!vazia(L)); let sel=LS.find(L=>L.l===S.tpcLin); if(!sel) sel=LS.find(L=>!vazia(L))||LS[0];
  const chipL=L=>`<button type="button" data-act="tpc-lin" data-v="${esc(L.l)}" aria-pressed="${L===sel}" class="${vazia(L)?'vz':''}"><i class="tpc-dot ${L.agora?L.agora.c:'neu'}"></i>${esc(L.l||'Sem linha')}${(()=>{ let n=0, cr=0; try{ const D=tpcDecisoes(L,X); n=D.length; cr=D.filter(d=>d.n==='crit').length; }catch(e){} return n?`<small class="${cr?'cr':''}">${n}</small>`:''; })()}</button>`;
  return {k,h:`<div class="tpc"><div class="tpc-top">${tpcSeg()}${dias}</div>${res}<nav class="tpc-lsel" aria-label="Linha">${LS.map(chipL).join('')}</nav>${sel?cardG(sel,X):''}</div>`}; }
/* 14/12 13h44 ("preciso da informação das ordens do almoxarifado que estão na TV do almox, de forma compacta, para ter tudo na mesma tela"):
   os ranchos de hoje da linha, como no Monitor do almoxarifado (vTvnMon, js/16): cada OP com a situação do rancho (tvnRanSit) e as 4 etapas
   (anexado · enviado · separado · entregue), mais os pedidos de material abertos da linha. */
function tpcAlmox(l,X){ try{ if(!l||typeof corLista!=='function'||typeof tvnRanSit!=='function') return '';
    /* 14/12 14h05 ("não está aparecendo o rancho de amanhã"): segue o filtro de dias — Hoje mostra hoje e o próximo dia útil; um dia mostra
       aquele dia; "Até" mostra os 3. Cada dia com o título e o "N de M entregues". */
    const ds=(X&&X.ds)||[hojeStr()], k=X?X.k:0, dias=k==='ac'?[0,1,2]:k===0?[0,1]:[k];
    const grp=dias.map(kk=>{ const d=ds[kk]; if(!d) return null; const rs=corLista(l,d).filter(x=>!x._pv).map(o=>({o,s:tvnRanSit(o)})).sort((a,b)=>(a.s.ent?1:0)-(b.s.ent?1:0)); return {kk,d,rs}; }).filter(Boolean);
    const peds=(S.pedmat||[]).filter(p=>p.linha===l), tot=grp.reduce((a,g)=>a+g.rs.length,0);
    const nomeG=g=>{ const n=tpcNomeDia(g.kk,ds); return g.kk===0?'Hoje':n.c.charAt(0).toUpperCase()+n.c.slice(1); };
    /* 14/12 14h08 ("e a data da entrega também é importante"): entregue mostra dia e hora da entrega; não entregue mostra o prazo (dia da
       ordem, até a hora de entrega dos ranchos, dbHoraEnt) */
    const quando=(o,s)=>{ try{ const e=dbEt(o), ent=e.ent&&(e.ent.em||(typeof e.ent==='string'?e.ent:'')); if(s.ent) return ent?'em '+dm(hojeStr(new Date(ent)))+' '+hm(ent):'';
        const h=hojeStr(), d0=dataEf(o)||h, d=d0<h?h:d0; return 'entregar até '+dm(d)+' '+dbHoraEnt(); }catch(er){ return ''; } };
    const linha=({o,s})=>`<div class="tpc-rc ${s.c}"><span class="tpc-on num">${esc(String(o.num||''))}</span><span class="tpc-od">${esc(codigoDe(o))}</span><span class="tpc-et">${[0,1,2,3].map(i=>`<i class="${i<s.n?'on':''}"></i>`).join('')}</span><b>${esc(s.ent?'Entregue':s.t)}<small class="tpc-rq">${esc(quando(o,s))}</small></b></div>`;
    /* 15/12 11h20 ("ainda está difícil de visualizar"): rancho já entregue não ocupa linha; fica só o "N de M entregues" */
    const corpo=grp.map(g=>{ const pend=g.rs.filter(r=>!r.s.ent), ne=g.rs.length-pend.length; return `<div class="tpc-rg"><div class="tpc-rgh"><b>${esc(nomeG(g))}</b> <span>${esc(dm(g.d))}</span><em class="${g.rs.length&&!pend.length?'ok':''}">${g.rs.length?(pend.length?ne+' de '+g.rs.length+' entregue'+(g.rs.length===1?'':'s'):'✓ '+(g.rs.length===1?'entregue':'todos os '+g.rs.length+' entregues')):'nenhuma ordem'}</em></div>${pend.slice(0,4).map(linha).join('')}${pend.length>4?`<p class="tpc-mais">+ ${pend.length-4}</p>`:''}${ne?`<p class="tpc-rok">${g.rs.filter(r=>r.s.ent).slice(0,4).map(r=>`<span>✓ <b class="num">${esc(String(r.o.num||''))}</b> ${esc(codigoDe(r.o))} <small>${esc(quando(r.o,r.s))}</small></span>`).join('')}${ne>4?`<span>+ ${ne-4}</span>`:''}</p>`:''}</div>`; }).join('');
    return `<div class="tpc-alx"><div class="tpc-sec"><b>Almoxarifado · ranchos</b><span>${tot} orde${tot===1?'m':'ns'}</span></div>${corpo}
      ${peds.map(p=>`<div class="tpc-rc ${p.urgente?'crit':'warn'}"><span class="tpc-on">${p.urgente?'URGENTE':'Pedido'}</span><span class="tpc-od">${esc(p.item||p.descricao||p.codigo||'material')} · ${esc(String(p.qtd||''))} ${esc(p.un||'')}</span><b>há ${esc(typeof pmIdade==='function'?pmIdade(p.em):'')}</b></div>`).join('')}</div>`; }catch(e){ console.warn('[tv pcp] almox',e); return ''; } }
/* 14/12 13h41 ("no espaço que está sobrando no Controle PCP pode colocar os desenhos dos silos?"): embaixo das cargas, os silos da linha
   (cimento e areia de Ajustes → Silos de cada linha), desenhados como na tela dos silos, com o nível de agora; linha sem silo marcado
   mostra todos os silos. */
function tpcSilos(l){ try{ const sal=saldoPorSilo(), todos=S.cfg.silos||[]; if(!todos.length) return '';
    const ids=l?[...new Set(smSilos('siloConsumo',l).concat(smSilos('siloConsumoAreia',l)).map(x=>x.sid))]:[]; const ss=(ids.length?todos.filter(x=>ids.includes(x.id)):todos);
    if(!ss.length) return '';
    return `<div class="tpc-sw"><div class="tpc-sec"><b>Silos${ids.length?' da linha':''}</b></div><div class="tpc-sils">${ss.map(x=>{ const u=sal[x.id], cap=+x.cap||0, pc=u&&cap?u.q/cap:0, nv=nivel(pc);
      return `<div class="tpc-sil" title="${esc(x.nome)}${u?' · '+f1(u.q)+' t de '+cap+' t':''}">${tankSvg(u?pc:0,u?nv.fill:'var(--ok)',46,96,1.5)}<b>${esc(x.nome)}</b><small>${esc(x.grupo||'')}</small><span class="num" style="color:${u?nv.ink:'inherit'}">${u?f1(u.q)+' t':'—'}</span><small class="num">${u&&cap?f1(Math.min(9.99,pc)*100)+'%':'sem medição'}</small></div>`; }).join('')}</div></div>`; }catch(e){ return ''; } }
function cardG(L,X){ const st=a=>a?`<span class="tpc-st ${a.c}">${esc(a.st)}</span>`:'';
  const ordL=o=>{ const f=entregueDe(o), t=+o.total||0, pc=t?Math.min(100,f/t*100):0; return `<button type="button" class="tpc-op" data-act="tpc-op" data-v="${esc(o._id)}" title="${esc(o.produto||'')}"><span class="tpc-on num">${esc(String(o.num))}</span><span class="tpc-od">${esc(tpcCurto(o.produto))}</span><span class="tpc-ob"><i style="width:${pc.toFixed(0)}%"></i></span><span class="tpc-oq num">${tpcN(f)}/${tpcN(t)}</span></button>`; };
  const ds=X.ds, nd=tpcNomeDia(X.k,ds);
  const UNN={SC:'sc',FD:'fd',CX:'cx',BD:'bd',PC:'pc',PCT:'pct',UN:'un',KG:'kg',GL:'gl'};
  const unTxt=c=>Object.entries(c.un||{}).sort((a,b)=>b[1]-a[1]).map(([u,q])=>`<span class="tpc-cu"><b class="num">${tpcN(q)}</b> ${esc(UNN[u]||u.toLowerCase())}</span>`).join('');
  const cgTile=(rot,c)=>!c.mat?`<div class="tpc-cg vz"><small>${esc(rot)}</small><b>—</b><span>nada para carregar</span></div>`:`<div class="tpc-cg"><small>${esc(rot)}</small>
    <div class="tpc-cut">${c.pal?`<span class="tpc-cu pl"><b class="num">${tpcN(c.pal,1)}</b> pal.</span>`:''}${unTxt(c)}</div><span>${c.cargas} carga${c.cargas===1?'':'s'} · ${c.mat} ite${c.mat===1?'m':'ns'}</span>
    <ul class="tpc-ci">${c.itl.slice(0,4).map(i=>`<li><button type="button" data-act="cgd-it" data-c="${esc(i.c)}" title="${esc(i.d)}"><span class="tpc-cic"><b>${esc(i.c)}</b><small>${esc(tpcCurto(i.d))}${i.ou&&i.ou.length?' · também '+esc(i.ou.join(', ')):''}</small></span><span class="tpc-ciq num">${tpcN(i.q)} <small>${esc(String(i.un||'').toLowerCase())}</small></span><span class="tpc-cis ${i.ok===false?'f':i.ok?'ok':''}">${i.ok===false?'falta '+tpcN(i.falta):i.ok?'✓ saldo':'—'}</span></button></li>`).join('')}${c.itl.length>4?`<li class="mais">+ ${c.itl.length-4} ite${c.itl.length-4===1?'m':'ns'}</li>`:''}</ul>
    <div class="tpc-ccs">${c.cgs.slice(0,4).map(o=>`<span class="tpc-cc"><b class="num">${o.n?'Carga '+esc(String(o.n).replace(/^0+/,'')):'Sem nº de carga'}</b>${o.cli?`<small>${esc(String(o.cli).slice(0,22))}</small>`:''}</span>`).join('')}${c.cgs.length>4?`<span class="tpc-cc"><small>+ ${c.cgs.length-4} cargas</small></span>`:''}</div></div>`;
  const falL=f=>`<button type="button" class="tpc-fl${f.hoje?' hj':''}" data-act="cgd-it" data-c="${esc(f.c)}" title="${esc(f.d)}"><span class="tpc-fc"><b>${esc(f.c)}</b><small>${esc(tpcCurto(f.d))}</small></span><span class="tpc-fq num">−${tpcN(f.falta)} <small>${esc(String(f.un||'').toLowerCase())}</small><small class="tpc-fd">${f.hoje?'já hoje':X.k===0?'hoje':nd.c}</small></span>
    <span class="tpc-fo">${f.os.length?`<b class="${f.cobre?'ok':'pa'}">OP ${esc(f.os.map(z=>z.o.num).slice(0,2).join(', '))}${f.os.length>2?' +'+(f.os.length-2):''}</b><small>${f.cobre?'cobre':'cobre '+tpcN(f.pend)+' de '+tpcN(f.falta)}</small>`:'<b class="sem">sem ordem</b>'}</span></button>`;
  /* 15/12 10h59 ("melhorar a distribuição e o layout dessa tela, incluir os itens abaixo do estoque de segurança, fazer com que todas as
     decisões importantes do PCP estejam aqui"): o cartão da linha virou 3 colunas de mesmo peso — DECISÕES (tudo que pede ação, por
     prioridade: falta para carga, abaixo do estoque de segurança com a ação da Análise, linha sobrecarregada), PRODUÇÃO (agora, ordens de
     hoje e a carga da linha nos próximos dias) e CARGAS (o dia escolhido) — e embaixo Almoxarifado e Silos. Listas com limite para caber
     sem encolher a letra. */
  const D=tpcDecisoes(L,X), nCrit=D.filter(d=>d.n==='crit').length;
  const decL=d=>`<button type="button" class="tpc-dc ${d.n}" data-act="cgd-it" data-c="${esc(d.c||'')}"${d.c?'':' disabled'}><span class="tpc-dct">${esc(d.tag)}</span><span class="tpc-dcb"><b>${d.c?esc(d.c)+' <small>'+esc(tpcCurto(d.d||''))+'</small>':esc(d.d||'')}</b><span>${d.txt}</span></span><span class="tpc-dca">${d.acao}</span></button>`;
  const NDEC=6, dec=D.length?D.slice(0,NDEC).map(decL).join('')+(D.length>NDEC?`<p class="tpc-mais">+ ${D.length-NDEC} decis${D.length-NDEC===1?'ão':'ões'} · veja na Análise PCP</p>`:''):'<p class="tpc-vz ok">✓ Nada pedindo decisão nesta linha: cargas cobertas, estoque de segurança em dia e carga da linha dentro da capacidade.</p>';
  const cap=tpcCapLinha(L.l), capH=cap?`<div class="tpc-cap">${cap.dias.map(z=>`<span class="${z.p>1?'crit':z.p>0.9?'warn':''}" title="${esc(dm(z.d))}: ${tpcN(z.q)} de ${tpcN(cap.cap)}"><i><i style="height:${Math.min(100,z.p*100).toFixed(0)}%"></i></i><b class="num">${z.q?Math.round(z.p*100)+'%':'—'}</b><small>${esc(z.n)}</small></span>`).join('')}</div>`:'';
  /* 15/12 14h07 ("ainda está difícil de visualizar" → escolheu "Decisões em destaque"): metade esquerda só DECISÕES em letra grande;
     direita em 4 resumos de uma olhada — AGORA (OP rodando, ordens de hoje, carga da linha), CARGAS (do dia), RANCHOS e SILOS/PREVISÃO.
     Cada resumo, ao tocar, abre o detalhe completo numa janela por cima da TV (tpc-det). */
  TPC_DET[L.l||'_']={alx:tpcAlmox(L.l,X),sil:tpcSilos(L.l),pv:tpcPrevHtml(L.l),cg:cgTile(nd.t,L.c),prod:(L.hoje.length?L.hoje.map(ordL).join(''):'<p class="tpc-vz">Nenhuma ordem para hoje.</p>')+(capH?`<div class="tpc-sec"><b>Carga da linha</b><span>capacidade ${tpcN(cap.cap)}/dia</span></div>${capH}`:'')};
  const rod=L.hoje.find(o=>L.agora&&L.agora.t&&L.agora.t.indexOf(String(o.num))>=0)||null, fR=rod?entregueDe(rod):0, tR=rod?(+rod.total||0):0, pR=tR?Math.min(100,fR/tR*100):0;
  const c0=cap&&cap.dias[0], RS=tpcRanRes(L.l,X), SL=tpcSilRes(L.l), PV=tpcPrev(L.l), cf=(L.falta||[]).length;
  const det=(v,cl,h)=>`<button type="button" class="tpc-bx ${cl||''}" data-act="tpc-det" data-v="${v}" data-l="${esc(L.l||'_')}">${h}<span class="tpc-bxv">ver ›</span></button>`;
  const agora=det('prod','',`<small>Agora</small>${L.agora&&L.agora.t?`<b class="tpc-bxt">${esc(L.agora.t)}</b>`:'<b class="tpc-bxt">Nada rodando</b>'}${rod?`<span class="tpc-bxbar"><i style="width:${pR.toFixed(0)}%"></i></span><span class="num">feito ${tpcN(fR)} de ${tpcN(tR)}${typeof uA==='function'?' '+esc(uA(rod)):''} · ${pR.toFixed(0)}%</span>`:''}
    <span>${L.hoje.length} orde${L.hoje.length===1?'m':'ns'} hoje${c0?` · <span title="Quanto o programado de hoje ocupa da capacidade da linha por dia">programado <b class="${c0.p>1?'crit':c0.p>0.9?'warn':''}">${Math.round(c0.p*100)}%</b> da capacidade</span>`:''}</span>`);
  const cargas=det('cg',cf?'warn':'',`<small>Cargas · ${esc(nd.c)}</small>${L.c.mat?`<b class="tpc-bxn num">${L.c.pal?tpcN(L.c.pal,1)+' <em>pal.</em>':(()=>{ const e=Object.entries(L.c.un||{}).sort((a,b)=>b[1]-a[1])[0]; return e?tpcN(e[1])+' <em>'+esc((UNN[e[0]]||e[0].toLowerCase()))+(Object.keys(L.c.un).length>1?' + outros':'')+'</em>':'—'; })()}</b><span>${L.c.cargas} carga${L.c.cargas===1?'':'s'} · ${L.c.mat} ite${L.c.mat===1?'m':'ns'}</span>${cf?`<span class="crit"><b>${cf}</b> ite${cf===1?'m falta':'ns faltam'} (nas Decisões)</span>`:'<span class="ok">✓ saldo cobre</span>'}`:'<b class="tpc-bxn">—</b><span>nada para carregar</span>'}`);
  const ranch=RS?det('alx',RS.atr?'crit':RS.pend?'warn':'',`<small>Ranchos do almox.</small>${RS.tot?`<b class="tpc-bxn num">${RS.ent}<em> de ${RS.tot} entregues</em></b>${RS.atr?`<span class="crit"><b>${RS.atr}</b> atrasado${RS.atr===1?'':'s'}</span>`:''}${RS.pend-RS.atr>0?`<span>${RS.pend-RS.atr} no prazo · até ${esc(RS.prazo)}</span>`:''}${!RS.pend?'<span class="ok">✓ tudo entregue</span>':''}`:'<b class="tpc-bxn">—</b><span>nenhuma ordem</span>'}`):'';
  const silos=SL?det('sil',SL.crit||SL.at?'warn':'', /* 17/12: um silo baixo deixava o quadro inteiro vermelho; agora só o silo fica vermelho */`<small>Silos${SL.daLinha?' da linha':''}</small><span class="tpc-bxs">${SL.ss.map(x=>`<span class="${x.c}"><b class="num">${x.pc==null?'—':x.pc+'%'}</b> ${esc(x.n)}<small>${esc(x.g)}</small></span>`).join('')}</span>`):'';
  const prev=PV&&!PV.vazio?det('pv',PV.pp<90?'warn':'',`<small>Previsão do mês</small><b class="tpc-bxn num">${PV.pct}%<em> atendido</em></b><span>no ritmo <b class="${PV.pp>=100?'ok':PV.pp>=90?'warn':'crit'}">${PV.pp}%</b> · esperado hoje ${PV.esp}%</span>`):'';
  return `<section class="tpc-g tpc-g2"><header><h3>${esc(L.l||'Sem linha')}</h3>${st(L.agora)}<span class="tpc-hf num">feito hoje ${(()=>{ const ua=u=>(typeof UNID!=='undefined'&&UNID[u]&&UNID[u].a)||String(u).toLowerCase(), e=Object.entries(L.feitoU||{}).filter(([,q])=>q>0); if(e.length) return e.map(([u,q])=>'<b>'+tpcN(q)+'</b> '+esc(ua(u))).join(' + '); const u0=L.hoje[0]&&typeof unidDe==='function'?unidDe(L.hoje[0]):'SC'; return '<b>0</b> '+esc(ua(u0||'SC')); })()}</span></header>
    <div class="tpc-g2c"><div class="tpc-col dec"><div class="tpc-sec"><b>Decisões</b><span>${D.length?(nCrit?`<em class="crit">${nCrit} urgente${nCrit===1?'':'s'}</em> · `:'')+D.length+' no total':''}</span></div>${dec}</div>
      <div class="tpc-g2r">${agora}${cargas}${ranch}<div class="tpc-g2s">${silos}${prev}</div></div></div></section>`; }
const TPC_DET={};
function tpcRanRes(l,X){ try{ if(!l||typeof corLista!=='function'||typeof tvnRanSit!=='function') return null; const ds=(X&&X.ds)||[hojeStr()], k=X?X.k:0, dias=k==='ac'?[0,1,2]:k===0?[0,1]:[k], h=hojeStr();
    const rs=dias.flatMap(kk=>ds[kk]?corLista(l,ds[kk]).filter(x=>!x._pv).map(o=>({o,s:tvnRanSit(o)})):[]), pend=rs.filter(r=>!r.s.ent), atr=pend.filter(r=>(dataEf(r.o)||h)<h||(dataEf(r.o)||h)===h&&hm(new Date().toISOString())>dbHoraEnt()||/atras/i.test(r.s.t||''));
    const pz=pend.map(r=>{ const d=dataEf(r.o)||h; return d<h?h:d; }).sort()[0];
    return {tot:rs.length,ent:rs.length-pend.length,pend:pend.length,atr:atr.length,prazo:pz?(pz===h?'hoje ':dm(pz)+' ')+dbHoraEnt():''}; }catch(e){ return null; } }
function tpcSilRes(l){ try{ const sal=saldoPorSilo(), todos=S.cfg.silos||[]; if(!todos.length) return null; const ids=l?[...new Set(smSilos('siloConsumo',l).concat(smSilos('siloConsumoAreia',l)).map(x=>x.sid))]:[];
    const ss=(ids.length?todos.filter(x=>ids.includes(x.id)):todos).map(x=>{ const u=sal[x.id], cap=+x.cap||0, pc=u&&cap?u.q/cap:null, nv=nivel(pc||0); return {n:x.nome,g:x.grupo||'',pc:pc==null?null:Math.round(pc*100),c:pc==null?'':nv.c}; });
    return {ss:ss.slice(0,4),daLinha:!!ids.length,crit:ss.filter(x=>x.c==='crit').length,at:ss.filter(x=>x.c==='warn'||x.c==='at').length}; }catch(e){ return null; } }
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act="tpc-det"]'); if(!b) return; ev.preventDefault(); ev.stopPropagation();
  const P=window.Painel, d=TPC_DET[b.dataset.l]||{}, v=b.dataset.v, T={prod:'Produção',cg:'Cargas',alx:'Ranchos do almoxarifado',sil:'Silos',pv:'Previsão do mês'}; if(!P||!P.ui||!P.ui.janela) return;
  try{ if(tpcJan) tpcJan.fechar(); }catch(e){} tpcJan=P.ui.janela({id:'tpc-jan',tit:(T[v]||'')+' · '+(b.dataset.l==='_'?'Sem linha':b.dataset.l),corpo:`<div class="tpc tpc-detj">${d[v]||'<p class="tpc-vz">—</p>'}</div>`,foco:false,aoFechar:()=>{ tpcJan=null; }}); },true);
/* 15/12 11h08 ("incluir a previsão, também o atendimento à previsão"): previsão do mês (Análise › Previsão mensal, anlMesDados) por linha —
   previsto, faturado até ontem (% de atendimento), projeção no ritmo atual e os itens que precisam produzir para atender o mês (prodF). */
function tpcPrev(l){ try{ const R=typeof anlDados==='function'?anlDados():null; if(!R||typeof anlMesDados!=='function') return null; const M=anlMesDados(R,hojeStr().slice(0,7)); if(!M) return null;
    const rows=(l?M.rows.filter(r=>(r.linhas||[]).includes(l)):M.rows).filter(r=>r.prev>0); if(!rows.length) return {M,vazio:true}; /* 15/12 11h20: item sem previsto não entra (dava "0% · 82.932 de 0") */
    const prev=rows.reduce((a,r)=>a+r.prev,0), fat=rows.reduce((a,r)=>a+r.fat,0), proj=rows.reduce((a,r)=>a+r.proj,0);
    const risco=rows.filter(r=>r.prodF>0).sort((a,b)=>b.prodF-a.prodF);
    return {M,prev,fat,proj,pct:prev?Math.round(fat/prev*100):0,pp:prev?Math.round(proj/prev*100):0,esp:M.dt?Math.round(M.du/M.dt*100):0,risco,rows}; }catch(e){ console.warn('[tv pcp] previsão',e); return null; } }
function tpcPrevHtml(l){ const P=tpcPrev(l); if(!P) return ''; if(P.vazio) return `<div class="tpc-sec"><b>Previsão do mês</b></div><p class="tpc-vz">Sem previsão importada para os itens desta linha neste mês.</p>`;
  const cl=P.pp>=100?'ok':P.pp>=90?'warn':'crit';
  return `<div class="tpc-sec"><b>Previsão do mês</b><span>até ${esc(dm(P.M.ate))} · ${P.M.du} de ${P.M.dt} dias úteis</span></div>
    <div class="tpc-pv"><div class="tpc-pvb"><i class="f" style="width:${Math.min(100,P.pct)}%"></i><i class="e" style="left:${Math.min(100,P.esp)}%" title="onde deveria estar hoje (${P.esp}%)"></i></div>
      <div class="tpc-pvn"><span><b class="num">${P.pct}%</b> atendido <small>${tpcN(P.fat)} de ${tpcN(P.prev)}</small></span><span class="${cl}"><b class="num">${P.pp}%</b> no ritmo <small>fecha o mês</small></span></div>
      ${P.risco.length?`<p class="tpc-pvr">Para atender: ${P.risco.slice(0,3).map(r=>`<b>${esc(r.c)}</b> ${tpcN(r.prodF)} ${esc(String(r.un||'').toLowerCase())}`).join(' · ')}${P.risco.length>3?` · +${P.risco.length-3}`:''}</p>`:'<p class="tpc-pvr ok">✓ Saldo + ordens cobrem a previsão do mês.</p>'}</div>`; }
/* decisões da linha, por prioridade */
function tpcDecisoes(L,X){ const out=[], vist=new Set(), nd=tpcNomeDia(X.k,X.ds);
  let R0=null; try{ R0=typeof anlDados==='function'?anlDados():null; }catch(e){}
  (L.falta||[]).forEach(f=>{ vist.add(f.c); const un=esc(String(f.un||'').toLowerCase()), xa=R0&&R0.por[f.c], sg=xa&&xa.seg>0&&xa.saldo<xa.seg?` · <b>abaixo do seg.</b> (${tpcN(xa.saldo)} de ${tpcN(xa.seg)})`:'';
    out.push({n:f.os.length&&f.cobre?'warn':'crit',p:(f.os.length&&f.cobre?1:0)+(f.hoje?0:0.5),tag:'Falta p/ carga',c:f.c,d:f.d,txt:`faltam <b class="num">${tpcN(f.falta)} ${un}</b> para as cargas ${f.hoje?'de <b>hoje</b>':esc(nd.c)}${sg}`,
      acao:f.os.length?(f.cobre?`<b class="ok">OP ${esc(f.os.map(z=>z.o.num).slice(0,2).join(', '))}</b><small>já cobre</small>`:`<b class="pa">OP ${esc(f.os.map(z=>z.o.num).slice(0,2).join(', '))}</b><small>cobre ${tpcN(f.pend)} de ${tpcN(f.falta)}: aumentar</small>`):'<b class="sem">Abrir ordem</b><small>sem ordem aberta</small>'}); });
  let R=null; try{ R=typeof anlDados==='function'?anlDados():null; }catch(e){ R=null; }
  if(R&&L.l) R.itens.forEach(x=>{ if(vist.has(x.c)) return; if(!(x.linhas||[]).includes(L.l)) return; const abx=x.seg>0&&x.saldo<x.seg;
    if(!(x.st==='falta'||x.st==='seg'||abx&&x.st!=='sem')) return; vist.add(x.c);
    const dS=x.iS>=0&&x.proj[x.iS]?x.proj[x.iS].d:null, dR=x.iR>=0&&x.proj[x.iR]?x.proj[x.iR].d:null, a=(x.acoes||[])[0], u=esc(String(x.un||'').toLowerCase());
    const fal=x.st==='falta', q=anlQuando(fal?dR:dS);
    out.push({n:fal?'crit':abx?'warn':'neu',p:fal?(dR&&dR<=hojeStr()?0:2):abx?3:4,tag:fal?'Vai faltar':abx?'Abaixo do seg.':'Vai ficar abaixo do seg.',c:x.c,d:x.d,
      txt:`saldo <b class="num">${tpcN(x.saldo)}</b>${x.seg>0?` · seg. <b class="num">${tpcN(x.seg)}</b>`:''} ${u}${fal?` · falta ${q==='hoje'?'<b>já</b>':esc(q)}`:!abx&&q!=='—'?` · fica abaixo ${esc(q)}`:''}${x.need>0?` · produzir <b class="num">${tpcN(Math.ceil(x.need))}</b>`:''}`,
      acao:a?`<b class="${a.t==='nova'?'sem':'pa'}">${a.t==='antecipar'?'Antecipar OP '+esc(String(a.o.num)):a.t==='programar'?'Programar OP '+esc(String(a.o.num)):'Nova ordem'}</b><small>${tpcN(a.q)} ${u} ${a.ate?(anlQuando(a.ate)==='hoje'?'hoje':'até '+esc(anlQuando(a.ate))):''}</small>`:(x.ordens||[]).length?`<b class="ok">Tem ordem</b><small>OP ${esc(String(x.ordens[0].num||''))}</small>`:'<b class="sem">Ver na Análise</b>'}); });
  const PV=tpcPrev(L.l); if(PV&&!PV.vazio) PV.risco.filter(r=>!vist.has(r.c)).slice(0,3).forEach(r=>{ vist.add(r.c); out.push({n:'neu',p:5,tag:'Previsão',c:r.c,d:r.d,txt:`atendido <b class="num">${r.pct==null?'—':r.pct+'%'}</b> · no ritmo <b class="num">${r.pp==null?'—':r.pp+'%'}</b> · falta faturar <b class="num">${tpcN(r.falta)}</b>`,acao:`<b class="pa">Produzir ${tpcN(r.prodF)}</b><small>para atender o mês</small>`}); });
  const cap=tpcCapLinha(L.l); if(cap) cap.dias.filter(z=>z.p>1).slice(0,2).forEach(z=>out.push({n:'warn',p:3.5,tag:'Linha cheia',c:'',d:`${z.n}: ${Math.round(z.p*100)}% da capacidade`,txt:`programado <b class="num">${tpcN(z.q)}</b> de <b class="num">${tpcN(cap.cap)}</b> · passa <b class="num">${tpcN(z.q-cap.cap)}</b>`,acao:'<b class="pa">Mover ordens</b><small>para outro dia ou linha</small>'}));
  return out.sort((a,b)=>a.p-b.p); }
/* carga da linha nos próximos 5 dias (programado + previsões, igual à Análise) */
function tpcCapLinha(l){ try{ if(!l||typeof capDe!=='function') return null; const cap=capDe(l); if(!(cap>0)) return null; const R=typeof anlDados==='function'?anlDados():null; if(!R||!R.carga||!R.carga.cell[l]) return null;
    const C=R.carga; return {cap,dias:C.cell[l].slice(0,5).map((c,i)=>{ const d=C.D[i], q=c.prog+c.prev; return {d,q,p:q/cap,n:i===0?'Hoje':d===addDias(hojeStr(),1)?'Amanhã':AGP_DS[new Date(d+'T12:00:00').getDay()]+' '+dm(d)}; })}; }catch(e){ return null; } }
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
  st.textContent=''; while(el.getBoundingClientRect().bottom>lim&&f>0.8){ f=Math.round((f-0.04)*100)/100; css=`.tpc{font-size:${f}em}`; st.textContent=css; } }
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
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act="tpc-op"],[data-act="tpc-mais"],[data-act="tpc-vis"],[data-act="tpc-lin"],[data-act="tpc-dia"]'); if(!b) return; ev.preventDefault(); ev.stopPropagation();
  if(b.dataset.act==='tpc-op') tpcOrdem(b.dataset.v);
  else if(b.dataset.act==='tpc-lin'){ S.tpcLin=b.dataset.v; try{ localStorage.setItem('tpcLin',S.tpcLin); }catch(e){} render(); }
  else if(b.dataset.act==='tpc-dia'){ S.tpcDia=b.dataset.v==='ac'?'ac':+b.dataset.v; try{ localStorage.setItem('tpcDia',String(S.tpcDia)); }catch(e){} render(); }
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
.tpc-cut{display:flex;flex-wrap:wrap;gap:.15em .7em;align-items:baseline;margin:.1em 0 .1em}.tpc-cu{font-size:.95em;font-weight:700;opacity:.85}.tpc-cu b{font-size:1.45em;font-weight:800;opacity:1}.tpc-cu.pl b{color:var(--teal-strong,#1d5f82)}body.bd-esc .tpc-cu.pl b{color:#8cc8ef}
.tpc-ci{list-style:none;margin:.45em 0 0;padding:0;display:grid;gap:.25em}.tpc-ci button{all:unset;box-sizing:border-box;width:100%;cursor:pointer;display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:.5em;align-items:center;padding:.25em .4em;border-radius:.35em;background:rgba(127,140,150,.1)}.tpc-ci button:hover{background:rgba(127,140,150,.2)}
.tpc-cic{min-width:0}.tpc-cic b{display:block;font-size:.85em}.tpc-cic small{display:block;font-size:.7em;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tpc-ciq{font-weight:800;font-size:.95em;white-space:nowrap}.tpc-ciq small{font-weight:600;opacity:.75}
.tpc-cis{font-size:.72em;font-weight:800;white-space:nowrap;padding:.12em .45em;border-radius:1em;background:rgba(127,140,150,.18)}.tpc-cis.ok{color:#1d6b3f;background:rgba(46,160,90,.15)}.tpc-cis.f{color:#a3341f;background:rgba(214,80,50,.15)}body.bd-esc .tpc-cis.ok{color:#7fd8a2}body.bd-esc .tpc-cis.f{color:#ff9d86}
.tpc-cg .tpc-cu b{display:inline;line-height:1.1}.tpc .tpc-cg .tpc-cic b{display:block;font-size:.95em!important;line-height:1.2}.tpc .tpc-cg .tpc-cc b{display:inline;font-size:.8em!important;line-height:1.2}.tpc .tpc-cg .tpc-ci span{opacity:1}.tpc .tpc-cg .tpc-cic{font-size:1em}.tpc .tpc-cg .tpc-cic small{font-size:.72em}.tpc .tpc-cg .tpc-ciq{font-size:1.05em;display:inline-flex;gap:.25em;align-items:baseline}.tpc .tpc-cg .tpc-ciq small{font-size:.7em}.tpc .tpc-cg .tpc-cis{font-size:.72em}.tpc .tpc-cg .tpc-ccs span{opacity:1;font-size:1em}.tpc-cg .tpc-cut+span{display:block;margin-bottom:.1em}
.tpc-ci li.mais{font-size:.75em;opacity:.7;padding:.1em .4em}.tpc-ccs{display:flex;flex-wrap:wrap;gap:.3em;margin-top:.5em}.tpc-cc{display:inline-flex;flex-direction:column;padding:.2em .5em;border-radius:.35em;border:1px solid rgba(127,140,150,.3);line-height:1.15}.tpc-cc b{font-size:.78em}.tpc-cc small{font-size:.66em;opacity:.75;max-width:11em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tpc-gc3{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr) minmax(0,1fr);gap:1.1em;margin-top:.3em;align-items:start}.tpc-col{min-width:0}.tpc-hf{margin-left:auto;font-size:.85em;opacity:.85}.tpc-hf b{font-size:1.15em}
.tpc-dc{all:unset;box-sizing:border-box;width:100%;cursor:pointer;display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:.6em;align-items:center;padding:.4em .55em;margin-top:.3em;border-radius:.45em;background:rgba(127,140,150,.1);border-left:.3em solid rgba(127,140,150,.5)}
.tpc-dc.crit{border-left-color:#d9534f;background:rgba(217,83,79,.1)}.tpc-dc.warn{border-left-color:#e3a21a;background:rgba(227,162,26,.1)}.tpc-dc[disabled]{cursor:default}
.tpc-dct{font-size:.68em;font-weight:800;text-transform:uppercase;letter-spacing:.04em;padding:.2em .45em;border-radius:.3em;background:rgba(127,140,150,.2);white-space:nowrap;align-self:start;margin-top:.15em}.tpc-dc.crit .tpc-dct{background:#d9534f;color:#fff}.tpc-dc.warn .tpc-dct{background:#e3a21a;color:#1d1a10}
.tpc-dcb{min-width:0}.tpc-dcb>b{display:block;font-size:1em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tpc-dcb>b small{font-weight:600;opacity:.7;font-size:.82em}.tpc-dcb>span{display:block;font-size:.86em;opacity:.9;line-height:1.3}
.tpc-dca{text-align:right;line-height:1.15}.tpc-dca b{display:block;font-size:.92em;white-space:nowrap}.tpc-dca small{display:block;font-size:.74em;opacity:.75;white-space:nowrap}.tpc-dca .ok{color:#1d8a4f}.tpc-dca .pa{color:#b7791f}.tpc-dca .sem{color:#c0392b}
body.bd-esc .tpc-dca .ok{color:#7fd8a2}body.bd-esc .tpc-dca .pa{color:#f2c14e}body.bd-esc .tpc-dca .sem{color:#ff8f7a}.tpc-sec em.crit{font-style:normal;color:#d9534f;font-weight:800}.tpc-mais{margin:.3em 0 0;font-size:.75em;opacity:.7}
.tpc-cap{display:grid;grid-template-columns:repeat(5,1fr);gap:.4em;margin-top:.35em}.tpc-cap>span{display:flex;flex-direction:column;align-items:center;gap:.1em;font-size:.8em}.tpc-cap>span>i{display:flex;align-items:flex-end;width:1.6em;height:3em;border-radius:.3em;background:rgba(127,140,150,.15);overflow:hidden}.tpc-cap>span>i>i{display:block;width:100%;background:#3a8fc4}
.tpc-cap>span.warn>i>i{background:#e3a21a}.tpc-cap>span.crit>i>i{background:#d9534f}.tpc-cap>span.crit b{color:#d9534f}.tpc-cap small{font-size:.75em;opacity:.75;white-space:nowrap}
@media (max-width:1100px){ .tpc-gc3{grid-template-columns:1fr 1fr} .tpc-col.dec{grid-column:1/-1} } @media (max-width:760px){ .tpc-gc3{grid-template-columns:1fr} }
.tpc-gc3{align-items:stretch!important;gap:.9em!important;margin-top:.6em!important}.tpc-col,.tpc-gs>.tpc-alx,.tpc-gs>.tpc-sw{background:rgba(127,140,150,.07);border:1px solid rgba(127,140,150,.2);border-radius:.7em;padding:.15em .85em .75em;min-width:0}
.tpc-col>.tpc-sec:first-child,.tpc-gs>.tpc-alx>.tpc-sec:first-child,.tpc-gs>.tpc-sw>.tpc-sec:first-child{border-top:0}.tpc-col .tpc-cg{background:transparent;padding:0}
.tpc-gs{grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;align-items:stretch!important;gap:.9em!important;margin-top:.9em!important}.tpc-sils{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(6.2em,1fr));gap:.6em}.tpc-sil{min-width:0!important}
.tpc-g2c{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:1em;margin-top:.5em;align-items:stretch}.tpc-g2 .tpc-col.dec{font-size:1.22em}.tpc-g2 .tpc-dc{padding:.55em .7em;margin-top:.45em}
.tpc-g2r{display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:minmax(0,auto);gap:.8em;align-content:start}.tpc-g2r>.tpc-bx:first-child{grid-column:1/-1}.tpc-g2s{grid-column:1/-1;display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:.8em}
.tpc-bx{all:unset;box-sizing:border-box;cursor:pointer;position:relative;display:flex;flex-direction:column;gap:.25em;padding:.7em .9em .8em;border-radius:.7em;background:rgba(127,140,150,.07);border:1px solid rgba(127,140,150,.22);border-left:.35em solid rgba(127,140,150,.45);min-width:0}
.tpc-bx:hover{background:rgba(127,140,150,.14)}.tpc-bx.warn{border-left-color:#e3a21a}.tpc-bx.crit{border-left-color:#d9534f;background:rgba(217,83,79,.07)}.tpc-bx>small{font-size:.72em;font-weight:800;letter-spacing:.06em;text-transform:uppercase;opacity:.75}
.tpc-bxt{font-size:1.05em;line-height:1.25}.tpc-bxn{font-size:1.9em;line-height:1.05;font-weight:800}.tpc-bxn em{font-style:normal;font-size:.45em;font-weight:700;opacity:.75}.tpc-bx>span{font-size:.9em}.tpc-bx b.crit,.tpc-bx span.crit{color:#d9534f}.tpc-bx b.warn{color:#b7791f}.tpc-bx b.ok,.tpc-bx span.ok{color:#1d8a4f}
body.bd-esc .tpc-bx b.ok,body.bd-esc .tpc-bx span.ok{color:#7fd8a2}body.bd-esc .tpc-bx b.warn{color:#f2c14e}body.bd-esc .tpc-bx b.crit,body.bd-esc .tpc-bx span.crit{color:#ff8f7a}
.tpc-bxbar{display:block;height:.55em;border-radius:1em;background:rgba(127,140,150,.22);overflow:hidden;margin:.15em 0}.tpc-bxbar i{display:block;height:100%;background:#2e9d5b;border-radius:1em}.tpc-bxv{position:absolute;top:.6em;right:.8em;font-size:.72em;opacity:.55}
.tpc-bxs{display:flex;flex-wrap:wrap;gap:.35em .9em}.tpc-bxs>span{display:flex;flex-direction:column;line-height:1.15;font-size:.9em}.tpc-bxs b{font-size:1.35em}.tpc-bxs small{font-size:.75em;opacity:.7}.tpc-bxs .crit b{color:#d9534f}.tpc-bxs .warn b,.tpc-bxs .at b{color:#b7791f}.tpc-bxs .ok b{color:#1d8a4f}
body.bd-esc .tpc-bxs .ok b{color:#7fd8a2}body.bd-esc .tpc-bxs .warn b,body.bd-esc .tpc-bxs .at b{color:#f2c14e}body.bd-esc .tpc-bxs .crit b{color:#ff8f7a}.tpc-detj{font-size:1.1em}.tpc-detj .tpc-sw,.tpc-detj .tpc-alx{background:none;border:0;padding:0}
@media (max-width:1100px){ .tpc-g2c{grid-template-columns:1fr} }
.tpc-pv{margin-top:.35em}.tpc-pvb{position:relative;height:.7em;border-radius:1em;background:rgba(127,140,150,.2)}.tpc-pvb .f{position:absolute;left:0;top:0;bottom:0;border-radius:1em;background:#3a8fc4}.tpc-pvb .e{position:absolute;top:-.25em;bottom:-.25em;width:2px;background:currentColor;opacity:.7}
.tpc-pvn{display:flex;justify-content:space-between;gap:.6em;margin-top:.35em;font-size:.82em}.tpc-pvn b{font-size:1.25em}.tpc-pvn small{opacity:.7;font-size:.8em}.tpc-pvn .ok b{color:#1d8a4f}.tpc-pvn .warn b{color:#b7791f}.tpc-pvn .crit b{color:#d9534f}body.bd-esc .tpc-pvn .ok b{color:#7fd8a2}body.bd-esc .tpc-pvn .warn b{color:#f2c14e}body.bd-esc .tpc-pvn .crit b{color:#ff8f7a}
.tpc-rok{display:flex;flex-wrap:wrap;gap:.25em .9em;margin:.15em 0 0;font-size:.78em;color:#1d8a4f}body.bd-esc .tpc-rok{color:#7fd8a2}.tpc-rok small{opacity:.8}.tpc-rgh em.ok{color:#1d8a4f;font-style:normal;font-weight:700}body.bd-esc .tpc-rgh em.ok{color:#7fd8a2}.tpc-pvr{margin:.35em 0 0;font-size:.74em;opacity:.9}.tpc-pvr.ok{color:#1d8a4f}body.bd-esc .tpc-pvr.ok{color:#7fd8a2}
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
.tpc-top{display:flex;align-items:center;gap:1em;flex-wrap:wrap}.tpc-dias{display:flex;gap:.4em;flex-wrap:wrap}
.tpc-dias button{font:inherit;font-size:.95em;font-weight:700;color:inherit;background:rgba(127,140,150,.1);border:1px solid rgba(127,140,150,.3);border-radius:.5em;padding:.3em .8em;cursor:pointer;display:inline-flex;align-items:baseline;gap:.45em}
.tpc-dias button small{font-size:.75em;font-weight:600;opacity:.75}.tpc-dias button[aria-pressed="true"]{background:#163c52;border-color:#163c52;color:#fff}body.bd-esc .tpc-dias button[aria-pressed="true"]{background:#4fa3d1;border-color:#4fa3d1;color:#06141c}
.tpc-res{grid-template-columns:repeat(auto-fit,minmax(0,1fr))!important;grid-auto-flow:column}.tpc-res b em{font-style:normal;font-size:.55em;opacity:.75}.tpc-lsel small.cr{background:#d9534f}
.tpc-gs{margin-top:.6em;display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1.85fr);gap:1.2em;align-items:start}.tpc-gs:empty{display:none}.tpc-gs>:only-child{grid-column:1/-1}
.tpc-rc>b .tpc-rq{display:block;font-size:.85em;font-weight:600;text-transform:none;letter-spacing:0;opacity:.85;text-align:right}
.tpc-rg{margin-top:.25em}.tpc-rgh{display:flex;align-items:baseline;gap:.45em;font-size:.8em;margin:.3em 0 .1em}.tpc-rgh span{opacity:.7}.tpc-rgh em{margin-left:auto;font-style:normal;opacity:.75}
.tpc-rc{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;align-items:center;gap:.6em;font-size:.85em;padding:.22em .3em;border-left:3px solid rgba(127,140,150,.4);margin:.15em 0}.tpc-rc.ok{border-left-color:#2e9e5b}.tpc-rc.info{border-left-color:#3d8fbd}.tpc-rc.warn{border-left-color:#d38a12}.tpc-rc.crit{border-left-color:#d64545}
.tpc-rc>b{font-size:.78em;text-transform:uppercase;letter-spacing:.03em;white-space:nowrap}.tpc-rc.ok>b{color:#2e9e5b}.tpc-rc.info>b{color:#3d8fbd}.tpc-rc.warn>b{color:#d38a12}.tpc-rc.crit>b{color:#e06060}
.tpc-et{display:inline-flex;gap:.15em}.tpc-et i{width:1.1em;height:.35em;border-radius:.2em;background:rgba(127,140,150,.3)}.tpc-rc.ok .tpc-et i.on{background:#2e9e5b}.tpc-rc.info .tpc-et i.on{background:#3d8fbd}.tpc-rc.warn .tpc-et i.on{background:#d38a12}.tpc-rc.crit .tpc-et i.on{background:#d64545}
.tpc-sils{display:flex;flex-wrap:wrap;gap:.7em}.tpc-sil{display:flex;flex-direction:column;align-items:center;text-align:center;min-width:6.4em;padding:.5em .6em;border-radius:.6em;background:rgba(127,140,150,.08)}.tpc-sil svg{width:2.4em;height:4.6em}.tpc-sil b{font-size:.78em;line-height:1.15;margin-top:.2em}.tpc-sil small{font-size:.62em;opacity:.7}.tpc-sil span{font-size:1.05em;font-weight:800}
.bd-tvf.pcp .r>:not([data-act="pf-tema"]){display:none!important}
.tpc-lsel{display:flex;flex-wrap:wrap;gap:.4em}.tpc-lsel button{font:inherit;font-size:1em;font-weight:700;color:inherit;background:rgba(127,140,150,.1);border:1px solid rgba(127,140,150,.3);border-radius:999px;padding:.35em .9em;cursor:pointer;display:inline-flex;align-items:center;gap:.4em}
.tpc-lsel button[aria-pressed="true"]{background:#2f6f97;border-color:#2f6f97;color:#fff}.tpc-lsel button.vz{opacity:.55}.tpc-lsel small{font-size:.75em;font-weight:800;background:#d38a12;color:#fff;border-radius:999px;padding:0 .45em}
.tpc-dot{width:.6em;height:.6em;border-radius:50%;background:rgba(127,140,150,.6)}.tpc-dot.ok{background:#2e9e5b}.tpc-dot.crit{background:#d38a12}.tpc-dot.info{background:#3d8fbd}
.tpc-g{border:1px solid rgba(127,140,150,.28);border-radius:.8em;padding:.9em 1.1em;background:rgba(127,140,150,.06);font-size:1.25em}
.tpc-g header{display:flex;align-items:center;gap:.7em;flex-wrap:wrap}.tpc-g h3{margin:0;font-size:1.5em;font-weight:800}.tpc-g header .tpc-at{flex-basis:100%;font-size:.95em;white-space:normal}
.tpc-gc{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr) minmax(0,1.15fr);gap:1.2em;margin-top:.4em}.tpc-gb{min-width:0}.tpc-cgs.v{grid-template-columns:1fr;gap:.5em}.tpc-cgs.v .tpc-cg b{font-size:1.6em}
@media (max-width:1100px){ .tpc-gc{grid-template-columns:1fr 1fr} .tpc-gb:last-child{grid-column:1/-1} }
@media (max-width:760px){ .tpc-gc{grid-template-columns:1fr} .tpc-g{font-size:1em} }
.tpc-par{margin:0;font-size:.8em;opacity:.75}.tpc-mais{font:inherit;color:inherit;background:none;border:0;cursor:pointer;text-decoration:underline}
.tpc-vz{margin:.2em 0;font-size:.8em;opacity:.65}.tpc-vz.ok{color:#2e9e5b;opacity:1;font-weight:600}.tpc-mais{font-size:.75em;opacity:.7;padding-left:.3em}
@media (max-width:1100px){ .tpc-ls{grid-template-columns:repeat(2,minmax(0,1fr))} .tpc-res{grid-template-columns:repeat(3,minmax(0,1fr))} }
@media (max-width:760px){ .tpc-ls{grid-template-columns:1fr} .tpc-res{grid-template-columns:1fr 1fr} .tpc{font-size:15px} }
</style>`);
