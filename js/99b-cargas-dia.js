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
S.cgd=Object.assign({d:0,q:'',emp:'',lin:'',so:false,it:null},S.cgd||{});
/* 14/12/2026 (pedido: "tirar o vermelho dos itens em falta e incluir filtro por linha"): a linha de cada material vem do cadastro de Itens
   (Linhas); sem linha no cadastro, das ordens desse código; sem nenhuma, "Sem linha". O "sem saldo" continua (filtro e quadro), sem o vermelho. */
function cgdLinhas(c){ const it=itemDe(c); let ls=((it&&it.linhas)||[]).filter(Boolean); if(!ls.length) ls=[...new Set((S.ordens||[]).filter(o=>o.linha&&codigoDe(o)===c).map(o=>o.linha))]; return ls; }
const cgdLinOk=(i,F)=>!F.lin||(F.lin==='_sem'?!cgdLinhas(i.c).length:cgdLinhas(i.c).includes(F.lin));
function cgdOn(){ const A=window.__agend; return !!(A&&A.lido&&A.lido.a); }
const cgdNomeD=(k,ds)=>k==='ac'?'Hoje até '+AGP_DS[new Date(ds[ds.length-1]+'T12:00:00').getDay()]+' '+dm(ds[ds.length-1]):(k===0?'Hoje · ':'')+AGP_DS[new Date(ds[k]+'T12:00:00').getDay()]+' '+dm(ds[k]);
const cgdN=(x,d)=>Number(x||0).toLocaleString('pt-BR',{maximumFractionDigits:d==null?0:d});
/* paletes: pp = unidades por palete; f fechados + r soltos */
const cgdPal=(q,pp)=>{ if(!(pp>0)) return null; const f=Math.floor(q/pp+1e-9); return {f,r:Math.round((q-f*pp)*100)/100}; };
/* tudo que falta carregar de hoje até o 3º dia útil, por item: {COD:{c,d,un,q:[por dia],pe:{emp:q por dia[]},cargas:[]}} */
function cgdDados(){ if(S.cgd._c) return S.cgd._c; const A=window.__agend, ds=agpDias(2), fim=ds[ds.length-1], m={}; const usado={}; /* 18/12: quanto de cada item da carga do Focco já foi contado (vários pedidos/agendamentos na mesma carga) */ const cargas=[new Set(),new Set(),new Set()];
  (A&&A.abertos||[]).forEach(x=>{ if(x.status!=='agendado'||x.aberto===false||!x.data||x.data>fim) return; const k=x.data<=ds[0]?0:ds.findIndex(d=>d>=x.data); if(k<0) return;
    const em=(x.empresa&&x.empresa.nome)||'Sem empresa', cg=x.carga?String(x.carga).replace(/^0+(?=\d)/,''):''; let tem=false;
    /* 15/12: com a carga lida do Focco, item zerado (ou já atendido) na carga não conta, mesmo que o pedido ainda tenha saldo pendente */
    const fr=x.carga&&window.Painel&&window.Painel.agFocResto?window.Painel.agFocResto(x.carga,x):null; const ff=x.carga&&window.Painel&&window.Painel.agFocFat?window.Painel.agFocFat(x.carga,x):null;
    /* 18/12: faturado antecipado NÃO sai da conta (o material ainda vai na carga: 192 sc = 2 paletes, não 96); só mostra "já faturado" */
    (x.itens||[]).forEach(i=>{ const c=String(i.cod||'').toUpperCase().trim(); let q=Math.max(0,+i.pend||0);
      /* 18/12 17h24 ("é 2 paletes e está marcando 1"): com a carga lida do Focco, vale a quantidade DA CARGA (192), não o pendente do pedido —
         faturar antes baixa o pendente do pedido (96) mas o material continua na carga. Conta uma vez por carga+item, mesmo com vários pedidos. */
      if(fr&&c){ const uk=(cg||x._id)+'|'+c; q=Math.max(0,(fr[c]||0)-(usado[uk]||0)); usado[uk]=(usado[uk]||0)+q; } if(!q||!c) return; tem=true;
      const o=m[c]||(m[c]={c,d:i.desc||'',un:i.un||'',q:[0,0,0],pe:{},cargas:[]}); o.q[k]+=q; (o.pe[em]||(o.pe[em]=[0,0,0]))[k]+=q; if(!o.d&&i.desc) o.d=i.desc;
      const ja=o.cargas.find(z=>z.k===k&&z.carga===cg&&z.id===x._id); const fa=ff&&ff[c]?Math.min(q,ff[c]):0; if(ja){ ja.q+=q; } else o.cargas.push({k,carga:cg,cli:x.cliente||'',emp:em,q,fat:fa,atr:x.data<ds[0]?x.data:'',id:x._id}); });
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
  const vis=xs.filter(i=>(!F.emp||i.pe[F.emp])&&(!F.so||(i.dep!=null&&i.dep<0))&&cgdLinOk(i,F));
  const linsTem=new Set(xs.flatMap(i=>cgdLinhas(i.c))), lins=linhasOrd().filter(l=>linsTem.has(l)).concat([...linsTem].filter(l=>!linhasOrd().includes(l)).sort()), semLin=xs.some(i=>!cgdLinhas(i.c).length);
  if(F.lin&&F.lin!=='_sem'&&!lins.includes(F.lin)) F.lin='';
  const dB=k=>`<button type="button" class="cgd-dia ${F.d===k?'on':''}" data-act="cgd-d" data-v="${k}" aria-pressed="${F.d===k}">${esc(cgdNomeD(k,ds))}<small>${(k==='ac'?new Set([...L.D.cargas[0],...L.D.cargas[1],...L.D.cargas[2]]).size:L.D.cargas[k].size)} cargas</small></button>`;
  const chip=(v,t,cls)=>`<div class="cgd-k ${cls||''}"><b class="num">${v}</b><span>${t}</span></div>`;
  const head=`<section class="card cgd-top">
    <div class="cgd-tt"><div><h2>${ic('caminhao',20,2)}Cargas do dia</h2><p class="sub">O que ainda falta carregar nas cargas agendadas, com os paletes e o saldo de cada material. Toque no material para ver as cargas e as ordens.</p></div></div>
    <div class="cgd-dbar"><nav class="cgd-dias" aria-label="Dia">${[0,1,2].map(dB).join('')}${dB('ac')}</nav>${xs.length?`<button type="button" class="cgd-pdf" data-act="cgdpdf" title="PDF do que está na tela: o dia escolhido e os filtros de linha, empresa, sem saldo e busca">${ic('baixar',16,2)} PDF ${F.emp||F.so||F.q||F.lin?'deste filtro':'do dia'}</button>`:''}</div>
    ${xs.length?`<div class="cgd-ks">${chip(L.S_&&L.S_.pal>0?String(pf):'—','paletes fechados','pri')}${chip(cgdN(sol),'sacos soltos','lt')}${chip(cgdN(tsc),'sacos no total')}${L.S_&&L.S_.pal>0?chip(cgdN(L.S_.pal,2),'paletes (com os soltos)'):''}${L.S_&&L.S_.kg?chip(cgdN(L.S_.kg/1000,1)+' t','peso'):''}${chip(xs.length,xs.length===1?'material':'materiais')}${chip(L.nCg,L.nCg===1?'carga':'cargas')}</div>
    ${emps.length&&!(emps.length===1&&emps[0]==='Sem empresa')?`<div class="cgd-emps">${emps.map(resE).join('<i class="cgd-sep"></i>')}</div>`:''}
    ${falta.length?`<div class="cgd-fal"><b>${falta.length} sem saldo suficiente${F.d==='ac'?' até '+esc(dm(ds[2])):''}</b>${falta.slice(0,10).map(i=>`<button type="button" data-act="cgd-it" data-c="${esc(i.c)}" title="${esc(i.d)}">${esc(i.c)} <i>−${cgdN(-i.dep)}</i></button>`).join('')}${falta.length>10?`<button type="button" data-act="cgd-so" data-v="1">+${falta.length-10}</button>`:''}</div>`:`<p class="cgd-ok">✓ O saldo da base cobre todos os materiais${F.d==='ac'?' até '+esc(dm(ds[2])):''}.</p>`}`:''}
  </section>`;
  if(!xs.length) return head+`<section class="card"><div class="empty">Nenhuma carga agendada com itens para carregar em ${esc(cgdNomeD(F.d,ds).replace(/^Hoje · /,'hoje, '))}.</div></section>`;
  const fil=`<section class="card cgd-fil"><label class="agp-q">${ic('lupa',16,2)}<input type="search" id="cgd-q" placeholder="Procurar código, material ou cliente" value="${esc(F.q)}" autocomplete="off" aria-label="Procurar"></label>
    ${multi?`<div class="agp-grp"><span class="agp-gl">Empresa</span><button type="button" class="agp-ch ${!F.emp?'on':''}" data-act="cgd-emp" data-v="">Todas</button>${emps.map(em=>`<button type="button" class="agp-ch ${F.emp===em?'on':''}" data-act="cgd-emp" data-v="${esc(em)}">${esc(em)}</button>`).join('')}</div>`:''}
    ${lins.length+(semLin?1:0)>1||F.lin?`<div class="agp-grp"><span class="agp-gl">Linha</span><button type="button" class="agp-ch ${!F.lin?'on':''}" data-act="cgd-lin" data-v="">Todas</button>${lins.map(l=>`<button type="button" class="agp-ch ${F.lin===l?'on':''}" data-act="cgd-lin" data-v="${esc(l)}">${esc(l)} <small>${xs.filter(i=>cgdLinhas(i.c).includes(l)).length}</small></button>`).join('')}${semLin?`<button type="button" class="agp-ch ${F.lin==='_sem'?'on':''}" data-act="cgd-lin" data-v="_sem">Sem linha <small>${xs.filter(i=>!cgdLinhas(i.c).length).length}</small></button>`:''}</div>`:''}
    <div class="agp-grp"><button type="button" class="agp-ch ${F.so?'on':''}" data-act="cgd-so" data-v="${F.so?'':'1'}" aria-pressed="${F.so}">Só sem saldo (${falta.length})</button></div><span class="agp-cnt" id="cgd-cnt"></span></section>`;
  const un=i=>esc(String(i.un||'').toLowerCase());
  const celE=(i,em)=>{ const q=i.pe[em]||0; if(!q) return '<td class="nr t-mut">—</td>'; const z=cgdPal(q,i.pp); return `<td class="nr num">${z?(z.f?`<b>${z.f}</b> <small class="in">pal.</small>${z.r?`<small>+ ${cgdN(z.r)} ${un(i)}</small>`:''}`:`${cgdN(z.r)} <small class="in">${un(i)}</small>`):`${cgdN(q)} <small class="in">${un(i)}</small>`}</td>`; };
  const tr=i=>{ const b=agpNorm([i.c,i.d,i.cs.map(z=>z.cli+' '+z.carga).join(' ')].join(' ')), neg=i.dep!=null&&i.dep<0;
    return `<tr class="cgd-r ${neg?'neg':''}" data-act="cgd-it" data-c="${esc(i.c)}" data-b="${esc(b)}" tabindex="0" title="Ver detalhes">
      <td class="cgd-cd"><b>${esc(i.c)}</b>${cgdLinhas(i.c).length?`<small class="cgd-lt">${esc(cgdLinhas(i.c).join(' · '))}</small>`:''}</td><td class="cgd-ds">${esc(i.d)}</td>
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
  return head+fil+`<section class="card cgd-lst">${corpo}${pe}</section>`; }

/* detalhes do material · 10/12/2026: janela própria (Painel.ui.janela, por cima de tudo, inclusive da janela do agendamento) e visual novo
   ("deixe essa aba mais bonita mas com a mesma funcionalidade"); abre pelo código no Cargas do dia E no agendamento (Itens do pedido),
   para ver o item antes de agendar. ext = o pedido de onde veio {id,q,un,dt,st,cg}: mostra "Este pedido" e, se ainda não está agendado,
   como fica o saldo se agendar para o dia dele. */
function cgdCorpo(c,ext){ const L=cgdLista(), D=L.D, ds=D.ds, k=S.cgd.d, R=L.R, x=R&&R.por[c];
  const o=D.m[c]||{c,d:(ext&&ext.d)||(x&&x.d)||'',un:(ext&&ext.un)||'',q:[0,0,0],pe:{},cargas:[]};
  const kk=ext?'ac':k, qP=cgdQ(o.q,kk), saldo=x?Math.max(0,+x.base||0):null, dep=saldo==null?null:saldo-cgdAte(o.q,kk);
  let pp=null; try{ const r=window.Painel.agSomaItens([{c,d:o.d,un:o.un,q:cgdQ(o.q,'ac')||(ext&&ext.q)||1}]); const pal=r&&r.porCod?r.porCod[c]:null; if(pal>0) pp=(cgdQ(o.q,'ac')||(ext&&ext.q)||1)/pal; }catch(e){}
  const u=String(o.un||'').toLowerCase(), pal=q=>{ const z=cgdPal(q,pp); return z?(z.f?z.f+' pal.'+(z.r?' + '+cgdN(z.r,1)+' '+u:''):cgdN(z.r,1)+' '+u):''; };
  const ords=x?agpOrdens({x}):[], tOrd=ords.reduce((t,z)=>t+z.q,0), fc=agpFocco(c), lt=(window.Painel&&window.Painel.estLido&&window.Painel.estLido())||'';
  let cum=0; const dias=ds.map((d,j)=>{ cum+=o.q[j]; return {d,j,sai:o.q[j],fica:saldo==null?null:saldo-cum}; });
  const sg=v=>v==null?'—':v<0?'−'+cgdN(-v):cgdN(v), perTxt=ext?'até '+dm(ds[2]):cgdNomeD(k,ds).replace(/^Hoje · /,'hoje, ').replace(/^Hoje até /,'até ');
  /* faixa de cima: a conclusão */
  let fx=''; if(dep==null) fx=`<div class="cgw-fx neu"><b>Fora da base da Análise</b><span>Sem saldo importado para este código; ${fc!=null?'o Focco mostra '+cgdN(fc)+' agora.':'confira o estoque no Focco.'}</span></div>`;
  else if(dep<0){ /* 22/12: só conta a ordem que fica pronta a tempo (programada até o último dia do período); a de depois não "cobre" */
    const lim=kk==='ac'?ds[2]:ds[Math.max(0,+kk||0)], aTempo=ords.filter(z=>z.prog&&z.d0&&z.d0<=lim), tT=aTempo.reduce((t,z)=>t+z.q,0), tarde=ords.filter(z=>!aTempo.includes(z));
    const txt=aTempo.length?`${aTempo.length>1?'As ordens a tempo somam':'A ordem a tempo (OP '+esc(String(aTempo[0].num))+') tem'} ${cgdN(tT)} ${esc(u)}${tT>=-dep?' e cobre'+(aTempo.length>1?'m':'')+' a falta.':' e não cobre a falta.'}`:'Nenhuma ordem fica pronta a tempo.';
    const tx2=tarde.length?` ${tarde.length>1?'Outras '+tarde.length+' ordens':'A OP '+esc(String(tarde[0].num))} ${tarde[0].prog?'(para '+esc(dm(tarde[0].d0))+')':'(sem dia)'} só depois.`:'';
    fx=`<div class="cgw-fx neg"><b>Falta produzir ${cgdN(-dep)} ${esc(u)} ${esc(perTxt)}</b><span>${ords.length?txt+tx2:'Não há ordem aberta para este código.'}</span></div>`; }
  /* 22/12 15h58 ("não está fazendo muito sentido como ele chega nesses números"): sem carga agendada no período, não diz "cobre" (0 cobre 0);
     diz que não tem carga e que pedido em carteira sem carga não entra aqui */
  else if(!(cgdAte(o.q,kk)>0)) fx=`<div class="cgw-fx neu"><b>Nenhuma carga agendada com este item ${esc(perTxt)}</b><span>${saldo!=null?'Saldo da base: '+cgdN(saldo)+' '+esc(u)+'. ':''}Esta parte conta só as cargas agendadas${typeof anlCfg==='function'&&anlCfg().dem==='cart'?'; pedido em carteira que ainda não virou carga não entra aqui (ele entra na conta da Análise, acima)':''}.</span></div>`;
  else fx=`<div class="cgw-fx ok"><b>O saldo cobre as cargas agendadas ${esc(perTxt)}</b><span>Sobram ${cgdN(dep)} ${esc(u)} sem contar a produção.</span></div>`;
  /* este pedido (vindo do agendamento) */
  let ep=''; if(ext&&ext.q>0){ const dt=ext.dt||'', jd=dt?(dt<=ds[0]?0:ds.findIndex(d=>d>=dt)):-1, ag=ext.st==='agendado';
    const fica=saldo==null||jd<0?null:saldo-cgdAte(o.q,jd)-(ag?0:ext.q);
    ep=`<div class="cgw-ep"><div><small>Este pedido${ext.cg?' · carga '+esc(String(ext.cg).replace(/^0+(?=\d)/,'')):''}</small><b>${cgdN(ext.q,1)} ${esc(u)}</b>${pp?`<span>${esc(pal(ext.q))}</span>`:''}</div>
      <p>${!dt?'Ainda sem dia. Escolha o dia no agendamento para ver como fica o saldo.':jd<0?`Para ${esc(dm(dt))}, depois dos próximos 3 dias úteis.`:ag?`Já está contado nas cargas de ${esc(cgdNomeD(jd,ds).replace(/^Hoje · /,'hoje, '))}.`:`Se agendar para ${esc(cgdNomeD(jd,ds).replace(/^Hoje · /,'hoje, '))}, o saldo depois fica em <b class="${fica!=null&&fica<0?'cgw-n':'cgw-p'}">${sg(fica)}</b>.`}</p></div>`; }
  const tile=(t,v,s,cls)=>`<div class="cgw-t ${cls||''}"><small>${t}</small><b class="num">${v}</b><span>${s||'&nbsp;'}</span></div>`;
  const tiles=tile(ext?'Sai até '+dm(ds[2]):'Sai no período',cgdN(qP,1)+' <i>'+esc(u)+'</i>',pal(qP))+tile('Saldo da base',saldo==null?'—':cgdN(saldo),saldo==null?'fora da base':'estoque da Análise')+tile('Saldo depois',sg(dep),dep!=null&&dep<0?'falta produzir':'sem a produção',dep!=null&&dep<0?'neg':dep!=null?'ok':'')+tile('Ordens abertas',ords.length?cgdN(tOrd):'—',ords.length?ords.length+' ordem'+(ords.length>1?'s':''):'nenhuma')+(fc!=null?tile('Focco agora',cgdN(fc),'robô'+(lt?' '+esc(String(lt).slice(11,16)):'')+' · só informação','fc'):'');
  /* dia a dia: sai e saldo depois, com uma barra do saldo */
  const mx=Math.max(saldo||0,...dias.map(z=>Math.abs(z.fica||0)),1);
  const dd=dias.map(z=>{ const neg=z.fica!=null&&z.fica<0, w=z.fica==null?0:Math.min(100,Math.abs(z.fica)/mx*100);
    return `<div class="cgw-d ${neg?'neg':''} ${!ext&&(k===z.j||k==='ac')?'on':''}"><div class="cgw-dh">${esc(cgdNomeD(z.j,ds))}</div>
      <div class="cgw-dr"><small>Sai</small><b class="num">${z.sai?cgdN(z.sai,1):'—'}</b></div>${z.sai&&pp?`<div class="cgw-dr"><small>Paletes</small><span class="num">${esc(pal(z.sai))}</span></div>`:''}
      <div class="cgw-dr"><small>Saldo depois</small><b class="num ${neg?'cgw-n':''}">${sg(z.fica)}</b></div><div class="cgw-bar"><i class="${neg?'n':'p'}" style="width:${w.toFixed(1)}%"></i></div></div>`; }).join('');
  /* cargas por dia */
  const tg=em=>`<i class="cgd-tg ${/fixcol/i.test(em)?'fx':/colafix/i.test(em)?'cf':''}">${esc(String(em).replace(/\s+ARGAMASSAS$/i,''))}</i>`;
  const porDia=[0,1,2].map(j=>({j,cs:o.cargas.filter(z=>z.k===j&&(ext||k==='ac'||k===j||true)).sort((a,b)=>b.q-a.q)})).filter(g=>g.cs.length);
  const cg=porDia.length?porDia.map(g=>{ const t=g.cs.reduce((a,z)=>a+z.q,0);
      return `<div class="cgw-gh"><b>${esc(cgdNomeD(g.j,ds))}</b><span>${g.cs.length} carga${g.cs.length>1?'s':''} · ${cgdN(t,1)} ${esc(u)}${pp?' · '+esc(pal(t)):''}</span></div>
      ${g.cs.map(z=>`<div class="cgw-c${ext&&z.id===ext.id?' este':''}"><div class="cgw-cn"><b class="num">${z.carga?esc(z.carga):'sem nº'}</b>${ext&&z.id===ext.id?'<em>este pedido</em>':''}${z.atr?`<em class="atr">ficou de ${esc(dm(z.atr))}</em>`:''}</div><div class="cgw-cc"><span>${esc(z.cli||'—')}</span>${tg(z.emp)}</div><div class="cgw-cq"><b class="num">${cgdN(z.q,1)} ${esc(u)}</b>${pp?`<small>${esc(pal(z.q))}</small>`:''}${z.fat?`<small class="cgw-fat">já faturado ${cgdN(z.fat,1)}</small>`:''}</div></div>`).join('')}`; }).join('')
    :'<p class="cgw-vz">Nenhuma carga agendada com este item nos próximos 3 dias úteis.</p>';
  const od=ords.length?ords.map(z=>`<button type="button" class="cgw-o" data-act="anl-ordem" data-id="${esc(z.id)}"><b class="num">${esc(String(z.num))}</b><span>${z.prog?`<i class="cgw-l">${esc(z.linha)}</i> ${esc(dm(z.d0))}${z.atr?' <em class="atr">atrasada</em>':''}`:'<em class="fila">na fila, sem dia</em>'}</span><b class="num">${cgdN(z.q)}</b></button>`).join('')
    :'<p class="cgw-vz">Nenhuma ordem aberta.</p>';
  const anl=x&&viewOk('anlest')?`<div class="cgw-ft"><button type="button" class="fpbtn" data-act="cgd-anl" data-c="${esc(c)}">Abrir o item completo da Análise ›</button></div>`:'';
  return `<div class="cgw">${fx}${ep}<div class="cgw-ts">${tiles}</div>
    <h4 class="cgw-h">Dia a dia <small>saldo depois = saldo da base − o que sai até o dia, sem contar a produção</small></h4><div class="cgw-ds">${dd}</div>
    <div class="cgw-2"><section><h4 class="cgw-h">Cargas <small>${o.cargas.length}</small></h4><div class="cgw-cl">${cg}</div></section>
      <section><h4 class="cgw-h">Ordens abertas <small>${ords.length||''}</small></h4><div class="cgw-ol">${od}</div></section></div>${anl}</div>`; }
let cgdJan=null;
function cgdAbre(c,ext){ c=String(c||'').toUpperCase().trim(); if(!c) return; const P=window.Painel; if(!P||!P.ui||!P.ui.janela) return;
  try{ if(cgdJan) cgdJan.fechar(); }catch(e){} S.cgd.it=c;
  let corpo=''; try{ corpo=cgdCorpo(c,ext); }catch(e){ console.warn('[cargas do dia] item',e); corpo='<div class="empty">Não foi possível montar os detalhes.</div>'; }
  const L=cgdLista(), o=L.D.m[c], x=L.R&&L.R.por[c], d=(o&&o.d)||(ext&&ext.d)||(x&&x.d)||'';
  cgdJan=P.ui.janela({id:'cgd-jan',tit:c+(d?' · '+d:''),sub:ext?'Cargas de hoje até '+dm(L.D.ds[2])+' · saldo e ordens':cgdNomeD(S.cgd.d,L.D.ds)+' · cargas, saldo e ordens',corpo,larga:true,foco:false,aoFechar:()=>{ S.cgd.it=null; cgdJan=null; }}); }
function cgdFiltra(){ const t=agpNorm(S.cgd.q).split(/\s+/).filter(Boolean); let n=0,k=0; document.querySelectorAll('.cgd-lst tr.cgd-r').forEach(r=>{ k++; const ok=t.every(w=>(r.dataset.b||'').includes(w)); if(r.hidden!==!ok) r.hidden=!ok; if(ok) n++; });
  const c=document.getElementById('cgd-cnt'); if(c){ const tx=k?(t.length?n+' de '+k+' materiais':k+(k===1?' material':' materiais')):''; if(c.textContent!==tx) c.textContent=tx; } }
document.addEventListener('input',e=>{ if(e.target&&e.target.id==='cgd-q'){ S.cgd.q=e.target.value; cgdFiltra(); } });
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act^="cgd-"]'); if(!b) return; const a=b.dataset.act, v=b.dataset.v;
  if(a==='cgd-d'){ S.cgd.d=v==='ac'?'ac':+v; render(); }
  else if(a==='cgd-emp'){ S.cgd.emp=v||''; render(); }
  else if(a==='cgd-lin'){ S.cgd.lin=v||''; render(); }
  else if(a==='cgd-so'){ S.cgd.so=!!v; render(); }
  else if(a==='cgd-it'){ cgdAbre(b.dataset.c); }
  else if(a==='cgd-abre'){ ev.preventDefault(); ev.stopPropagation(); cgdAbre(b.dataset.c,{id:b.dataset.ag||'',q:+b.dataset.q||0,un:b.dataset.un||'',dt:b.dataset.dt||'',st:b.dataset.st||'',cg:b.dataset.cg||'',d:b.dataset.d||''}); }
  else if(a==='cgd-anl'){ const c=b.dataset.c; try{ if(cgdJan) cgdJan.fechar(); }catch(e){} document.querySelectorAll('dialog.pc-jan[open]').forEach(dl=>{ try{ dl.close(); }catch(e){} }); S.anl.item=c; S.anl.sug=null; if(['anlcgd','anlest','anlagp'].includes(S.view)) render(); else go('anlest'); } });
document.addEventListener('keydown',ev=>{ const r=ev.target&&ev.target.closest&&ev.target.closest('tr.cgd-r'); if(r&&(ev.key==='Enter'||ev.key===' ')){ ev.preventDefault(); r.click(); return; } });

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
.cgd-fal{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.cgd-fal b{color:var(--text,#1d2b33);font-size:15px;margin-right:6px}
.cgd-fal button{font:inherit;font-size:13px;font-weight:600;border:1px solid var(--line);border-radius:8px;padding:5px 10px;background:var(--surface-2,#f2f4f6);color:inherit;cursor:pointer}.cgd-fal button i{font-style:normal;font-weight:800}
.cgd-ok{margin:0;color:#2E6B4F;font-weight:600;font-size:14px}
.cgd-fil{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;padding:14px 18px}
.cgd-lst{padding:6px 8px 8px}.cgd-t td small.in{display:inline;margin:0}
.cgd-r{cursor:pointer}.cgd-r:hover td{background:var(--surface-2)}.cgd-r:focus-visible{outline:2px solid var(--teal-strong);outline-offset:-2px}
.cgd-cd b{color:var(--teal-strong);font-size:15px;white-space:nowrap}.cgd-ds{min-width:220px;font-size:13.5px}
.cgd-neg{font-weight:800}.cgd-lt{display:block;font-size:11.5px;font-weight:600;color:var(--muted);white-space:nowrap}
dialog#cgd-jan{max-width:1060px}.cgw{display:flex;flex-direction:column;gap:14px}
.cgw-fx{border-radius:12px;padding:12px 16px;display:flex;flex-direction:column;gap:2px;border:1px solid}.cgw-fx b{font-size:16px}.cgw-fx span{font-size:13.5px}
.cgw-fx.neg{background:var(--surface-2);border-color:var(--line);color:var(--ink)}.cgw-fx.ok{background:#EEF7F1;border-color:#BFE0CB;color:#1F5C40}.cgw-fx.neu{background:var(--surface-2);border-color:var(--line);color:var(--ink)}
.cgw-ep{display:flex;gap:16px;align-items:center;flex-wrap:wrap;border:1.5px solid var(--teal-strong);border-radius:12px;padding:10px 16px;background:color-mix(in srgb,var(--teal-strong) 5%,var(--surface))}
.cgw-ep>div{display:flex;flex-direction:column;min-width:150px}.cgw-ep small{font-size:11.5px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:var(--teal-strong)}.cgw-ep>div b{font-size:22px}.cgw-ep>div span{font-size:12.5px;color:var(--muted)}.cgw-ep p{margin:0;flex:1;min-width:240px;font-size:14px}
.cgw-ts{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.cgw-t{border:1px solid var(--line);border-top:3px solid var(--teal-strong);border-radius:12px;padding:10px 14px;display:flex;flex-direction:column;gap:2px;background:var(--surface)}
.cgw-t small{font-size:12px;color:var(--muted);font-weight:700}.cgw-t b{font-size:24px;line-height:1.15}.cgw-t b i{font-style:normal;font-size:.6em;color:var(--muted);font-weight:600}.cgw-t span{font-size:12px;color:var(--muted)}
.cgw-t.neg{border-top-color:#5b6b73}.cgw-t.neg b{color:inherit}.cgw-t.ok{border-top-color:#2E7D5B}.cgw-t.fc{border-top-color:#8A9AA3}
.cgw-h{margin:2px 0 0;font-size:13px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:var(--teal-strong);display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}.cgw-h small{font-weight:500;text-transform:none;letter-spacing:0;color:var(--muted);font-size:12.5px}
.cgw-ds{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.cgw-d{border:1px solid var(--line);border-radius:12px;padding:10px 14px;display:flex;flex-direction:column;gap:5px}.cgw-d.on{border-color:var(--teal-strong);box-shadow:0 0 0 1px var(--teal-strong)}
.cgw-dh{font-weight:800;font-size:13.5px;color:var(--teal-strong)}.cgw-dr{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.cgw-dr small{color:var(--muted);font-size:12.5px}.cgw-dr b{font-size:15px}.cgw-dr span{font-size:13px}
.cgw-bar{height:6px;border-radius:3px;background:var(--surface-2);overflow:hidden}.cgw-bar i{display:block;height:100%;border-radius:3px}.cgw-bar i.p{background:#2E7D5B}.cgw-bar i.n{background:#8a979e}
.cgw-n{font-weight:700}.cgw-p{color:#2E7D5B}
.cgw-2{display:grid;grid-template-columns:1.5fr 1fr;gap:18px}.cgw-2 section{display:flex;flex-direction:column;gap:8px;min-width:0}
.cgw-cl,.cgw-ol{display:flex;flex-direction:column;border:1px solid var(--line);border-radius:12px;overflow:hidden}
.cgw-gh{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;background:var(--surface-2);padding:7px 12px;font-size:13px}.cgw-gh b{color:var(--teal-strong)}.cgw-gh span{color:var(--muted)}
.cgw-c{display:grid;grid-template-columns:110px minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 12px;border-top:1px solid var(--line)}.cgw-c.este{background:color-mix(in srgb,var(--teal-strong) 7%,var(--surface))}
.cgw-cn{display:flex;flex-direction:column;gap:2px}.cgw-cn b{color:var(--teal-strong);font-size:13.5px}.cgw-cn em,.cgw-o em{font-style:normal;font-size:11px;font-weight:700;border-radius:6px;padding:1px 6px;align-self:flex-start;background:color-mix(in srgb,var(--teal-strong) 14%,transparent);color:var(--teal-strong)}
.cgw-cn em.atr,.cgw-o em.atr{background:#FBE9E7;color:#8E332C}.cgw-o em.fila{background:#FFF4DC;color:#7A4B00}
.cgw-cc{display:flex;flex-direction:column;gap:3px;min-width:0}.cgw-cc span{font-size:13px;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.cgw-cc .cgd-tg{align-self:flex-start}
.cgw-cq{display:flex;flex-direction:column;align-items:flex-end;white-space:nowrap}.cgw-cq b{font-size:14px}.cgw-cq small{font-size:11.5px;color:var(--muted)}
.cgw-o{font:inherit;text-align:left;cursor:pointer;background:var(--surface);border:0;border-top:1px solid var(--line);display:grid;grid-template-columns:76px 1fr auto;gap:10px;align-items:center;padding:9px 12px;color:var(--ink)}.cgw-o:first-child{border-top:0}.cgw-o:hover{background:var(--surface-2)}
.cgw-o span{font-size:13px;display:flex;gap:6px;align-items:center;flex-wrap:wrap}.cgw-l{font-style:normal;font-size:12px;font-weight:700;background:var(--surface-2);border-radius:6px;padding:1px 7px}
.cgw-vz{margin:0;padding:12px;font-size:13px;color:var(--muted)}.cgw-ft{display:flex;justify-content:flex-end}
@media (max-width:900px){ .cgw-ds,.cgw-2{grid-template-columns:1fr} .cgw-c{grid-template-columns:1fr auto}.cgw-cn{grid-column:1/-1;flex-direction:row;gap:8px} }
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
  const xs=L.xs.filter(i=>(!F.emp||i.pe[F.emp])&&(!F.so||(i.dep!=null&&i.dep<0))&&cgdLinOk(i,F)&&qn.every(w=>agpNorm([i.c,i.d,i.cs.map(z=>z.cli+' '+z.carga).join(' ')].join(' ')).includes(w)));
  if(!xs.length) return toast('Nada para listar neste filtro.');
  const nf=(x,d)=>Number(x||0).toLocaleString('pt-BR',{maximumFractionDigits:d==null?1:d}), sc=i=>String(i.un||'').toUpperCase()==='SC', u=i=>String(i.un||'').toLowerCase();
  const palT=(i,q)=>{ const z=cgdPal(q,i.pp); return z?(z.f?z.f+' pal.'+(z.r?' + '+nf(z.r)+' '+u(i):''):nf(z.r)+' '+u(i)):'—'; };
  const sd=i=>i.dep==null?'—':(i.dep<0?'−'+nf(-i.dep,0):nf(i.dep,0)), curto=t=>String(t||'').replace(/^ARGAMASSA\s+/i,'');
  const emps=[...new Set(xs.flatMap(i=>Object.keys(i.pe)))].filter(e=>!F.emp||e===F.emp).sort((a,b)=>(a==='Sem empresa')-(b==='Sem empresa')||a.localeCompare(b)), multi=emps.length>1;
  const tot=fn=>{ let pf=0, sol=0, tsc=0, pal=0; const cg=new Set(); xs.forEach(i=>{ const q=fn(i); if(!q) return; const z=cgdPal(q,i.pp); if(sc(i)) tsc+=q; if(z){ pf+=z.f; if(sc(i)) sol+=z.r; pal+=q/i.pp; } else if(sc(i)) sol+=q; }); return {pf,sol,tsc,pal}; };
  const T=tot(qOf), cgSet=new Set(); xs.forEach(i=>csOf(i).forEach(c=>cgSet.add(c.carga||c.id)));
  let kg=0; try{ const r=window.Painel.agSomaItens(xs.map(i=>({c:i.c,d:i.d,un:i.un,q:qOf(i)}))); kg=r&&r.kg||0; }catch(e){}
  const per=F.d==='ac'?cgdNomeD('ac',ds):cgdNomeD(F.d,ds).replace(/^Hoje · /,'Hoje, ');
  const filt=[F.lin?(F.lin==='_sem'?'sem linha':'só '+F.lin):'',F.emp?'só '+F.emp:'',F.so?'só sem saldo':'',F.q?'busca "'+F.q+'"':''].filter(Boolean).join(' · ');
  const fal=xs.filter(i=>i.dep!=null&&i.dep<0).sort((a,b)=>a.dep-b.dep);
  try{ const img=await PP.imgs(), Q=PP.novo('Cargas do dia · '+per,'O que falta carregar · '+xs.length+' materia'+(xs.length===1?'l':'is')+' · '+cgSet.size+' carga'+(cgSet.size===1?'':'s')+(filt?' · '+filt:''),img); Q.capa();
    Q.secao('Total','saldo = estoque da base da Análise PCP');
    Q.kpis([{t:'Paletes fechados',v:String(T.pf),s:T.sol?'+ '+nf(T.sol,0)+' sc soltos':'sem sacos soltos',c:'pet'},{t:'Sacos no total',v:nf(T.tsc,0)},{t:'Paletes (com os soltos)',v:T.pal?nf(T.pal,2):'—'},{t:'Peso',v:kg?nf(kg/1000,1)+' t':'—'},
      {t:'Materiais',v:String(xs.length)},{t:'Cargas',v:String(cgSet.size)},{t:'Sem saldo suficiente',v:String(fal.length),s:fal.length?fal.slice(0,3).map(i=>i.c).join(', ')+(fal.length>3?'…':''):'o saldo cobre tudo',c:fal.length?'':'ok'},{t:'Dia',v:F.d==='ac'?'até '+dm(ds[2]):dm(ds[F.d]),s:F.d==='ac'?'hoje + 2 dias úteis':F.d===0?'hoje (com os que ficaram)':''}],4);
    if(emps.length&&!(emps.length===1&&emps[0]==='Sem empresa')){ Q.secao('Por empresa');
      Q.tabela([{t:'Empresa',w:34},{t:'Materiais',w:14,al:'r'},{t:'Cargas',w:12,al:'r'},{t:'Paletes fechados',w:22,al:'r'},{t:'Sacos soltos',w:20,al:'r'},{t:'Sacos no total',w:22,al:'r'}],
        emps.map(em=>{ const t=tot(i=>i.pe[em]||0), cg=new Set(); xs.forEach(i=>i.cs.filter(c=>c.emp===em).forEach(c=>cg.add(c.carga||c.id))); return [em,String(xs.filter(i=>i.pe[em]).length),String(cg.size),String(t.pf),nf(t.sol,0),nf(t.tsc,0)]; })); }
    Q.secao('Sem saldo suficiente','saldo depois = saldo − o que sai de hoje até o dia, sem contar a produção');
    if(fal.length){ const rs=fal.map(i=>{ const r=[i.c,curto(i.d),nf(qOf(i))+' '+u(i),palT(i,qOf(i)),i.saldo==null?'—':nf(i.saldo,0),sd(i)]; return r; });
      Q.tabela([{t:'Código',w:16},{t:'Material',w:50},{t:'Sai',w:20,al:'r'},{t:'Paletes',w:24,al:'r'},{t:'Saldo',w:16,al:'r'},{t:'Saldo depois',w:20,al:'r'}],rs); }
    else Q.vazio('O saldo da base cobre todos os materiais deste filtro.');
    Q.secao('Materiais','quantidade que falta carregar · paletes fechados + soltos');
    const cols=[{t:'Código',w:14},{t:'Material',w:multi?32:54},{t:'Qtd.',w:17,al:'r'},{t:'Paletes',w:12,al:'r'},{t:'Soltos',w:12,al:'r'}].concat(multi?emps.map(em=>({t:String(em).split(/\s+/)[0],w:25,al:'r'})):[]).concat([{t:'Saldo',w:13,al:'r'},{t:'Saldo dep.',w:15,al:'r'},{t:'Cargas',w:11,al:'r'}]);
    const rows=xs.map(i=>{ const q=qOf(i), z=cgdPal(q,i.pp), r=[i.c,curto(i.d),nf(q)+' '+u(i),z?String(z.f||'—'):'—',z?(z.r?nf(z.r)+' '+u(i):'—'):'s/ palete'].concat(multi?emps.map(em=>(i.pe[em]||0)?palT(i,i.pe[em]):'—'):[]).concat([i.saldo==null?'fora da base':nf(i.saldo,0),sd(i),String(new Set(csOf(i).map(c=>c.carga||c.id)).size)]);
      return r; });
    const tr=['Total','',nf(T.tsc,0)+' sc',String(T.pf),nf(T.sol,0)+' sc'].concat(multi?emps.map(em=>{ const t=tot(i=>i.pe[em]||0); return t.pf+' pal.'+(t.sol?' + '+nf(t.sol,0)+' sc':''); }):[]).concat(['','',String(cgSet.size)]); tr._tot=1; rows.push(tr);
    Q.tabela(cols,rows);
    Q.secao('Cargas por material','dia, carga, cliente e empresa de cada um');
    const rc=[]; xs.forEach(i=>{ const q=qOf(i), g=[i.c,'',curto(i.d),i.dep!=null&&i.dep<0?'saldo depois '+sd(i):'',nf(q)+' '+u(i),palT(i,q)]; g._tot=1; rc.push(g);
      csOf(i).slice().sort((a,b)=>(a.k-b.k)||b.q-a.q).forEach(c=>rc.push([(c.k===0?'Hoje ':'')+dm(ds[c.k])+(c.atr?' (de '+dm(c.atr)+')':''),c.carga||'—',c.cli||'—',c.emp==='Sem empresa'?'—':c.emp,nf(c.q)+' '+u(i),palT(i,c.q)])); });
    Q.tabela([{t:'Dia',w:20},{t:'Carga',w:20},{t:'Cliente',w:56},{t:'Empresa',w:28},{t:'Quantidade',w:20,al:'r'},{t:'Paletes',w:24,al:'r'}],rc);
    const nome='cargas-do-dia-'+(F.d==='ac'?'ate-'+ds[2]:ds[F.d])+(F.lin?'-'+agpNorm(F.lin==='_sem'?'sem linha':F.lin).replace(/[^a-z0-9]+/g,'-'):'')+(F.emp?'-'+agpNorm(F.emp).replace(/[^a-z0-9]+/g,'-'):'')+(F.so?'-sem-saldo':'')+'.pdf';
    if(window.__cgdPdfTeste) window.__cgdPdfTeste({nome,paginas:Q.doc.getNumberOfPages()});
    Q.fim(nome); toast('PDF baixado.'); }
  catch(e){ console.warn('[cargas do dia] pdf',e); toast('Não foi possível gerar o PDF ('+((e&&e.message)||'erro')+').'); } }
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act="cgdpdf"]'); if(!b) return; ev.preventDefault(); cgdPdf(); });
/* 10/12: o agendamento (Itens do pedido) abre esta janela pelo código; só mostra o botão se esta parte carregou */
try{ if(window.Painel) window.Painel.cargasDiaItem=(c,ext)=>cgdAbre(c,ext); }catch(e){}
