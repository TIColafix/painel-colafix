/* 07/12/2026 · Análise PCP › Produzir › "Cargas do dia" (prefixo cgd)
   Pedido (com a foto dos Totais do dia da TV do Diário de bordo): "consegue fazer uma aba que represente isso no Análise PCP? com o saldo do item
   e agendamento e os dias de hoje, amanhã… e o total de paletes e sacos, e quando aperto vejo as informações".
   - Dias: Hoje (inclui agendamento aberto de dia que já passou) · próximos 2 dias úteis · "Hoje até <3º dia>" somando tudo.
   - Só o que FALTA CARREGAR (pendente do Focco nos agendamentos abertos), igual ao "Falta carregar" da TV.
   - Totais: paletes fechados, sacos soltos, sacos no total, paletes com os soltos, peso, materiais, cargas; por empresa.
   - Saldo = estoque da BASE da Análise (o mesmo de O que precisa produzir). "Saldo depois" = saldo − tudo que sai de hoje até o dia escolhido
     (é o que sobra se nada for produzido). "Sem saldo suficiente" = saldo depois negativo.
   - Tocar no material abre os detalhes: por dia (sai / saldo depois), as cargas (cliente, empresa, paletes), as ordens abertas do item
     e o estoque do Focco (robô, só informação); dali dá para abrir a janela completa do item da Análise.
   Usa os agendamentos que o módulo Agendamentos já escuta (window.__agend) e os paletes cadastrados (Painel.agSomaItens). */
"use strict";
S.cgd=Object.assign({d:0,q:'',emp:'',so:false,it:null},S.cgd||{});
function cgdOn(){ const A=window.__agend; return !!(A&&A.lido&&A.lido.a); }
const cgdNomeD=(k,ds)=>k==='ac'?'Hoje até '+AGP_DS[new Date(ds[ds.length-1]+'T12:00:00').getDay()]+' '+dm(ds[ds.length-1]):(k===0?'Hoje · ':'')+AGP_DS[new Date(ds[k]+'T12:00:00').getDay()]+' '+dm(ds[k]);
const cgdN=(x,d)=>Number(x||0).toLocaleString('pt-BR',{maximumFractionDigits:d==null?0:d});
/* paletes: pp = unidades por palete; f fechados + r soltos */
const cgdPal=(q,pp)=>{ if(!(pp>0)) return null; const f=Math.floor(q/pp+1e-9); return {f,r:Math.round((q-f*pp)*100)/100}; };
/* tudo que falta carregar de hoje até o 3º dia útil, por item: {COD:{c,d,un,q:[por dia],pe:{emp:q por dia[]},cargas:[]}} */
function cgdDados(){ if(S.cgd._c) return S.cgd._c; const A=window.__agend, ds=agpDias(2), fim=ds[ds.length-1], m={}; const cargas=[new Set(),new Set(),new Set()];
  (A&&A.abertos||[]).forEach(x=>{ if(x.status!=='agendado'||x.aberto===false||!x.data||x.data>fim) return; const k=x.data<=ds[0]?0:ds.findIndex(d=>d>=x.data); if(k<0) return;
    const em=(x.empresa&&x.empresa.nome)||'Sem empresa', cg=x.carga?String(x.carga).replace(/^0+(?=\d)/,''):''; let tem=false;
    (x.itens||[]).forEach(i=>{ const q=Math.max(0,+i.pend||0), c=String(i.cod||'').toUpperCase().trim(); if(!q||!c) return; tem=true;
      const o=m[c]||(m[c]={c,d:i.desc||'',un:i.un||'',q:[0,0,0],pe:{},cargas:[]}); o.q[k]+=q; (o.pe[em]||(o.pe[em]=[0,0,0]))[k]+=q; if(!o.d&&i.desc) o.d=i.desc;
      const ja=o.cargas.find(z=>z.k===k&&z.carga===cg&&z.id===x._id); if(ja) ja.q+=q; else o.cargas.push({k,carga:cg,cli:x.cliente||'',emp:em,q,atr:x.data<ds[0]?x.data:'',id:x._id}); });
    if(tem) cargas[k].add(cg?'c'+cg:'a'+x._id); });
  S.cgd._c={ds,m,cargas}; Promise.resolve().then(()=>{ S.cgd._c=null; }); return S.cgd._c; }
/* quantidade do item no período escolhido (k = 0,1,2 ou 'ac') */
const cgdQ=(arr,k)=>k==='ac'?arr.reduce((a,b)=>a+b,0):arr[k]||0;
const cgdAte=(arr,k)=>arr.slice(0,k==='ac'?arr.length:k+1).reduce((a,b)=>a+b,0);
function cgdLista(){ const D=cgdDados(), k=S.cgd.d, R=(()=>{ try{ return anlDados(); }catch(e){ return null; } })();
  const xs=Object.values(D.m).map(o=>{ const q=cgdQ(o.q,k); if(!q) return null; const x=R&&R.por[o.c], saldo=x?Math.max(0,+x.base||0):null;
      const peK={}; Object.entries(o.pe).forEach(([em,a])=>{ const v=cgdQ(a,k); if(v) peK[em]=v; });
      return {o,c:o.c,d:o.d||(x&&x.d)||'',un:o.un,q,pe:peK,x,saldo,dep:saldo==null?null:saldo-cgdAte(o.q,k),cs:o.cargas.filter(z=>k==='ac'||z.k===k)}; }).filter(Boolean).sort((a,b)=>b.q-a.q);
  let S_=null; try{ S_=window.Painel&&window.Painel.agSomaItens?window.Painel.agSomaItens(xs.map(i=>({c:i.c,d:i.d,un:i.un,q:i.q}))):null; }catch(e){}
  xs.forEach(i=>{ const pal=S_&&S_.porCod?S_.porCod[i.c]:null; i.pp=pal>0?i.q/pal:null; i.z=cgdPal(i.q,i.pp); });
  const nCg=k==='ac'?new Set([...D.cargas[0],...D.cargas[1],...D.cargas[2]]).size:D.cargas[k].size;
  return {D,R,k,xs,S_,nCg}; }

function vCgd(){
  if(!window.__agend) return `<section class="card"><div class="empty">Esta aba usa os Agendamentos: peça acesso ao módulo Agendamentos para ver as cargas aqui.</div></section>`;
  if(!cgdOn()) return `<section class="card"><div class="empty">Carregando os agendamentos…</div></section>`;
  const L=cgdLista(), F=S.cgd, ds=L.D.ds, xs=L.xs, emps=[...new Set(xs.flatMap(i=>Object.keys(i.pe)))].sort((a,b)=>(a==='Sem empresa')-(b==='Sem empresa')||a.localeCompare(b));
  const multi=emps.length>1, sc=i=>String(i.un||'').toUpperCase()==='SC';
  let pf=0, sol=0, tsc=0; xs.forEach(i=>{ if(sc(i)) tsc+=i.q; if(i.z){ pf+=i.z.f; if(sc(i)) sol+=i.z.r; } else if(sc(i)) sol+=i.q; });
  const resE=em=>{ let f=0,r=0; xs.forEach(i=>{ const q=i.pe[em]||0; if(!q) return; const z=cgdPal(q,i.pp); if(z){ f+=z.f; if(sc(i)) r+=z.r; } else if(sc(i)) r+=q; });
    return `<span class="cgd-em"><i class="cgd-tg ${/fixcol/i.test(em)?'fx':/colafix/i.test(em)?'cf':''}">${esc(em)}</i><b class="num">${f}</b> palete${f===1?'':'s'} fechado${f===1?'':'s'}${r?` + <b class="num">${cgdN(r)}</b> sc soltos`:''}</span>`; };
  const falta=xs.filter(i=>i.dep!=null&&i.dep<0).sort((a,b)=>a.dep-b.dep), semBase=xs.filter(i=>i.saldo==null).length;
  const qn=agpNorm(F.q).split(/\s+/).filter(Boolean);
  const vis=xs.filter(i=>(!F.emp||i.pe[F.emp])&&(!F.so||(i.dep!=null&&i.dep<0)));
  const dB=k=>`<button type="button" class="cgd-dia ${F.d===k?'on':''}" data-act="cgd-d" data-v="${k}" aria-pressed="${F.d===k}">${esc(cgdNomeD(k,ds))}<small>${(k==='ac'?new Set([...L.D.cargas[0],...L.D.cargas[1],...L.D.cargas[2]]).size:L.D.cargas[k].size)} cargas</small></button>`;
  const chip=(v,t,cls)=>`<div class="cgd-k ${cls||''}"><b class="num">${v}</b><span>${t}</span></div>`;
  const head=`<section class="card cgd-top">
    <div class="cgd-tt"><div><h2>${ic('caminhao',20,2)}Cargas do dia</h2><p class="sub">O que ainda falta carregar nas cargas agendadas, com os paletes e o saldo de cada material. Toque no material para ver as cargas e as ordens.</p></div></div>
    <div class="cgd-dbar"><nav class="cgd-dias" aria-label="Dia">${[0,1,2].map(dB).join('')}${dB('ac')}</nav>${xs.length?`<button type="button" class="cgd-pdf" data-act="cgdpdf" title="PDF do que está na tela: o dia escolhido e os filtros de empresa, sem saldo e busca">${ic('baixar',16,2)} PDF ${F.emp||F.so||F.q?'deste filtro':'do dia'}</button>`:''}</div>
    ${xs.length?`<div class="cgd-ks">${chip(L.S_&&L.S_.pal>0?String(pf):'—','paletes fechados','pri')}${chip(cgdN(sol),'sacos soltos','lt')}${chip(cgdN(tsc),'sacos no total')}${L.S_&&L.S_.pal>0?chip(cgdN(L.S_.pal,2),'paletes (com os soltos)'):''}${L.S_&&L.S_.kg?chip(cgdN(L.S_.kg/1000,1)+' t','peso'):''}${chip(xs.length,xs.length===1?'material':'materiais')}${chip(L.nCg,L.nCg===1?'carga':'cargas')}</div>
    ${emps.length&&!(emps.length===1&&emps[0]==='Sem empresa')?`<div class="cgd-emps">${emps.map(resE).join('<i class="cgd-sep"></i>')}</div>`:''}
    ${falta.length?`<div class="cgd-fal"><b>${falta.length} sem saldo suficiente${F.d==='ac'?' até '+esc(dm(ds[2])):''}</b>${falta.slice(0,10).map(i=>`<button type="button" data-act="cgd-it" data-c="${esc(i.c)}" title="${esc(i.d)}">${esc(i.c)} <i>−${cgdN(-i.dep)}</i></button>`).join('')}${falta.length>10?`<button type="button" data-act="cgd-so" data-v="1">+${falta.length-10}</button>`:''}</div>`:`<p class="cgd-ok">✓ O saldo da base cobre todos os materiais${F.d==='ac'?' até '+esc(dm(ds[2])):''}.</p>`}`:''}
  </section>`;
  if(!xs.length) return head+`<section class="card"><div class="empty">Nenhuma carga agendada com itens para carregar em ${esc(cgdNomeD(F.d,ds).replace(/^Hoje · /,'hoje, '))}.</div></section>`;
  const fil=`<section class="card cgd-fil"><label class="agp-q">${ic('lupa',16,2)}<input type="search" id="cgd-q" placeholder="Procurar código, material ou cliente" value="${esc(F.q)}" autocomplete="off" aria-label="Procurar"></label>
    ${multi?`<div class="agp-grp"><span class="agp-gl">Empresa</span><button type="button" class="agp-ch ${!F.emp?'on':''}" data-act="cgd-emp" data-v="">Todas</button>${emps.map(em=>`<button type="button" class="agp-ch ${F.emp===em?'on':''}" data-act="cgd-emp" data-v="${esc(em)}">${esc(em)}</button>`).join('')}</div>`:''}
    <div class="agp-grp"><button type="button" class="agp-ch ${F.so?'on':''}" data-act="cgd-so" data-v="${F.so?'':'1'}" aria-pressed="${F.so}">Só sem saldo (${falta.length})</button></div><span class="agp-cnt" id="cgd-cnt"></span></section>`;
  const un=i=>esc(String(i.un||'').toLowerCase());
  const celE=(i,em)=>{ const q=i.pe[em]||0; if(!q) return '<td class="nr t-mut">—</td>'; const z=cgdPal(q,i.pp); return `<td class="nr num">${z?(z.f?`<b>${z.f}</b> <small class="in">pal.</small>${z.r?`<small>+ ${cgdN(z.r)} ${un(i)}</small>`:''}`:`${cgdN(z.r)} <small class="in">${un(i)}</small>`):`${cgdN(q)} <small class="in">${un(i)}</small>`}</td>`; };
  const tr=i=>{ const b=agpNorm([i.c,i.d,i.cs.map(z=>z.cli+' '+z.carga).join(' ')].join(' ')), neg=i.dep!=null&&i.dep<0;
    return `<tr class="cgd-r ${neg?'neg':''}" data-act="cgd-it" data-c="${esc(i.c)}" data-b="${esc(b)}" tabindex="0" title="Ver detalhes">
      <td class="cgd-cd"><b>${esc(i.c)}</b></td><td class="cgd-ds">${esc(i.d)}</td>
      <td class="nr num"><b>${cgdN(i.q,1)}</b> <small class="in">${un(i)}</small></td>
      <td class="nr num">${i.z?(i.z.f?`<b>${i.z.f}</b>`:'—'):'—'}</td><td class="nr num">${i.z?(i.z.r?cgdN(i.z.r,1)+' <small class="in">'+un(i)+'</small>':'—'):'<small>sem palete</small>'}</td>
      ${multi?emps.map(em=>celE(i,em)).join(''):''}
      <td class="nr num">${i.saldo==null?'<small>fora da base</small>':cgdN(i.saldo)}</td>
      <td class="nr num">${i.dep==null?'—':neg?`<span class="cgd-neg">−${cgdN(-i.dep)}</span>`:cgdN(i.dep)}</td>
      <td class="nr num" title="${esc(i.cs.map(z=>(z.carga?'carga '+z.carga+' · ':'')+z.cli).join('\n'))}">${new Set(i.cs.map(z=>z.carga||z.id)).size}</td><td class="agp-ch2" aria-hidden="true">›</td></tr>`; };
  const th=`<tr><th>Código</th><th>Material</th><th class="nr">Quantidade</th><th class="nr">Paletes fechados</th><th class="nr">Soltos</th>${multi?emps.map(em=>`<th class="nr">${esc(em)}</th>`).join(''):''}<th class="nr" title="Estoque da base da Análise">Saldo</th><th class="nr" title="Saldo menos tudo que sai de hoje até o dia escolhido">Saldo depois</th><th class="nr">Cargas</th><th aria-hidden="true"></th></tr>`;
  const corpo=vis.length?`<div class="agp-tw"><table class="agp-t cgd-t"><thead>${th}</thead><tbody>${vis.map(tr).join('')}</tbody></table></div>`:`<div class="empty">Nenhum material com esses filtros.</div>`;
  const pe=semBase?`<p class="agp-pe t-mut">${semBase} ${semBase===1?'material não está':'materiais não estão'} na base da Análise (sem saldo importado).</p>`:'';
  Promise.resolve().then(cgdFiltra);
  return head+fil+`<section class="card cgd-lst">${corpo}${pe}</section>`+cgdModal(L); }

/* detalhes do material */
function cgdModal(L){ const c=S.cgd.it; if(!c) return ''; const D=L.D, o=D.m[c]; if(!o){ S.cgd.it=null; return ''; } const ds=D.ds, k=S.cgd.d;
  const i=L.xs.find(z=>z.c===c)||{c,d:o.d,un:o.un,q:cgdQ(o.q,k),pe:{},x:L.R&&L.R.por[c],saldo:L.R&&L.R.por[c]?Math.max(0,+L.R.por[c].base||0):null,pp:null,z:null};
  if(!i.pp){ try{ const r=window.Painel.agSomaItens([{c,d:o.d,un:o.un,q:cgdQ(o.q,'ac')||1}]); const pal=r&&r.porCod?r.porCod[c]:null; if(pal>0) i.pp=(cgdQ(o.q,'ac')||1)/pal; }catch(e){} }
  const u=String(o.un||'').toLowerCase(), pal=q=>{ const z=cgdPal(q,i.pp); return z?(z.f?z.f+' pal.'+(z.r?' + '+cgdN(z.r,1)+' '+u:''):cgdN(z.r,1)+' '+u):''; };
  const ords=i.x?agpOrdens({x:i.x}):[], fc=agpFocco(c), lt=(window.Painel&&window.Painel.estLido&&window.Painel.estLido())||'';
  let cum=0; const dias=ds.map((d,j)=>{ cum+=o.q[j]; return {d,j,sai:o.q[j],fica:i.saldo==null?null:i.saldo-cum}; });
  const totAc=cgdQ(o.q,'ac'), cgs=o.cargas.slice().sort((p,q)=>p.k-q.k||q.q-p.q);
  const tile=(t,v,s,cls)=>`<div class="cgd-mt ${cls||''}"><small>${t}</small><b class="num">${v}</b>${s?`<span>${s}</span>`:''}</div>`;
  return `<div class="cgd-bg" data-act="cgd-x"></div><div class="cgd-md" role="dialog" aria-modal="true" aria-label="${esc(c)}">
    <div class="cgd-mh"><div><span class="cgd-mk">${esc(cgdNomeD(k,ds))}</span><h3><b>${esc(c)}</b> ${esc(o.d||i.d||'')}</h3></div><button type="button" class="cgd-mx" data-act="cgd-x" aria-label="Fechar">✕</button></div>
    <div class="cgd-mts">${tile('Sai no período',cgdN(i.q,1)+' '+esc(u),pal(i.q))}${tile('Saldo da base',i.saldo==null?'—':cgdN(i.saldo),i.saldo==null?'fora da base':'')}${tile('Saldo depois',i.dep==null?'—':(i.dep<0?'−'+cgdN(-i.dep):cgdN(i.dep)),i.dep!=null&&i.dep<0?'falta produzir':'',i.dep!=null&&i.dep<0?'neg':'')}${tile('Ordens abertas',ords.length?cgdN(ords.reduce((t,z)=>t+z.q,0)):'—',ords.length?ords.length+' ordem'+(ords.length>1?'s':''):'nenhuma')}${fc!=null?tile('Focco agora',cgdN(fc),'robô'+(lt?' '+esc(String(lt).slice(11,16)):'')+' · só informação'):''}</div>
    <div class="label cgd-ml">POR DIA</div>
    <div class="cgd-mds">${dias.map(z=>`<div class="cgd-md1 ${z.fica!=null&&z.fica<0?'neg':''} ${k===z.j||k==='ac'?'on':''}"><span>${esc(cgdNomeD(z.j,ds))}</span><div><small>Sai</small><b class="num">${z.sai?cgdN(z.sai,1):'—'}</b></div>${z.sai&&i.pp?`<div><small>Paletes</small><b class="num">${esc(pal(z.sai))}</b></div>`:''}<div><small>Saldo depois</small><b class="num">${z.fica==null?'—':z.fica<0?'−'+cgdN(-z.fica):cgdN(z.fica)}</b></div></div>`).join('')}</div>
    <p class="cgd-mn">Até ${esc(dm(ds[2]))} saem ${cgdN(totAc,1)} ${esc(u)}${i.pp?' ('+esc(pal(totAc))+')':''}. Saldo depois = saldo da base − o que sai até o dia, sem contar a produção.</p>
    <div class="two cgd-m2">
      <div><div class="label cgd-ml">CARGAS (${cgs.length})</div>${cgs.map(z=>`<div class="impl"><span><b>${esc(z.k===0?'Hoje':cgdNomeD(z.k,ds))}</b> · ${z.carga?'carga '+esc(z.carga)+' · ':''}${esc(z.cli)} <i class="cgd-tg ${/fixcol/i.test(z.emp)?'fx':/colafix/i.test(z.emp)?'cf':''}">${esc(z.emp)}</i>${z.atr?` <small class="t-crit">ficou de ${esc(dm(z.atr))}</small>`:''}</span><span class="num">${cgdN(z.q,1)} ${esc(u)}${i.pp?`<small> · ${esc(pal(z.q))}</small>`:''}</span></div>`).join('')}</div>
      <div><div class="label cgd-ml">ORDENS ABERTAS</div>${ords.length?ords.map(z=>`<div class="impl" style="cursor:pointer" data-act="anl-ordem" data-id="${esc(z.id)}"><span><b class="num">${esc(String(z.num))}</b> · ${z.prog?esc(z.linha)+' · '+esc(dm(z.d0))+(z.atr?' <small class="t-crit">atrasada</small>':''):'<span style="color:var(--warn-ink)">na fila, sem dia</span>'}</span><span class="num">${cgdN(z.q)}</span></div>`).join(''):'<div class="sub" style="margin:0;font-size:12.5px">Nenhuma ordem aberta.</div>'}</div>
    </div>
    ${i.x?`<div class="cgd-mf"><button type="button" class="fpbtn" data-act="cgd-anl" data-c="${esc(c)}">Abrir o item completo da Análise ›</button></div>`:''}</div>`; }

function cgdFiltra(){ const t=agpNorm(S.cgd.q).split(/\s+/).filter(Boolean); let n=0,k=0; document.querySelectorAll('.cgd-lst tr.cgd-r').forEach(r=>{ k++; const ok=t.every(w=>(r.dataset.b||'').includes(w)); if(r.hidden!==!ok) r.hidden=!ok; if(ok) n++; });
  const c=document.getElementById('cgd-cnt'); if(c){ const tx=k?(t.length?n+' de '+k+' materiais':k+(k===1?' material':' materiais')):''; if(c.textContent!==tx) c.textContent=tx; } }
document.addEventListener('input',e=>{ if(e.target&&e.target.id==='cgd-q'){ S.cgd.q=e.target.value; cgdFiltra(); } });
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act^="cgd-"]'); if(!b) return; const a=b.dataset.act, v=b.dataset.v;
  if(a==='cgd-d'){ S.cgd.d=v==='ac'?'ac':+v; render(); }
  else if(a==='cgd-emp'){ S.cgd.emp=v||''; render(); }
  else if(a==='cgd-so'){ S.cgd.so=!!v; render(); }
  else if(a==='cgd-it'){ S.cgd.it=b.dataset.c; render(); }
  else if(a==='cgd-x'){ S.cgd.it=null; render(); }
  else if(a==='cgd-anl'){ S.cgd.it=null; S.anl.item=b.dataset.c; S.anl.sug=null; render(); } });
document.addEventListener('keydown',ev=>{ const r=ev.target&&ev.target.closest&&ev.target.closest('tr.cgd-r'); if(r&&(ev.key==='Enter'||ev.key===' ')){ ev.preventDefault(); r.click(); return; }
  if(ev.key==='Escape'&&S.cgd.it&&S.view==='anlcgd'&&!document.querySelector('.omodal')){ S.cgd.it=null; render(); } });

/* ---------- ligação da aba (Análise › Produzir, depois de Agendado × pronto) ---------- */
VIEWS.anlcgd={nome:'Cargas do dia',ic:'caminhao',mob:'Cargas'}; CRUMB.anlcgd='Cargas do dia'; S.extViews=S.extViews||{};
S.extViews.anlcgd=()=>{ let h=''; try{ h=vCgd(); }catch(e){ console.warn('[cargas do dia]',e); h='<section class="card"><div class="empty">Não foi possível montar a tela.</div></section>'; } const R=S.anl.item?anlDados():null; return banner()+h+(R?anlModal(R):''); };
function cgdReg(){ const M=MODS.find(x=>x.id==='analise'); if(M&&!M.views.includes('anlcgd')){ const r=M.views.indexOf('anlagp')>=0?'anlagp':'anlest', i=M.views.indexOf(r); M.views.splice(i>=0?i+1:M.views.length,0,'anlcgd'); }
  try{ const g=(NAV_GRP.analise||[]).find(x=>x.k==='prod'); if(g&&!g.v.includes('anlcgd')){ const r=g.v.indexOf('anlagp')>=0?'anlagp':'anlest', i=g.v.indexOf(r); g.v.splice(i>=0?i+1:g.v.length,0,'anlcgd'); } }catch(e){} }
cgdReg(); setTimeout(cgdReg,0);

document.head.insertAdjacentHTML('beforeend',`<style id="cgd-css">
.cgd-top{display:flex;flex-direction:column;gap:14px;padding:20px 22px}
.cgd-tt h2{margin:0 0 4px;font-size:20px;font-weight:700;color:var(--teal-strong);display:flex;align-items:center;gap:10px}.cgd-tt .sub{margin:0;font-size:13.5px}
.cgd-dbar{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.cgd-pdf{margin-left:auto;font:inherit;font-size:14.5px;font-weight:700;border:0;border-radius:999px;padding:9px 18px;background:var(--teal-strong);color:#fff;cursor:pointer;display:flex;align-items:center;gap:8px}.cgd-pdf:hover{filter:brightness(1.1)}
.cgd-dias{display:flex;gap:8px;flex-wrap:wrap}
.cgd-dia{font:inherit;font-size:14.5px;font-weight:700;border:1.5px solid var(--line);background:var(--surface);border-radius:999px;padding:8px 16px;cursor:pointer;color:var(--ink);display:flex;align-items:baseline;gap:8px}
.cgd-dia small{font-size:12px;font-weight:600;color:var(--muted)}.cgd-dia.on{background:var(--teal-strong);border-color:var(--teal-strong);color:#fff}.cgd-dia.on small{color:#D6E6EC}
.cgd-ks{display:flex;gap:10px;flex-wrap:wrap}
.cgd-k{background:var(--surface-2);border-radius:12px;padding:12px 18px;display:flex;flex-direction:column;min-width:120px}
.cgd-k b{font-size:28px;line-height:1.1;color:var(--ink)}.cgd-k span{font-size:13.5px;color:var(--muted)}
.cgd-k.pri{background:var(--teal-strong)}.cgd-k.pri b,.cgd-k.pri span{color:#fff}.cgd-k.lt{background:#E6F0F8}.cgd-k.lt b{color:#1F5F99}
.cgd-emps{display:flex;gap:10px 16px;flex-wrap:wrap;align-items:center;font-size:14.5px}.cgd-em b{font-size:18px;margin:0 3px}
.cgd-sep{width:1px;height:22px;background:var(--line)}
.cgd-tg{font-style:normal;font-size:12px;font-weight:700;border-radius:6px;padding:2px 8px;background:var(--surface-2);color:var(--muted);margin-right:4px}
.cgd-tg.cf{background:#E6F0F8;color:#1F5F99}.cgd-tg.fx{background:#EEF0F2;color:#4A5560}
.cgd-fal{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.cgd-fal b{color:#8E332C;font-size:15px;margin-right:6px}
.cgd-fal button{font:inherit;font-size:13px;font-weight:600;border:0;border-radius:8px;padding:5px 10px;background:#FBE9E7;color:#5A2420;cursor:pointer}.cgd-fal button i{font-style:normal;color:#B3261E;font-weight:800}
.cgd-ok{margin:0;color:#2E6B4F;font-weight:600;font-size:14px}
.cgd-fil{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;padding:14px 18px}
.cgd-lst{padding:6px 8px 8px}.cgd-t td small.in{display:inline;margin:0}
.cgd-r{cursor:pointer}.cgd-r:hover td{background:var(--surface-2)}.cgd-r:focus-visible{outline:2px solid var(--teal-strong);outline-offset:-2px}
.cgd-cd b{color:var(--teal-strong);font-size:15px;white-space:nowrap}.cgd-ds{min-width:220px;font-size:13.5px}
.cgd-r.neg td:first-child{box-shadow:inset 4px 0 0 var(--crit)}.cgd-neg{color:#B3261E;font-weight:800;background:#FBE9E7;border-radius:6px;padding:2px 6px}
.cgd-bg{position:fixed;inset:0;background:rgba(15,30,40,.38);z-index:60}
.cgd-md{position:fixed;z-index:61;left:50%;top:50%;transform:translate(-50%,-50%);width:min(980px,calc(100vw - 32px));max-height:calc(100vh - 48px);overflow:auto;background:var(--surface);border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.25);padding:20px 22px;display:flex;flex-direction:column;gap:12px}
.cgd-mh{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}.cgd-mh h3{margin:2px 0 0;font-size:18px;font-weight:600}.cgd-mh h3 b{color:var(--teal-strong)}
.cgd-mk{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}
.cgd-mx{font:inherit;font-size:18px;border:1px solid var(--line);background:var(--surface);border-radius:10px;width:38px;height:38px;cursor:pointer}
.cgd-mts{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.cgd-mt{background:var(--surface-2);border-radius:12px;padding:10px 14px;display:flex;flex-direction:column;gap:2px}.cgd-mt small{font-size:12px;color:var(--muted)}.cgd-mt b{font-size:22px}.cgd-mt span{font-size:12px;color:var(--muted)}
.cgd-mt.neg{background:#FBE9E7}.cgd-mt.neg b,.cgd-mt.neg span{color:#8E332C}
.cgd-ml{margin:4px 0 2px}
.cgd-mds{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.cgd-md1{border:1px solid var(--line);border-radius:10px;padding:8px 12px;display:flex;flex-direction:column;gap:4px}.cgd-md1>span{font-weight:700;font-size:13px;color:var(--teal-strong)}
.cgd-md1>div{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.cgd-md1 small{color:var(--muted);font-size:12px}.cgd-md1 b{font-size:14.5px}
.cgd-md1.on{border-color:var(--teal-strong)}.cgd-md1.neg div:last-child b{color:#B3261E}
.cgd-mn{margin:0;font-size:12.5px;color:var(--muted)}.cgd-m2{gap:16px}.cgd-mf{display:flex;justify-content:flex-end}
@media (max-width:900px){ .cgd-mds{grid-template-columns:1fr} .cgd-k{min-width:0;flex:1 1 40%} .cgd-ds{min-width:150px} }
</style>`);
try{ if(window.Painel) window.Painel.cargasDia=()=>{ const L=cgdLista(); return {ds:L.D.ds,n:L.xs.length,cargas:L.nCg,itens:L.xs.map(i=>({c:i.c,q:i.q,saldo:i.saldo,dep:i.dep,pal:i.z,pe:i.pe}))}; }; }catch(e){}
/* 07/12/2026 ("tenho como tirar um PDF do dia ou do filtro, no padrão do PDF?"): botão "PDF" — o que está na tela (dia, empresa, só sem saldo, busca),
   no PADRÃO do painel (Painel.pdf, js/34: faixa azul com as logos, quadros, seções com a marca vermelha, tabelas zebradas, rodapé):
   Total · Por empresa · Sem saldo suficiente · Materiais · Cargas por material. (08/12: o 1º saiu com jsPDF solto e ela disse "não está no padrão".) */
async function cgdPdf(){ const PP=window.Painel&&window.Painel.pdf; if(!PP||!PP.novo) return toast('O gerador de PDF ainda não carregou. Tente de novo.');
  try{ if(!(window.jspdf&&window.jspdf.jsPDF)) await (PP.carregar?PP.carregar():carregarScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')); }catch(e){}
  if(!(window.jspdf&&window.jspdf.jsPDF)) return toast('O gerador de PDF não carregou. Confira a internet e tente de novo.');
  const L=cgdLista(), F=S.cgd, ds=L.D.ds, qn=agpNorm(F.q).split(/\s+/).filter(Boolean);
  const qOf=i=>F.emp?(i.pe[F.emp]||0):i.q, csOf=i=>F.emp?i.cs.filter(z=>z.emp===F.emp):i.cs;
  const xs=L.xs.filter(i=>(!F.emp||i.pe[F.emp])&&(!F.so||(i.dep!=null&&i.dep<0))&&qn.every(w=>agpNorm([i.c,i.d,i.cs.map(z=>z.cli+' '+z.carga).join(' ')].join(' ')).includes(w)));
  if(!xs.length) return toast('Nada para listar neste filtro.');
  const nf=(x,d)=>Number(x||0).toLocaleString('pt-BR',{maximumFractionDigits:d==null?1:d}), sc=i=>String(i.un||'').toUpperCase()==='SC', u=i=>String(i.un||'').toLowerCase();
  const palT=(i,q)=>{ const z=cgdPal(q,i.pp); return z?(z.f?z.f+' pal.'+(z.r?' + '+nf(z.r)+' '+u(i):''):nf(z.r)+' '+u(i)):'—'; };
  const sd=i=>i.dep==null?'—':(i.dep<0?'−'+nf(-i.dep,0):nf(i.dep,0)), curto=t=>String(t||'').replace(/^ARGAMASSA\s+/i,'');
  const emps=[...new Set(xs.flatMap(i=>Object.keys(i.pe)))].filter(e=>!F.emp||e===F.emp).sort((a,b)=>(a==='Sem empresa')-(b==='Sem empresa')||a.localeCompare(b)), multi=emps.length>1;
  const tot=fn=>{ let pf=0, sol=0, tsc=0, pal=0; const cg=new Set(); xs.forEach(i=>{ const q=fn(i); if(!q) return; const z=cgdPal(q,i.pp); if(sc(i)) tsc+=q; if(z){ pf+=z.f; if(sc(i)) sol+=z.r; pal+=q/i.pp; } else if(sc(i)) sol+=q; }); return {pf,sol,tsc,pal}; };
  const T=tot(qOf), cgSet=new Set(); xs.forEach(i=>csOf(i).forEach(c=>cgSet.add(c.carga||c.id)));
  let kg=0; try{ const r=window.Painel.agSomaItens(xs.map(i=>({c:i.c,d:i.d,un:i.un,q:qOf(i)}))); kg=r&&r.kg||0; }catch(e){}
  const per=F.d==='ac'?cgdNomeD('ac',ds):cgdNomeD(F.d,ds).replace(/^Hoje · /,'Hoje, ');
  const filt=[F.emp?'só '+F.emp:'',F.so?'só sem saldo':'',F.q?'busca "'+F.q+'"':''].filter(Boolean).join(' · ');
  const fal=xs.filter(i=>i.dep!=null&&i.dep<0).sort((a,b)=>a.dep-b.dep);
  try{ const img=await PP.imgs(), Q=PP.novo('Cargas do dia · '+per,'O que falta carregar · '+xs.length+' materia'+(xs.length===1?'l':'is')+' · '+cgSet.size+' carga'+(cgSet.size===1?'':'s')+(filt?' · '+filt:''),img); Q.capa();
    Q.secao('Total','saldo = estoque da base da Análise PCP');
    Q.kpis([{t:'Paletes fechados',v:String(T.pf),s:T.sol?'+ '+nf(T.sol,0)+' sc soltos':'sem sacos soltos',c:'pet'},{t:'Sacos no total',v:nf(T.tsc,0)},{t:'Paletes (com os soltos)',v:T.pal?nf(T.pal,2):'—'},{t:'Peso',v:kg?nf(kg/1000,1)+' t':'—'},
      {t:'Materiais',v:String(xs.length)},{t:'Cargas',v:String(cgSet.size)},{t:'Sem saldo suficiente',v:String(fal.length),s:fal.length?fal.slice(0,3).map(i=>i.c).join(', ')+(fal.length>3?'…':''):'o saldo cobre tudo',c:fal.length?'crit':'ok'},{t:'Dia',v:F.d==='ac'?'até '+dm(ds[2]):dm(ds[F.d]),s:F.d==='ac'?'hoje + 2 dias úteis':F.d===0?'hoje (com os que ficaram)':''}],4);
    if(emps.length&&!(emps.length===1&&emps[0]==='Sem empresa')){ Q.secao('Por empresa');
      Q.tabela([{t:'Empresa',w:34},{t:'Materiais',w:14,al:'r'},{t:'Cargas',w:12,al:'r'},{t:'Paletes fechados',w:22,al:'r'},{t:'Sacos soltos',w:20,al:'r'},{t:'Sacos no total',w:22,al:'r'}],
        emps.map(em=>{ const t=tot(i=>i.pe[em]||0), cg=new Set(); xs.forEach(i=>i.cs.filter(c=>c.emp===em).forEach(c=>cg.add(c.carga||c.id))); return [em,String(xs.filter(i=>i.pe[em]).length),String(cg.size),String(t.pf),nf(t.sol,0),nf(t.tsc,0)]; })); }
    Q.secao('Sem saldo suficiente','saldo depois = saldo − o que sai de hoje até o dia, sem contar a produção');
    if(fal.length){ const rs=fal.map(i=>{ const r=[i.c,curto(i.d),nf(qOf(i))+' '+u(i),palT(i,qOf(i)),i.saldo==null?'—':nf(i.saldo,0),sd(i)]; r._cor=[null,null,null,null,null,'crit']; return r; });
      Q.tabela([{t:'Código',w:16},{t:'Material',w:50},{t:'Sai',w:20,al:'r'},{t:'Paletes',w:24,al:'r'},{t:'Saldo',w:16,al:'r'},{t:'Saldo depois',w:20,al:'r'}],rs); }
    else Q.vazio('O saldo da base cobre todos os materiais deste filtro.');
    Q.secao('Materiais','quantidade que falta carregar · paletes fechados + soltos');
    const cols=[{t:'Código',w:14},{t:'Material',w:multi?32:54},{t:'Qtd.',w:17,al:'r'},{t:'Paletes',w:12,al:'r'},{t:'Soltos',w:12,al:'r'}].concat(multi?emps.map(em=>({t:String(em).split(/\s+/)[0],w:25,al:'r'})):[]).concat([{t:'Saldo',w:13,al:'r'},{t:'Saldo dep.',w:15,al:'r'},{t:'Cargas',w:11,al:'r'}]);
    const rows=xs.map(i=>{ const q=qOf(i), z=cgdPal(q,i.pp), r=[i.c,curto(i.d),nf(q)+' '+u(i),z?String(z.f||'—'):'—',z?(z.r?nf(z.r)+' '+u(i):'—'):'s/ palete'].concat(multi?emps.map(em=>(i.pe[em]||0)?palT(i,i.pe[em]):'—'):[]).concat([i.saldo==null?'fora da base':nf(i.saldo,0),sd(i),String(new Set(csOf(i).map(c=>c.carga||c.id)).size)]);
      if(i.dep!=null&&i.dep<0){ r._cor=r.map(()=>null); r._cor[r.length-2]='crit'; } return r; });
    const tr=['Total','',nf(T.tsc,0)+' sc',String(T.pf),nf(T.sol,0)+' sc'].concat(multi?emps.map(em=>{ const t=tot(i=>i.pe[em]||0); return t.pf+' pal.'+(t.sol?' + '+nf(t.sol,0)+' sc':''); }):[]).concat(['','',String(cgSet.size)]); tr._tot=1; rows.push(tr);
    Q.tabela(cols,rows);
    Q.secao('Cargas por material','dia, carga, cliente e empresa de cada um');
    const rc=[]; xs.forEach(i=>{ const q=qOf(i), g=[i.c,'',curto(i.d),i.dep!=null&&i.dep<0?'saldo depois '+sd(i):'',nf(q)+' '+u(i),palT(i,q)]; g._tot=1; if(i.dep!=null&&i.dep<0) g._cor=[null,null,null,'crit',null,null]; rc.push(g);
      csOf(i).slice().sort((a,b)=>(a.k-b.k)||b.q-a.q).forEach(c=>rc.push([(c.k===0?'Hoje ':'')+dm(ds[c.k])+(c.atr?' (de '+dm(c.atr)+')':''),c.carga||'—',c.cli||'—',c.emp==='Sem empresa'?'—':c.emp,nf(c.q)+' '+u(i),palT(i,c.q)])); });
    Q.tabela([{t:'Dia',w:20},{t:'Carga',w:20},{t:'Cliente',w:56},{t:'Empresa',w:28},{t:'Quantidade',w:20,al:'r'},{t:'Paletes',w:24,al:'r'}],rc);
    const nome='cargas-do-dia-'+(F.d==='ac'?'ate-'+ds[2]:ds[F.d])+(F.emp?'-'+agpNorm(F.emp).replace(/[^a-z0-9]+/g,'-'):'')+(F.so?'-sem-saldo':'')+'.pdf';
    if(window.__cgdPdfTeste) window.__cgdPdfTeste({nome,paginas:Q.doc.getNumberOfPages()});
    Q.fim(nome); toast('PDF baixado.'); }
  catch(e){ console.warn('[cargas do dia] pdf',e); toast('Não foi possível gerar o PDF ('+((e&&e.message)||'erro')+').'); } }
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act="cgdpdf"]'); if(!b) return; ev.preventDefault(); cgdPdf(); });
