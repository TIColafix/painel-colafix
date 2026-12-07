/* 07/12/2026 · Análise PCP › Produzir › "Agendado × pronto" (prefixo agp)
   Pedido: "agora que temos o módulo do faturamento que traz agendamento e saldo, o que podemos incluir na análise PCP?" → item 1 aprovado.
   Depois (mesmo dia): "esse módulo pode melhorar o visual, incluir filtros e possibilidade de entrar no item e ver detalhes, ser uma aba própria"
   → virou a aba `anlagp` ao lado de "O que precisa produzir"; em Produzir fica só uma faixa com o resumo e o link.
   Por item: o que está AGENDADO (agendamentos abertos com dia, só o que falta carregar = pendente do Focco) de hoje até N dias úteis,
   comparado com o estoque da BASE (o mesmo saldo da Análise) e as ORDENS programadas do painel (com linha e dia).
   Situação: estoque cobre · chega a tempo pela ordem · ordem termina no dia ou depois do agendamento · sem ordem.
   - Ordem "chega a tempo" = termina ANTES do dia do agendamento (ordem atrasada conta como se terminasse hoje).
   - Agendamento com dia já passado e ainda aberto entra em "Hoje".
   - O estoque do robô (Focco, almox. da expedição) só aparece como informação, com a hora da leitura: não entra na conta.
   - Item "sem ordem" ou "ordem depois" com o furo em até 2 dias úteis vai para "Agir hoje"; mais longe, "Esta semana" (só sobe o grupo;
     sempre com 5 dias úteis, não depende do filtro de período da aba).
   - Clicar no item abre a MESMA janela do item da Análise (anlModal), que ganhou a seção "Cargas × produção" (agpSecItem).
   Não lê nada novo do banco: usa os agendamentos que o módulo Agendamentos já escuta (window.__agend). Sem acesso a Agendamentos, a aba avisa. */
const AGP_N=5; // dias úteis depois de hoje (padrão)
S.agp=Object.assign({q:'',lin:'',st:'acao',hz:5},S.agp||{});
const AGP_DS=['dom','seg','ter','qua','qui','sex','sáb'];
function agpOn(){ const A=window.__agend; return !!(A&&A.lido&&A.lido.a); }
function agpDias(n){ const N=n||AGP_N, h=hojeStr(), ds=[h]; let d=h; for(let g=0;g<40&&ds.length<N+1;g++){ d=addDias(d,1); if(anlUtil(d)) ds.push(d); } return ds; }
/* demanda agendada: {COD:{q:[por dia], un, d, cargas:[{k,carga,cli,q,atr,id}]}} · vale só durante uma renderização (como o anlDados) */
function agpDem(n){ const N=n||AGP_N; S.agp._c=S.agp._c||{}; if(S.agp._c[N]) return S.agp._c[N]; const A=window.__agend, ds=agpDias(N), fim=ds[ds.length-1], m={};
  (A&&A.abertos||[]).forEach(x=>{ if(x.status!=='agendado'||x.aberto===false||!x.data||x.data>fim) return; const k=x.data<=ds[0]?0:ds.findIndex(d=>d>=x.data); if(k<0) return; /* sábado/feriado: conta no dia útil seguinte */
    (x.itens||[]).forEach(i=>{ const q=Math.max(0,+i.pend||0), c=String(i.cod||'').toUpperCase().trim(); if(!q||!c) return;
      const o=m[c]||(m[c]={q:ds.map(()=>0),un:i.un||'',d:i.desc||'',cargas:[]}); o.q[k]+=q;
      const cg=x.carga?String(x.carga).replace(/^0+(?=\d)/,''):''; const ja=cg&&o.cargas.find(z=>z.carga===cg&&z.k===k);
      if(ja) ja.q+=q; else o.cargas.push({k,carga:cg,cli:x.cliente||'',q,atr:x.data<ds[0]?x.data:'',id:x._id,emp:x.empresa&&x.empresa.nome||''}); }); });
  S.agp._c[N]={ds,m}; Promise.resolve().then(()=>{ S.agp._c=null; }); return S.agp._c[N]; }
/* ordens do item ainda por fazer: {num, q, d (dia em que termina, nunca antes de hoje), prog (tem linha e dia), atr (já devia ter terminado)} */
function agpOrdens(r){ const h=hojeStr(); return ((r.x&&r.x.ordens)||[]).map(o=>{ const d0=dataEf(o), d=o.ate&&o.ate>d0?o.ate:d0; return {num:o.num,id:o._id,q:Math.max(0,(+o.total||0)-entregueDe(o)),d:d&&d<h?h:d,d0:d,atr:!!(d&&d<h),linha:o.linha||'',prog:!!(o.linha&&d)}; }).filter(o=>o.q>0); }
/* situação do item (null = nada agendado na janela) */
function agpItem(r,n){ if(!agpOn()||!r||!r.c) return null; const D=agpDem(n), dm_=D.m[String(r.c).toUpperCase()]; if(!dm_) return null;
  const ds=D.ds, est=Math.max(0,+r.tot||0), ords=agpOrdens(r), prog=ords.filter(o=>o.prog), fila=ords.filter(o=>!o.prog);
  const tudo=est+prog.reduce((a,o)=>a+o.q,0); let cum=0, furo=-1, faltaF=0;
  for(let k=0;k<ds.length;k++){ cum+=dm_.q[k]; const pronto=est+prog.filter(o=>o.d<ds[k]).reduce((a,o)=>a+o.q,0); if(furo<0&&cum>pronto){ furo=k; faltaF=cum-pronto; } }
  const totD=cum; let st, txt;
  if(furo<0){ st=totD<=est?'ok':'ordem'; txt=st==='ok'?'O estoque cobre':'Chega a tempo pela ordem '+prog.filter(o=>o.d<ds[ds.length-1]).map(o=>o.num).slice(0,2).join(', '); }
  else if(tudo>=dm_.q.slice(0,furo+1).reduce((a,b)=>a+b,0)){ st='tarde'; const o=prog.filter(o=>o.d>=ds[furo]).sort((a,b)=>a.d<b.d?-1:1)[0]; txt='A ordem '+(o?o.num+' termina '+dm(o.d):'')+' e a carga é '+agpDia(ds[furo],ds); }
  else { st='sem'; txt='Faltam '+anlN(Math.round(faltaF))+' para '+agpDia(ds[furo],ds)+(fila.length?' · ordem '+fila[0].num+' na fila, sem dia':' · sem ordem'); }
  return {st,txt,furo,faltaF,totD,est,q:dm_.q,un:dm_.un,cargas:dm_.cargas,prog,fila,ds}; }
function agpDia(d,ds){ return d===ds[0]?'hoje':d===ds[1]?'amanhã':AGP_DS[new Date(d+'T12:00:00').getDay()]+' '+dm(d); }
/* "Agir hoje" / "Esta semana" também pelo agendado (só sobe o grupo) */
{ const _g=eswGrupo; eswGrupo=function(r){ const g=_g.apply(this,arguments); if(g==='hoje') return g; let a=null; try{ a=agpItem(r); }catch(e){} if(!a||(a.st!=='sem'&&a.st!=='tarde')) return g; return a.furo<=2?'hoje':'semana'; }; }
/* estoque do robô (informativo): soma das empresas */
function agpFocco(c){ try{ const P=window.Painel; return P&&P.estCod?P.estCod(c):null; }catch(e){ return null; } }
const AGP_ST={sem:['Sem ordem','crit'],tarde:['Ordem depois da carga','warn'],ordem:['Chega a tempo','teal'],ok:['Estoque cobre','ok']};
const AGP_ORD={sem:0,tarde:1,ordem:2,ok:3};
const agpNorm=t=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();

/* ---------- dados da aba ---------- */
function agpLista(n){ const R=anlDados(); if(!R) return null; const rows=anlEstRows(R).map(anlEstX), por={}; rows.forEach(r=>{ por[String(r.c).toUpperCase()]=r; });
  const D=agpDem(n), xs=[]; rows.forEach(r=>{ const a=agpItem(r,n); if(a) xs.push({r,a}); });
  xs.sort((p,q)=>AGP_ORD[p.a.st]-AGP_ORD[q.a.st]||(p.a.furo<0?99:p.a.furo)-(q.a.furo<0?99:q.a.furo)||q.a.faltaF-p.a.faltaF||q.a.totD-p.a.totD);
  return {R,D,xs,fora:Object.keys(D.m).filter(c=>!por[c])}; }
const agpPassa=(x,F)=>(!F.lin||(x.r.lp||[]).includes(F.lin))&&(F.st==='todas'||(F.st==='acao'?(x.a.st==='sem'||x.a.st==='tarde'):x.a.st===F.st));

/* ---------- a aba ---------- */
function vAgp(){
  if(!window.__agend) return `<section class="card"><div class="empty">Esta aba usa os Agendamentos: peça acesso ao módulo Agendamentos para ver as cargas aqui.</div></section>`;
  if(!agpOn()) return `<section class="card"><div class="empty">Carregando os agendamentos…</div></section>`;
  const L=agpLista(S.agp.hz); if(!L) return `<section class="card"><div class="empty">Carregando a base da Análise…</div></section>`;
  const F=S.agp, ds=L.D.ds, hz=ds.length-1, n={sem:0,tarde:0,ordem:0,ok:0}; L.xs.forEach(x=>n[x.a.st]++);
  const lins=[...new Set(L.xs.flatMap(x=>x.r.lp||[]))].sort((a,b)=>linhasOrd().indexOf(a)-linhasOrd().indexOf(b));
  const vis=L.xs.filter(x=>agpPassa(x,F));
  const am=ds[1], saiAm=L.xs.reduce((t,x)=>t+(x.a.q[1]||0),0), saiHj=L.xs.reduce((t,x)=>t+(x.a.q[0]||0),0);
  const faltaAm=L.xs.filter(x=>(x.a.st==='sem'||x.a.st==='tarde')&&x.a.furo>=0&&x.a.furo<=1).reduce((t,x)=>t+x.a.faltaF,0);
  const tile=(k,v,t,s,cls)=>`<button type="button" class="agp-k ${cls||''} ${F.st===k?'on':''}" data-act="agp-st" data-v="${k}" aria-pressed="${F.st===k}"><b class="num">${v}</b><span>${t}</span>${s?`<small>${s}</small>`:''}</button>`;
  const chip=(act,v,t,on)=>`<button type="button" class="agp-ch ${on?'on':''}" data-act="${act}" data-v="${esc(v)}" aria-pressed="${!!on}">${t}</button>`;
  const head=`<section class="card agp-top">
    <div class="agp-tt"><div><h2>${ic('caminhao',20,2)}Agendado × pronto</h2><p class="sub">Cargas agendadas que ainda falta carregar, de hoje até ${esc(agpDia(ds[hz],ds))}, comparadas com o estoque da base e as ordens programadas.
      A ordem chega a tempo se termina <b>antes</b> do dia da carga.</p></div>
      <div class="agp-sai"><span>Sai hoje <b class="num">${anlN(Math.round(saiHj))}</b></span><span>Sai amanhã <b class="num">${anlN(Math.round(saiAm))}</b></span>${faltaAm>0?`<span class="crit">Falta produzir até amanhã <b class="num">${anlN(Math.round(faltaAm))}</b></span>`:''}</div></div>
    <div class="agp-ks">${tile('sem',n.sem,'Sem ordem','não há ordem que cubra','crit')}${tile('tarde',n.tarde,'Ordem depois da carga','a ordem termina tarde','warn')}${tile('ordem',n.ordem,'Chega a tempo','pela ordem','info')}${tile('ok',n.ok,'Estoque cobre','não precisa produzir','ok')}</div></section>`;
  const fil=`<section class="card agp-fil">
    <label class="agp-q">${ic('lupa',16,2)}<input type="search" id="agp-q" placeholder="Procurar código, produto ou cliente" value="${esc(F.q)}" autocomplete="off" aria-label="Procurar"></label>
    <div class="agp-grp"><span class="agp-gl">Linha</span>${chip('agp-lin','','Todas',!F.lin)}${lins.map(l=>chip('agp-lin',l,esc(l),F.lin===l)).join('')}</div>
    <div class="agp-grp"><span class="agp-gl">Período</span>${chip('agp-hz','1','Hoje e amanhã',F.hz===1)}${chip('agp-hz','5','5 dias úteis',F.hz===5)}</div>
    <div class="agp-grp"><span class="agp-gl">Situação</span>${chip('agp-st','acao','Precisa agir',F.st==='acao')}${chip('agp-st','todas','Todas',F.st==='todas')}</div>
    <span class="agp-cnt" id="agp-cnt"></span></section>`;
  const th=`<tr><th>Item</th>${ds.map((d,k)=>`<th class="nr">${k===0?'Hoje':k===1?'Amanhã':esc(AGP_DS[new Date(d+'T12:00:00').getDay()]+' '+dm(d))}</th>`).join('')}<th class="nr">Estoque</th><th class="nr">Falta</th><th>Ordens</th><th>Situação</th><th aria-hidden="true"></th></tr>`;
  const tr=({r,a})=>{ const [stT,stC]=AGP_ST[a.st];
    const cel=(q,k)=>{ const cs=a.cargas.filter(c=>c.k===k); const ti=cs.map(c=>(c.carga?'carga '+c.carga+' · ':'')+c.cli+' · '+anlN(Math.round(c.q))).join('\n');
      return `<td class="nr num ${k===a.furo?'agp-fu':''} ${q?'':'agp-z'}" ${ti?`title="${esc(ti)}"`:''}>${q?anlN(Math.round(q)):'·'}${cs.length>1?`<small>${cs.length} cargas</small>`:''}</td>`; };
    const pend=a.prog.concat(a.fila), os=pend.length?`<b class="num">${anlN(Math.round(pend.reduce((t,o)=>t+o.q,0)))}</b><small>${pend.length} ordem${pend.length>1?'s':''} · ${a.prog.length?'próx. '+esc(dm(a.prog.slice().sort((p,q)=>p.d<q.d?-1:1)[0].d)):'na fila'}</small>`:'<span class="t-mut">nenhuma</span>';
    const busca=agpNorm([r.c,r.d,(r.lp||[]).join(' '),a.cargas.map(c=>c.cli+' '+c.carga).join(' ')].join(' '));
    return `<tr class="agp-r agp-${a.st}" data-act="anl-item" data-c="${esc(r.c)}" data-b="${esc(busca)}" tabindex="0" title="Abrir o item">
      <td class="agp-it"><b>${esc(r.c)}</b><span>${esc(String(r.d||'').replace(/^ARGAMASSA\s+/i,''))}</span><small>${esc((r.lp||[]).join(' · ')||'sem linha')}</small></td>${a.q.map(cel).join('')}
      <td class="nr num">${anlN(Math.round(a.est))}</td>
      <td class="nr num">${a.st==='sem'||a.st==='tarde'?`<b class="${a.st==='sem'?'t-crit':'agp-w'}">${anlN(Math.round(a.faltaF))}</b><small>até ${esc(agpDia(ds[a.furo],ds))}</small>`:'<span class="t-mut">—</span>'}</td>
      <td class="agp-os">${os}</td><td class="agp-si"><span class="anl-bdg ${stC}">${stT}</span><small>${esc(a.txt)}</small></td><td class="agp-ch2" aria-hidden="true">›</td></tr>`; };
  const corpo=vis.length?`<div class="agp-tw"><table class="agp-t"><thead>${th}</thead><tbody>${vis.map(tr).join('')}</tbody></table></div>`
    :`<div class="empty">${L.xs.length?(F.st==='acao'?'Nenhum item precisa de ação nesses filtros: o estoque ou as ordens cobrem as cargas. Veja "Todas".':'Nenhum item com esses filtros.'):'Nenhuma carga agendada até '+esc(agpDia(ds[hz],ds))+'.'}</div>`;
  const pe=L.fora.length?`<p class="agp-pe t-mut" title="${esc(L.fora.slice(0,30).join(', '))}">${L.fora.length} ${L.fora.length===1?'código agendado não está':'códigos agendados não estão'} na base da Análise (sem saldo importado).</p>`:'';
  Promise.resolve().then(agpFiltra);
  return head+fil+`<section class="card agp-lst">${corpo}${pe}</section>`; }
/* busca: filtra as linhas sem redesenhar (o campo não perde o foco) */
function agpFiltra(){ const t=agpNorm(S.agp.q).split(/\s+/).filter(Boolean); let n=0, k=0; document.querySelectorAll('.agp-lst tr.agp-r').forEach(r=>{ k++; const ok=t.every(w=>(r.dataset.b||'').includes(w)); if(r.hidden!==!ok) r.hidden=!ok; if(ok) n++; });
  const c=document.getElementById('agp-cnt'); if(c){ const tx=k?(t.length?n+' de '+k+' itens':k+(k===1?' item':' itens')):''; if(c.textContent!==tx) c.textContent=tx; } }
document.addEventListener('input',e=>{ if(e.target&&e.target.id==='agp-q'){ S.agp.q=e.target.value; agpFiltra(); } });
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act^="agp-"]'); if(!b) return; const a=b.dataset.act, v=b.dataset.v;
  if(a==='agp-st'){ S.agp.st=S.agp.st===v&&v!=='acao'&&v!=='todas'?'acao':v; render(); }
  if(a==='agp-lin'){ S.agp.lin=v||''; render(); }
  if(a==='agp-hz'){ S.agp.hz=+v||AGP_N; render(); }
  if(a==='agp-ir'){ go('anlagp'); } });
document.addEventListener('keydown',ev=>{ const r=ev.target&&ev.target.closest&&ev.target.closest('tr.agp-r'); if(r&&(ev.key==='Enter'||ev.key===' ')){ ev.preventDefault(); r.click(); } });

/* ---------- em Produzir: só a faixa de resumo com o link para a aba ---------- */
function agpFaixa(){ if(!agpOn()) return ''; const L=agpLista(AGP_N); if(!L||!L.xs.length) return ''; const n={sem:0,tarde:0,ordem:0,ok:0}; L.xs.forEach(x=>n[x.a.st]++);
  const fA=L.xs.filter(x=>(x.a.st==='sem'||x.a.st==='tarde')&&x.a.furo>=0&&x.a.furo<=1).reduce((t,x)=>t+x.a.faltaF,0);
  return `<button type="button" class="card agp-fx ${n.sem?'crit':n.tarde?'warn':'ok'}" data-act="agp-ir">${ic('caminhao',18,2)}<b>Agendado × pronto</b>
    <span>${n.sem?`<i class="crit">${n.sem} sem ordem</i>`:''}${n.tarde?`<i class="warn">${n.tarde} ordem depois da carga</i>`:''}<i class="info">${n.ordem} chega a tempo</i><i class="ok">${n.ok} estoque cobre</i></span>
    ${fA>0?`<em>falta produzir até amanhã <b class="num">${anlN(Math.round(fA))}</b></em>`:''}<u>Abrir ›</u></button>`; }
{ const _f=eswFiltros; eswFiltros=function(){ const h=_f.apply(this,arguments); if(!agpOn()) return h; try{ return h+agpFaixa(); }catch(e){ console.warn('[agendado × pronto]',e); return h; } }; }

/* ---------- dentro do item (janela da Análise): "Cargas × produção" ---------- */
function agpSecItem(x){ if(!agpOn()||!x) return ''; const r={c:x.c,tot:x.base,x}, a=agpItem(r,AGP_N); if(!a) return '';
  const ds=a.ds, [stT,stC]=AGP_ST[a.st], fc=agpFocco(x.c), lt=(window.Painel&&window.Painel.estLido&&window.Painel.estLido())||'';
  let cum=0; const dias=ds.map((d,k)=>{ cum+=a.q[k]; const entra=a.prog.filter(o=>o.d===d).reduce((t,o)=>t+o.q,0), antes=a.est+a.prog.filter(o=>o.d<d).reduce((t,o)=>t+o.q,0); return {d,k,sai:a.q[k],entra,fica:antes+entra-cum,furo:k===a.furo}; });
  const card=z=>`<div class="agp-dc ${z.furo?'fu':''} ${z.fica<0?'neg':''}"><span class="agp-dl">${esc(z.k===0?'Hoje':z.k===1?'Amanhã':AGP_DS[new Date(z.d+'T12:00:00').getDay()]+' '+dm(z.d))}</span>
    <div><small>Sai</small><b class="num">${z.sai?anlN(Math.round(z.sai)):'—'}</b></div><div><small>Ordens</small><b class="num ${z.entra?'agp-en':''}">${z.entra?'+'+anlN(Math.round(z.entra)):'—'}</b></div><div><small>Fica</small><b class="num">${anlN(Math.round(z.fica))}</b></div>${z.furo?`<em class="agp-fe">faltam ${anlN(Math.round(a.faltaF))} na hora da carga</em>`:''}</div>`;
  const cgs=a.cargas.slice().sort((p,q)=>p.k-q.k||q.q-p.q);
  const ords=a.prog.concat(a.fila).sort((p,q)=>(p.prog?0:1)-(q.prog?0:1)||String(p.d||'').localeCompare(String(q.d||'')));
  return `<div class="agp-sec"><div class="agp-sh"><div class="label">CARGAS × PRODUÇÃO · HOJE ATÉ ${esc(agpDia(ds[ds.length-1],ds).toUpperCase())}</div><span class="anl-bdg ${stC}">${stT}</span></div>
    <p class="agp-st">${esc(a.txt)}${a.st==='sem'?` <button class="fpbtn" data-act="anl-sug" data-c="${esc(x.c)}">${ic('mais',14,2.2)}Programar</button>`:''}</p>
    <div class="agp-dias">${dias.map(card).join('')}</div>
    <p class="agp-nt">Estoque da base <b class="num">${anlN(Math.round(a.est))}</b>${fc!=null?` · Focco agora <b class="num">${anlN(Math.round(fc))}</b><small> (robô${lt?' '+esc(String(lt).slice(11,16)):''}, só informação)</small>`:''} · "Fica" = estoque + ordens que terminam até o dia − o que já saiu.</p>
    <div class="two agp-2">
     <div><div class="label" style="margin-bottom:4px">CARGAS AGENDADAS (${cgs.length})</div>${cgs.map(c=>`<div class="impl"><span><b>${esc(c.k===0?'Hoje':c.k===1?'Amanhã':AGP_DS[new Date(ds[c.k]+'T12:00:00').getDay()]+' '+dm(ds[c.k]))}</b> · ${c.carga?'carga '+esc(c.carga)+' · ':''}${esc(c.cli)}${c.atr?` <small class="t-crit">ficou de ${esc(dm(c.atr))}</small>`:''}</span><span class="num">${anlN(Math.round(c.q))} ${esc(String(a.un||'').toLowerCase())}</span></div>`).join('')}</div>
     <div><div class="label" style="margin-bottom:4px">ORDENS PARA ESTE ITEM</div>${ords.length?ords.map(o=>`<div class="impl" style="cursor:pointer" data-act="anl-ordem" data-id="${esc(o.id)}"><span><b class="num">${esc(String(o.num))}</b> · ${o.prog?esc(o.linha)+' · '+esc(dm(o.d0))+(o.atr?' <small class="t-crit">atrasada</small>':''):'<span style="color:var(--warn-ink)">na fila, sem dia</span>'}</span><span class="num">${anlN(Math.round(o.q))}</span></div>`).join(''):'<div class="sub" style="margin:0;font-size:12.5px">Nenhuma ordem aberta.</div>'}</div>
    </div>${S.view!=='anlagp'?`<button class="lnk" data-act="agp-ir" style="align-self:flex-start">Ver todos os itens em Agendado × pronto ›</button>`:''}</div>`; }
{ const _m=anlModal; anlModal=function(R){ let h=_m.apply(this,arguments); try{ const x=R&&R.por[S.anl.item]; const sec=agpSecItem(x); if(sec){ const k='<div><div class="label">SALDO PREVISTO'; h=h.includes(k)?h.replace(k,sec+k):h; } }catch(e){ console.warn('[agp item]',e); } return h; }; }

/* ---------- ligação da aba ---------- */
VIEWS.anlagp={nome:'Agendado × pronto',ic:'caminhao',mob:'Agendado'}; CRUMB.anlagp='Agendado × pronto'; S.extViews=S.extViews||{};
S.extViews.anlagp=()=>{ let h=''; try{ h=vAgp(); }catch(e){ console.warn('[agendado × pronto]',e); h='<section class="card"><div class="empty">Não foi possível montar a tela.</div></section>'; } const R=S.anl.item?anlDados():null; return banner()+h+(R?anlModal(R):''); };
function agpReg(){ const M=MODS.find(x=>x.id==='analise'); if(M&&!M.views.includes('anlagp')){ const i=M.views.indexOf('anlest'); M.views.splice(i>=0?i+1:M.views.length,0,'anlagp'); }
  try{ const g=(NAV_GRP.analise||[]).find(x=>x.k==='prod'); if(g&&!g.v.includes('anlagp')){ const i=g.v.indexOf('anlest'); g.v.splice(i>=0?i+1:g.v.length,0,'anlagp'); } }catch(e){} }
agpReg(); setTimeout(agpReg,0);

document.head.insertAdjacentHTML('beforeend',`<style id="agp-css">
.esw-pl.info{background:#E6F0F8;color:#1F5F99}
.agp-top{display:flex;flex-direction:column;gap:16px;padding:20px 22px}
.agp-tt{display:flex;justify-content:space-between;gap:12px 24px;flex-wrap:wrap;align-items:flex-start}
.agp-tt h2{margin:0 0 4px;font-size:20px;font-weight:700;color:var(--teal-strong);display:flex;align-items:center;gap:10px}
.agp-tt .sub{margin:0;max-width:720px;font-size:13.5px}
.agp-sai{display:flex;gap:8px;flex-wrap:wrap}.agp-sai span{background:var(--surface-2);border-radius:10px;padding:8px 12px;font-size:13px;color:var(--muted);display:flex;flex-direction:column;gap:2px}
.agp-sai b{font-size:18px;color:var(--ink)}.agp-sai .crit{background:#FBE9E7;color:#8E332C}.agp-sai .crit b{color:#8E332C}
.agp-ks{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.agp-k{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;border:1.5px solid var(--line);background:var(--surface);border-radius:12px;padding:12px 14px;cursor:pointer;font:inherit;color:inherit;border-left-width:5px}
.agp-k b{font-size:26px;line-height:1.1}.agp-k span{font-weight:700;font-size:14px}.agp-k small{color:var(--muted);font-size:12px}
.agp-k.crit{border-left-color:var(--crit)}.agp-k.crit b{color:var(--crit)}.agp-k.warn{border-left-color:var(--warn)}.agp-k.warn b{color:#8A5A00}
.agp-k.info{border-left-color:#1F5F99}.agp-k.info b{color:#1F5F99}.agp-k.ok{border-left-color:var(--ok,#2E7D5B)}.agp-k.ok b{color:var(--ok,#2E7D5B)}
.agp-k.on{background:var(--surface-2);box-shadow:0 0 0 2px var(--teal-strong) inset}.agp-k:hover{background:var(--surface-2)}
.agp-fil{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;padding:14px 18px}
.agp-q{display:flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:10px;padding:0 10px;min-width:260px;flex:1 1 260px;background:var(--surface);color:var(--muted)}
.agp-q input{border:0;outline:0;background:transparent;font:inherit;font-size:14px;padding:9px 0;flex:1;color:var(--ink)}
.agp-grp{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.agp-gl{font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--muted);margin-right:2px}
.agp-ch{font:inherit;font-size:13px;font-weight:600;border:1px solid var(--line);background:var(--surface);border-radius:999px;padding:6px 12px;cursor:pointer;color:var(--ink)}
.agp-ch.on{background:var(--teal-strong);border-color:var(--teal-strong);color:#fff}
.agp-cnt{margin-left:auto;font-size:13px;color:var(--muted)}
.agp-lst{padding:6px 8px 8px}.agp-tw{overflow-x:auto}.agp-t{width:100%;border-collapse:collapse;font-size:14px}
.agp-t th{font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.03em;color:var(--muted);text-align:left;padding:10px;border-bottom:1px solid var(--line);white-space:nowrap}
.agp-t td{padding:12px 10px;border-bottom:1px solid var(--line);vertical-align:middle}.agp-t .nr{text-align:right}
.agp-t td small{display:block;color:var(--muted);font-size:11.5px;font-weight:400;margin-top:2px}
.agp-r{cursor:pointer}.agp-r:hover td{background:var(--surface-2)}.agp-r:focus-visible{outline:2px solid var(--teal-strong);outline-offset:-2px}
.agp-it{min-width:230px}.agp-it b{display:block;font-size:15px;color:var(--teal-strong)}.agp-it span{display:block;font-size:12.5px;color:var(--ink);max-width:280px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.agp-z{color:var(--muted)}.agp-fu{background:#FBE9E7!important;font-weight:800;color:#8E332C}.agp-tarde .agp-fu{background:#FFF3DC!important;color:#8A5A00}
.agp-w{color:#8A5A00}.agp-os{white-space:nowrap}.agp-si{min-width:220px}.agp-si small{max-width:300px}
.agp-sem td:first-child{box-shadow:inset 4px 0 0 var(--crit)}.agp-tarde td:first-child{box-shadow:inset 4px 0 0 var(--warn)}.agp-ordem td:first-child{box-shadow:inset 4px 0 0 #1F5F99}
.agp-ch2{color:var(--muted);font-size:22px;width:20px;text-align:center}
.agp-pe{margin:10px 10px 4px;font-size:12.5px}
.agp-fx{display:flex;align-items:center;gap:10px 14px;flex-wrap:wrap;width:100%;text-align:left;font:inherit;color:inherit;padding:12px 18px;cursor:pointer;border:1px solid var(--line);border-left:5px solid var(--ok,#2E7D5B)}
.agp-fx.crit{border-left-color:var(--crit)}.agp-fx.warn{border-left-color:var(--warn)}.agp-fx>b{color:var(--teal-strong);font-size:15px}
.agp-fx span{display:flex;gap:6px;flex-wrap:wrap}.agp-fx i{font-style:normal;font-size:12.5px;font-weight:700;border-radius:999px;padding:3px 10px;background:var(--surface-2)}
.agp-fx i.crit{background:#FBE9E7;color:#8E332C}.agp-fx i.warn{background:#FFF3DC;color:#8A5A00}.agp-fx i.info{background:#E6F0F8;color:#1F5F99}.agp-fx i.ok{background:#E3F2EA;color:#2E6B4F}
.agp-fx em{font-style:normal;font-size:13px;color:#8E332C}.agp-fx u{margin-left:auto;text-decoration:none;font-weight:700;color:var(--teal-strong)}
.agp-sec{display:flex;flex-direction:column;gap:10px;border:1.5px solid var(--line);border-radius:12px;padding:14px 16px}
.agp-sh{display:flex;justify-content:space-between;align-items:center;gap:10px}.agp-st{margin:0;font-size:14px;display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.agp-dias{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px}
.agp-dc{border:1px solid var(--line);border-radius:10px;padding:8px 10px;display:flex;flex-direction:column;gap:4px;background:var(--surface)}
.agp-dc>div{display:flex;justify-content:space-between;align-items:baseline;gap:6px}.agp-dc small{color:var(--muted);font-size:11.5px}.agp-dc b{font-size:14px}
.agp-dl{font-weight:700;font-size:13px;color:var(--teal-strong)}.agp-en{color:#2E6B4F}
.agp-dc.fu{border-color:var(--crit);background:#FFF6F5}.agp-dc.neg div:last-child b{color:var(--crit)}
.agp-fe{font-style:normal;font-size:11.5px;font-weight:700;color:#8E332C;line-height:1.25}
.agp-nt{margin:0;font-size:12.5px;color:var(--muted)}.agp-2{gap:16px}
@media (max-width:900px){ .agp-t td.agp-it,.agp-t th:first-child{position:sticky;left:0;z-index:1;background:var(--surface)} .agp-ks{grid-template-columns:repeat(2,minmax(0,1fr))} .agp-q{min-width:0} .agp-cnt{margin-left:0} .agp-it{min-width:150px} .agp-si{min-width:160px} }
</style>`);
/* para os testes e o console */
try{ if(window.Painel) window.Painel.agendadoPronto={dias:n=>agpDias(n),item:(c,n)=>{ const R=anlDados(); const x=R&&R.por[c]; if(!x) return null; const r=(anlEstRows(R).find(y=>y.c===c)); return r?agpItem(r,n):null; }}; }catch(e){}
try{ if(window.Painel&&window.Painel.anl) window.Painel.anl.item=c=>{ const R=anlDados(); return R&&R.por[c]?{cart:R.por[c].cart,cartPerfil:R.por[c].cartPerfil,ag:R.por[c].ag,proj:R.por[c].proj.map(p=>Math.round(p.c)),st:R.por[c].st,dias:R.dias,agOn:R.agOn}:null; }; }catch(e){}
