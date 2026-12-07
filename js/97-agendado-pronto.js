/* 07/12/2026 · Análise PCP › Produzir · "Agendado × pronto" (prefixo agp)
   Pedido: "agora que temos o módulo do faturamento que traz agendamento e saldo, o que podemos incluir na análise PCP?" → item 1 aprovado.
   Por item: o que está AGENDADO (agendamentos abertos com dia, só o que falta carregar = pendente do Focco) de hoje até 5 dias úteis,
   comparado com o estoque da BASE (o mesmo saldo da Análise) e as ORDENS programadas do painel (com linha e dia).
   Situação: estoque cobre · chega a tempo pela ordem · ordem termina no dia ou depois do agendamento · sem ordem.
   - Ordem "chega a tempo" = termina ANTES do dia do agendamento (ordem atrasada conta como se terminasse hoje).
   - Agendamento com dia já passado e ainda aberto entra em "Hoje".
   - O estoque do robô (Focco, almox. da expedição) só aparece como informação, com a hora da leitura: não entra na conta
     (o robô só traz os itens que estão em carga, e a base é o saldo de todos).
   - Item "sem ordem" ou "ordem depois" com o furo em até 2 dias úteis vai para "Agir hoje"; mais longe, "Esta semana" (só sobe o grupo, nunca desce).
   Não lê nada novo do banco: usa os agendamentos que o módulo Agendamentos já escuta (window.__agend). Sem acesso a Agendamentos, o bloco não aparece. */
const AGP_N=5; // dias úteis depois de hoje
S.agp=S.agp||{todos:false,ok:false};
const AGP_DS=['dom','seg','ter','qua','qui','sex','sáb'];
function agpOn(){ const A=window.__agend; return !!(A&&A.lido&&A.lido.a); }
function agpDias(){ const h=hojeStr(), ds=[h]; let d=h; for(let g=0;g<40&&ds.length<AGP_N+1;g++){ d=addDias(d,1); if(anlUtil(d)) ds.push(d); } return ds; }
/* demanda agendada: {COD:{q:[por dia], un, cargas:[[dia, texto]]}} · vale só durante uma renderização (como o anlDados) */
function agpDem(){ if(S.agp._c) return S.agp._c; const A=window.__agend, ds=agpDias(), fim=ds[ds.length-1], m={};
  (A&&A.abertos||[]).forEach(x=>{ if(x.status!=='agendado'||x.aberto===false||!x.data||x.data>fim) return; const k=x.data<=ds[0]?0:ds.findIndex(d=>d>=x.data); if(k<0) return; /* sábado/feriado: conta no dia útil seguinte */
    const quem=[x.carga?'carga '+String(x.carga).replace(/^0+(?=\d)/,''):'', x.cliente||'', x.data<ds[0]?'atrasado de '+dm(x.data):''].filter(Boolean).join(' · ');
    (x.itens||[]).forEach(i=>{ const q=Math.max(0,+i.pend||0), c=String(i.cod||'').toUpperCase().trim(); if(!q||!c) return;
      const o=m[c]||(m[c]={q:ds.map(()=>0),un:i.un||'',d:i.desc||'',cargas:[]}); o.q[k]+=q; o.cargas.push([k,quem+' · '+anlN(q)]); }); });
  S.agp._c={ds,m}; Promise.resolve().then(()=>{ S.agp._c=null; }); return S.agp._c; }
/* ordens do item ainda por fazer: {num, q, d (dia em que termina, nunca antes de hoje), prog (tem linha e dia)} */
function agpOrdens(r){ const h=hojeStr(); return ((r.x&&r.x.ordens)||[]).map(o=>{ const d0=dataEf(o), d=o.ate&&o.ate>d0?o.ate:d0; return {num:o.num,q:Math.max(0,(+o.total||0)-entregueDe(o)),d:d&&d<h?h:d,linha:o.linha||'',prog:!!(o.linha&&d)}; }).filter(o=>o.q>0); }
/* situação do item (null = nada agendado na janela) */
function agpItem(r){ if(!agpOn()||!r||!r.c) return null; const D=agpDem(), dm_=D.m[String(r.c).toUpperCase()]; if(!dm_) return null;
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
function agpHtml(rows){ if(!agpOn()) return ''; const D=agpDem(), ds=D.ds, por={}; rows.forEach(r=>{ por[String(r.c).toUpperCase()]=r; });
  const xs=[]; rows.forEach(r=>{ const a=agpItem(r); if(a) xs.push({r,a}); });
  const fora=Object.keys(D.m).filter(c=>!por[c]&&!(S.esw.all||[]).some(r=>String(r.c).toUpperCase()===c));
  const ord={sem:0,tarde:1,ordem:2,ok:3}; xs.sort((p,q)=>ord[p.a.st]-ord[q.a.st]||(p.a.furo<0?99:p.a.furo)-(q.a.furo<0?99:q.a.furo)||q.a.totD-p.a.totD);
  const n={sem:0,tarde:0,ordem:0,ok:0}; xs.forEach(x=>n[x.a.st]++);
  const lt=(window.Painel&&window.Painel.estLido&&window.Painel.estLido())||'';
  const head=`<div class="agp-h"><div><h2>${ic('caminhao',18,2)}Agendado × pronto · hoje até ${agpDia(ds[ds.length-1],ds)}</h2><span class="sub" style="margin:0">Cargas agendadas que ainda falta carregar, comparadas com o estoque da base e as ordens programadas. A ordem chega a tempo se termina antes do dia da carga.</span></div>
    <div class="agp-pl">${n.sem?`<span class="esw-pl crit">${n.sem} sem ordem</span>`:''}${n.tarde?`<span class="esw-pl warn">${n.tarde} ordem depois da carga</span>`:''}<span class="esw-pl info">${n.ordem} chega a tempo</span><span class="esw-pl ok">${n.ok} estoque cobre</span></div></div>`;
  if(!xs.length) return `<section class="card agp ok">${head}<div class="empty">Nenhuma carga agendada até ${agpDia(ds[ds.length-1],ds)} com itens destes filtros.${fora.length?' '+fora.length+' '+(fora.length===1?'código agendado não está':'códigos agendados não estão')+' na base.':''}</div></section>`;
  const ver=xs.filter(x=>S.agp.ok||x.a.st==='sem'||x.a.st==='tarde'||x.a.st==='ordem'), lim=S.agp.todos?ver:ver.slice(0,10);
  const th=`<tr><th>Item</th>${ds.map((d,k)=>`<th class="nr">${k===0?'Hoje':agpDia(d,ds)}</th>`).join('')}<th class="nr">Estoque (base)</th><th>Ordens</th><th>Situação</th><th></th></tr>`;
  const tr=({r,a})=>{ const [stT,stC]=AGP_ST[a.st]; const fc=agpFocco(r.c);
    const cel=(q,k)=>{ const ti=a.cargas.filter(c=>c[0]===k).map(c=>c[1]).join('\n'); return `<td class="nr num ${k===a.furo?'agp-fu':''}" ${ti?`title="${esc(ti)}"`:''}>${q?anlN(Math.round(q)):'<span class="t-mut">·</span>'}</td>`; };
    const os=a.prog.slice(0,2).map(o=>`<span class="agp-o">${esc(String(o.num))} · ${anlN(Math.round(o.q))} · ${dm(o.d)}${o.linha?' · '+esc(o.linha):''}</span>`).join('')+(a.fila.length?`<span class="agp-o t-mut">${esc(String(a.fila[0].num))} na fila, sem dia</span>`:'')||'<span class="t-mut">nenhuma</span>';
    const bt=a.st==='sem'?`<button class="fpbtn" data-act="anl-sug" data-c="${esc(r.c)}">${ic('mais',14,2.2)}Programar</button>`:`<button class="lnk" data-act="anl-item" data-c="${esc(r.c)}">Ver item</button>`;
    return `<tr class="agp-${a.st}"><td class="agp-it"><b class="t-teal">${esc(r.c)}</b><small>${esc(String(r.d||'').replace(/^ARGAMASSA\s+/i,'').slice(0,40))}</small></td>${a.q.map(cel).join('')}
      <td class="nr num">${anlN(Math.round(a.est))}${fc!=null?`<small class="agp-fc" title="Estoque no Focco (almox. da expedição), leitura do robô${lt?' às '+esc(String(lt).slice(11,16)):''}. Só informação: a conta usa a base.">Focco agora ${anlN(Math.round(fc))}</small>`:''}</td>
      <td class="agp-os">${os}</td><td><span class="anl-bdg ${stC}">${stT}</span><small class="agp-tx">${esc(a.txt)}</small></td><td>${bt}</td></tr>`; };
  const mais=[ver.length>10?`<button class="lnk" data-act="agp-todos">${S.agp.todos?'Mostrar só os 10 primeiros':'Ver todos os '+ver.length}</button>`:'', `<button class="lnk" data-act="agp-ok">${S.agp.ok?'Esconder os que o estoque cobre':(n.ok===1?'Mostrar também o item que o estoque cobre':'Mostrar também os '+n.ok+' itens que o estoque cobre')}</button>`,
    fora.length?`<span class="t-mut" title="${esc(fora.slice(0,20).join(', '))}">${fora.length} ${fora.length===1?'código agendado não está':'códigos agendados não estão'} na base</span>`:''].filter(Boolean).join(' · ');
  return `<section class="card agp">${head}${lim.length?`<div class="agp-tw"><table class="agp-t"><thead>${th}</thead><tbody>${lim.map(tr).join('')}</tbody></table></div>`:'<div class="empty">Tudo o que está agendado o estoque cobre.</div>'}<div class="agp-pe">${mais}</div></section>`; }
/* entra logo abaixo dos filtros da tela Produzir, com os mesmos filtros (linha, busca, família, embalagem, tipo) */
{ const _f=eswFiltros; eswFiltros=function(){ const h=_f.apply(this,arguments); if(!agpOn()) return h; try{ return h+agpHtml(eswEscopo(S.esw.all||[])); }catch(e){ console.warn('[agendado × pronto]',e); return h; } }; }
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act^="agp-"]'); if(!b) return; const a=b.dataset.act;
  if(a==='agp-todos'){ S.agp.todos=!S.agp.todos; render(); } if(a==='agp-ok'){ S.agp.ok=!S.agp.ok; render(); } });
document.head.insertAdjacentHTML('beforeend',`<style id="agp-css">
.agp{display:flex;flex-direction:column;gap:12px;padding:18px 20px}
.agp-h{display:flex;justify-content:space-between;align-items:flex-start;gap:10px 18px;flex-wrap:wrap}
.agp-h h2{margin:0 0 2px;font-size:16px;font-weight:600;color:var(--teal-strong);display:flex;align-items:center;gap:8px}
.agp-pl{display:flex;gap:6px;flex-wrap:wrap}.esw-pl.info{background:#E6F0F8;color:#1F5F99}
.agp-tw{overflow-x:auto}.agp-t{width:100%;border-collapse:collapse;font-size:13.5px}
.agp-t th{font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.03em;color:var(--muted);text-align:left;padding:6px 8px;border-bottom:1px solid var(--line);white-space:nowrap}
.agp-t td{padding:8px;border-bottom:1px solid var(--line);vertical-align:top}.agp-t .nr{text-align:right}
.agp-it b,.agp-it small,.agp-tx,.agp-fc,.agp-o{display:block}.agp-it small,.agp-tx,.agp-fc{color:var(--muted);font-size:12px;margin-top:2px}
.agp-tx{max-width:300px}.agp-it{min-width:210px}.agp-it small{max-width:230px}.agp-o{font-size:12.5px;white-space:nowrap}
.agp-fu{background:#FBE9E7;font-weight:700;color:#8E332C;border-radius:6px}.agp-tarde .agp-fu{background:#FFF3DC;color:#8A5A00}
.agp-sem{box-shadow:inset 3px 0 0 var(--crit)}.agp-tarde{box-shadow:inset 3px 0 0 var(--warn)}
.agp-t .lnk{white-space:nowrap}
.agp-pe{display:flex;gap:6px;flex-wrap:wrap;font-size:13px}
@media (max-width:860px){ .agp{padding:14px} .agp-tx{max-width:200px} .agp-it{min-width:150px;position:sticky;left:0;background:var(--surface);z-index:1} }
</style>`);
/* para os testes e o console */
try{ if(window.Painel) window.Painel.agendadoPronto={dias:agpDias,item:c=>{ const r=(S.esw.all||[]).find(x=>String(x.c).toUpperCase()===String(c).toUpperCase()); return r?agpItem(r):null; }}; }catch(e){}
try{ if(window.Painel&&window.Painel.anl) window.Painel.anl.item=c=>{ const R=anlDados(); return R&&R.por[c]?{cart:R.por[c].cart,cartPerfil:R.por[c].cartPerfil,ag:R.por[c].ag,proj:R.por[c].proj.map(p=>Math.round(p.c)),st:R.por[c].st,dias:R.dias,agOn:R.agOn}:null; }; }catch(e){}
