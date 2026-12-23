/* Painel Colafix · 99f-supervisor.js — 21/12/2026: "tenho agora um supervisor de produção que vai ficar lá embaixo; os operadores de linha
   não se adaptaram ao posto de linha, então precisamos redirecionar para essa pessoa; ele vai ter um tablet".
   Combinado: TODAS as linhas são dele · login do tablet · sem crachá por enquanto (registra no nome do login) · o posto continua ·
   premix fica com o almoxarifado · "também tem que ver o que vai sair no dia, layout parecido com o ranking" · "e o que precisa sair
   para cada motorista do diário, as informações do PDF do que falta carregar, só que um visual fácil de ver".
   Login próprio (cargo "supprod", só o módulo tablet) abre direto aqui. É o Posto da linha (js/28) com:
     · todas as linhas; sem crachá (a pessoa é o próprio login, "· supervisor" no nome do que ele registra);
     · tela inicial com abas: Linhas (um cartão por linha com Apontar · Parou/Voltou · Material · Manutenção, sem bipar folha),
       Pátio agora (um cartão por caminhão com os itens e o estoque) e Sai hoje (ranking por produto, com estoque e produzir).
   Para ver sem o login próprio (administradora): painel?totem=1&sup=1. */
"use strict";
registrarPerfil('supprod',{nome:'Supervisor de produção (tablet)',mods:['tablet'],pos:2,desc:'Tablet do supervisor que fica na fábrica: vê todas as linhas e, por elas, aponta a produção, registra parada, pede material e chama a manutenção (sem bipar folha); vê o que falta carregar de cada caminhão no pátio e o que sai no dia por produto.'});
function spOn(){ try{ if(S.acs&&S.acs.doc&&S.acs.doc.perfil==='supprod') return true; return /[?&#]sup=1/.test(location.search+'&'+location.hash)&&ttPodeUsar(); }catch(e){ return false; } }
{ const _po=poOn; poOn=function(){ return spOn()||_po.apply(this,arguments); }; }
{ const _el=eqLinkDe; eqLinkDe=function(c){ return c&&c.perfil==='supprod'?eqLinkPainel()+'?totem=1':_el.apply(this,arguments); }; }
{ const _tl=ttLinhas; ttLinhas=function(){ if(spOn()){ const t=spLinhasSup(); if(t.length) return t; } return _tl.apply(this,arguments); }; }
S.sp={aba:'linhas',pf:'todos',pg:'cam',per:'hoje',q:''};
/* 22/12 13h21 ("pode tirar a Fixcol dele, pois é um caso à parte"): no tablet do supervisor não entram a linha Fixcol, as ordens dela,
   os caminhões/cargas da Fixcol (pátio e o que sai) nem a coluna dela no monitor do rancho */
const spFx=x=>/fixcol/i.test(String(x||''));
const spLinhasSup=()=>linhasOrd().filter(l=>!spFx(l));
function spPessoa(){ const n=(S.nomes&&S.nomes[S.uid])||(S.acs&&S.acs.doc&&S.acs.doc.nome)||'Supervisor'; return {nome:/supervis/i.test(n)?n:n+' · supervisor',papel:'operador',semCracha:true,linha:'*',sup:true}; }
function spGaranteP(){ const T=S.tt; if(!T.p) T.p=spPessoa(); T.ult=Date.now(); return T.p; }
const spN=x=>Number(x||0).toLocaleString('pt-BR',{maximumFractionDigits:1});
const spHm=iso=>{ if(!iso) return ''; const d=new Date(iso); return isNaN(d)?'':pad(d.getHours())+':'+pad(d.getMinutes()); };
const spAbas=[['linhas','Linhas'],['ranchos','Ranchos'],['patio','Pátio agora'],['sai','Sai hoje']];
/* 21/12 16h56 ("tudo nesse login tem que ser rápido e fluido; não precisa por enquanto pegar o saldo"): sem estoque/produzir; as contas do
   pátio e do que sai são guardadas por 4 s (o desenho da tela acontece a cada dado novo e não refaz a conta toda vez) */
const spCache={}; function spMemo(k,fn){ const c=spCache[k], ag=Date.now(); if(c&&ag-c.t<4000) return c.v; const v=fn(); spCache[k]={t:ag,v}; return v; }
/* 22/12 13h38 ("layout para ficar com design bonito e adequado para um tablet"): casca de aplicativo de tablet —
   cabeçalho baixo com Tela escura / Tela cheia / Sair em ícones, abas embaixo (alcance do polegar), aviso verde flutuando
   sobre a tela (não empurra o conteúdo) e só a área do meio rola. */
const spIco={linhas:'<path d="M4 5h7v6H4zM13 5h7v6h-7zM4 13h7v6H4zM13 13h7v6h-7z"/>',ranchos:'<path d="M5 8l7-4 7 4v8l-7 4-7-4z"/><path d="M5 8l7 4 7-4M12 12v8"/>',patio:'<path d="M2 7h11v9H2zM13 10h4l3 3v3h-7"/><circle cx="6" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/>',sai:'<path d="M4 6h10M4 12h10M4 18h6"/><path d="M16 14l4 4-4 4M20 18h-7" transform="translate(0,-4)"/>',conversa:'<path d="M4 5h16v11H9l-5 4z"/>',tema:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',sol:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',cheia:'<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',sair:'<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>'};
const spSvg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${spIco[k]||''}</svg>`;
function spPagina(corpo){ const T=S.tt; spGaranteP(); const e=cqEsc(), ch=!!document.fullscreenElement;
  const ab=`<nav class="spv-abas" aria-label="Telas do supervisor">${spAbas.map(([k,t])=>`<button data-act="spv-aba" data-v="${k}" ${S.sp.aba===k?'aria-current="page"':''}>${spSvg(k)}<span>${t}</span>${k==='patio'?spBadgePatio():k==='conversa'&&typeof scBadge==='function'?scBadge():''}</button>`).join('')}</nav>`;
  const bts=`<div class="spv-hbt"><button type="button" class="spv-ib" data-act="cq-tema" aria-label="${e?'Tela clara':'Tela escura'}" title="${e?'Tela clara':'Tela escura'}">${spSvg(e?'sol':'tema')}</button><button type="button" class="spv-ib" data-act="cq-cheia" aria-label="${ch?'Sair da tela cheia':'Tela cheia'}" title="${ch?'Sair da tela cheia':'Tela cheia'}">${spSvg('cheia')}</button><button type="button" class="spv-ib sair" data-act="po-sair" aria-label="Sair" title="Sair">${spSvg('sair')}<span>Sair</span></button></div>`;
  let h=poPagina('Supervisor de produção',`${poMsg()}${corpo}`).replace('<div class="cq po','<div class="cq po spv');
  h=h.replace('<div class="cq-clk"',bts+'<div class="cq-clk"').replace(/<\/main><\/div>$/,`</main><div class="spv-toast" aria-live="polite">${spAvisos()}</div>${ab}</div>`);
  return h; }
function spBadgePatio(){ try{ const B=window.Painel&&Painel.bordoSup; if(!B||!B.pronto()) return ''; const xs=spMemo('patio',()=>B.patio()); return xs.length?` <small class="spv-bdg">${xs.length}</small>`:''; }catch(e){ return ''; } }
/* ---------- fotos dos produtos (21/12 16h25: "pode incluir a imagem do produto? layout mais premium" · 16h43: "já está cadastrado no
   cadastro do item") — a foto do cadastro de itens: itemfotos/<código> {f}, lida uma por código e guardada em S.itFoto (itFotoLe, js/02),
   a mesma do Ranking da TV do diário. Sem foto: um quadro com a embalagem e o código. */
function pfOuvir(){}
const pfFam=(c,d)=>{ const t=String(d||'').toUpperCase(); return /REJUNTE|CX\b|CAIXA|4 ?X ?1/.test(t)?['caixa','#e8f0f7','#2b5d86']:/BALDE|GALAO|LITRO|\bL\b|ADITIVO|LIQ/.test(t)?['balde','#eaf5ef','#256b4a']:/PLAST/.test(t)?['saco plástico','#f3eefa','#5b3f8c']:/AREIA|CIMENTO/.test(t)?['granel','#f6efe4','#7a5418']:['saco','#f4efe6','#6b4f24']; };
function pfImg(c,d,tam){ tam=tam||64; const k=String(c||'').toUpperCase(); try{ itFotoLe(k); }catch(e){} const im=S.itFoto&&S.itFoto[k];
  if(im) return `<span class="spv-ft" style="width:${tam}px;height:${tam}px"><img src="${esc(im)}" alt="${esc(d||c)}" loading="lazy"></span>`;
  const [fam,bg,fg]=pfFam(c,d), cx=fam==='caixa'?'<rect x="9" y="14" width="30" height="24" rx="3"/><path d="M9 21h30M20 14v7M28 14v7"/>':fam==='balde'?'<path d="M12 15h24l-3 24H15z"/><path d="M12 15c0-4 24-4 24 0"/>':fam==='granel'?'<path d="M8 38l16-22 16 22z"/>':'<path d="M14 10h20l3 6v20a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3V16z"/><path d="M11 16h26M18 24h12"/>';
  return `<span class="spv-ft vz" style="width:${tam}px;height:${tam}px;background:${bg};color:${fg}" title="Sem foto no cadastro do item (${esc(fam)})"><svg viewBox="0 0 48 48" aria-hidden="true">${cx}</svg><b>${esc(k.slice(0,6))}</b></span>`; }
/* ---------- Linhas ---------- */
/* 22/12 11h42 ("se ele ver que não é aquela ordem que está rodando, pode selecionar qual ordem está em cada linha"): a ordem da linha é a que
   foi COMEÇADA (prodSeg aberto, js/32); sem nenhuma começada, a de antes (última apontada / mais antiga do dia). "Trocar ordem" lista as ordens
   abertas da linha (de hoje para trás primeiro) e começa a escolhida agora — a que estava rodando nessa linha é fechada, como no posto. */
function spRodando(l){ try{ const a=typeof otAtivaNaLinha==='function'?otAtivaNaLinha(l):null; if(a&&a.status==='aberta') return a; }catch(e){} return ordemRodando(l); }
function spTrocaH(l){ const h=hojeStr(), at=spRodando(l), xs=ordAbertas().filter(o=>o.linha===l).sort((a,b)=>{ const da=dataEf(a)||'9', db=dataEf(b)||'9'; return (da<=h?0:1)-(db<=h?0:1)||da.localeCompare(db)||String(a.num).localeCompare(String(b.num)); }).slice(0,14);
  return `<section class="spv-tr"><header><h2>Qual ordem está rodando na ${esc(l)}?</h2><button type="button" class="spv-trx" data-act="spv-troca" data-l="" aria-label="Fechar">×</button></header>
    ${xs.length?`<div class="spv-trl">${xs.map(o=>{ const d=dataEf(o), tot=+o.total||0, ent=entregueDe(o), eu=at&&at._id===o._id; return `<button type="button" class="spv-tro${eu?' on':''}" data-act="spv-trok" data-id="${esc(o._id)}" ${eu?'aria-current="true"':''}><b>Ordem ${esc(o.num)}</b><span>${esc(String(o.produto||'').replace(/^\S+\s+-\s+/,''))}</span><small>${d?(d===h?'hoje':d<h?'de '+dm(d)+' (atrasada)':dm(d)):'sem dia'} · ${fQ(ent)} de ${fQ(tot)} ${esc(ttUn(o))}${eu?' · <b>rodando agora</b>':''}</small></button>`; }).join('')}</div>`:'<div class="cq-vz">Esta linha não tem ordem aberta.</div>'}
    <p class="spv-nota">Tocar numa ordem começa ela agora; a que estava rodando na ${esc(l)} é fechada.</p></section>`; }
async function spTrocaOk(id){ const o=ordById(id), T=S.tt; if(!o||T.enviando) return; T.enviando=true;
  try{ const at=spRodando(o.linha); if(!(at&&at._id===o._id&&typeof otAberto==='function'&&otAberto(o))){ const outra=await otIniciar(o,new Date().toISOString(),spGaranteP().nome,null); toast('Ordem '+o.num+' rodando na '+o.linha+(outra?' · ordem '+outra.num+' fechada':'')+'.'); }
    S.sp.troca=''; }catch(e){ console.warn('[supervisor] trocar ordem',e); T.msg='Não foi possível trocar a ordem. Confira a internet.'; } T.enviando=false; render(); }

function spUltAp(o){ let u=''; try{ entregasDe(o._id).forEach(e=>{ const t=e.em||e.quando||e.criado||''; if(t>u) u=t; }); (S.apPend||[]).filter(p=>p.ordem===o._id).forEach(p=>{ if((p.em||'')>u) u=p.em; }); }catch(e){} return u; }
/* ---------- 22/12 13h26 ("pense como um usuário… pode fazer isso e vamos melhorar o layout visual também") ----------
   1) faixa "Agora": o que precisa de atenção, do mais grave para o mais leve; tocar leva à ação
   2) "+1 palete" direto no cartão (1 toque, com Desfazer por 10 s)
   3) registrou (apontar, material, parada, chamado) → volta direto para as linhas com um aviso verde (sem a tela "Pronto")
   4) cartões enxutos (situação, ordem, barra, +1 palete, Parou/Voltou); tocar no cartão abre a linha com tudo */
const spHj=iso=>{ try{ return hojeStr(new Date(iso))===hojeStr(); }catch(e){ return false; } };
function spPendOrd(o){ return (S.apPend||[]).filter(p=>p.ordem===o._id&&(p.status||'pendente')==='pendente').reduce((t,p)=>t+(+p.qtd||0),0); }
function spFeitoLinha(l){ let ok=0, pd=0; try{ ordAbertas().filter(o=>o.linha===l).forEach(o=>entregasDe(o._id).forEach(e=>{ if(spHj(e.em||e.quando||e.criado)) ok+=+e.qtd||0; })); (S.apPend||[]).forEach(p=>{ if(p.linha===l&&(p.status||'pendente')==='pendente'&&spHj(p.em)) pd+=+p.qtd||0; }); }catch(e){} return {ok,pd}; }
function spInfoLinha(l){ const e=poEstLinha(l), o=spRodando(l), par=poParAberta(l); let ua='', sem=null; if(o){ ua=spUltAp(o); (S.apPend||[]).filter(p=>p.ordem===o._id).forEach(p=>{ if((p.em||'')>ua) ua=p.em; }); sem=ua?Date.now()-new Date(ua).getTime():null; }
  const ini=o&&typeof otAberto==='function'&&otAberto(o), velha=par&&Date.now()-new Date(par.inicio)>20*36e5;
  const semAp=!!(o&&!par&&((sem!=null&&sem>2*36e5)||(sem==null&&ini&&Date.now()-new Date(ini.ini).getTime()>2*36e5)));
  const pm=(S.pedmat||[]).filter(p=>p.linha===l&&p.status==='aberto');
  return {l,e,o,par,velha,ua,sem,semAp,pm,c:par?'crit':e.c==='arr'?'arr':semAp?'warn':o?'ok':'neu'}; }
function spAgora(){ const its=[], L=spLinhasSup();
  L.forEach(l=>{ const I=spInfoLinha(l);
    if(I.par) its.push({sev:0,c:'crit',t:`${l} parada ${I.velha?'desde '+new Date(I.par.inicio).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}):'há '+ltvMin(Date.now()-new Date(I.par.inicio))}`,s:I.par.motivo==='A definir'?'motivo a definir':I.par.motivo,a:'spv-lin',v:l});
    if(I.semAp) its.push({sev:1,c:'warn',t:`${l} sem apontar ${I.sem!=null?'há '+ltvMin(I.sem):'desde que começou'}`,s:'ordem '+I.o.num,a:'spv-lin',v:l});
    I.pm.forEach(p=>{ const m=(Date.now()-new Date(p.em).getTime())/6e4; if(m>=20||p.urgente) its.push({sev:p.urgente?0.5:2,c:p.urgente?'crit':'warn',t:`Material pedido há ${ltvMin(m*6e4)} · ${l}`,s:`${p.item} · ${fQ(p.qtd)} ${p.um||''}`,a:'spv-lin',v:l}); });
    try{ if(typeof corLista==='function'&&typeof tvnRanSit==='function'){ const h=hojeStr(); corLista(l,h).filter(x=>!x._pv).forEach(o=>{ const st=tvnRanSit(o); if(!st.ent&&(hm(new Date().toISOString())>dbHoraEnt()||/atras/i.test(st.t||''))) its.push({sev:2,c:'warn',t:`Rancho atrasado · ${l}`,s:'ordem '+o.num,a:'spv-aba',v:'ranchos'}); }); } }catch(e){} });
  try{ const n=typeof scNaoLidas==='function'?scNaoLidas():0; if(n) its.push({sev:1.5,c:'info',t:`${n} mensage${n===1?'m nova':'ns novas'} na conversa`,s:'Produção',a:'spv-aba',v:'conversa'}); }catch(e){}
  try{ const B=window.Painel&&Painel.bordoSup; if(B&&B.pronto()){ spMemo('patio',()=>B.patio()).filter(c=>!c.et.carr&&Date.now()-new Date(c.cheg).getTime()>2*36e5).forEach(c=>its.push({sev:3,c:'info',t:`Caminhão nº ${c.ord} no pátio há ${ltvMin(Date.now()-new Date(c.cheg).getTime())}`,s:c.cli||c.mot,a:'spv-aba',v:'patio'})); } }catch(e){}
  its.sort((a,b)=>a.sev-b.sev); const vis=its.slice(0,6);
  return `<section class="spv-ag ${its.length?'':'ok'}" aria-label="O que precisa de atenção agora"><h2>${its.length?'Agora':'Tudo em dia'}</h2>${its.length?`<div class="spv-agl">${vis.map(x=>`<button type="button" class="spv-agi ${x.c}" data-act="${x.a}" data-${x.a==='spv-lin'?'l':'v'}="${esc(x.v)}"><b>${esc(x.t)}</b><span>${esc(x.s||'')}</span></button>`).join('')}${its.length>vis.length?`<span class="spv-agm">+${its.length-vis.length}</span>`:''}</div>`:'<p>Nenhuma linha parada, apontamentos em dia, nada pendente.</p>'}</section>`; }
function spResumo(){ const L=spLinhasSup(); let prod=0, par=0, ok=0, pd=0; L.forEach(l=>{ const I=spInfoLinha(l); if(I.par) par++; else if(I.o) prod++; const f=spFeitoLinha(l); ok+=f.ok; pd+=f.pd; });
  return `<div class="spv-rs"><div><b class="num">${prod}</b><span>produzindo</span></div><div class="${par?'crit':''}"><b class="num">${par}</b><span>parada${par===1?'':'s'}</span></div><div><b class="num">${fQ(ok)}</b><span>feito hoje${pd?` · <em>+${fQ(pd)} a conferir</em>`:''}</span></div></div>`; }
function spBarra(o){ const tot=+o.total||0, ent=entregueDe(o), pd=spPendOrd(o), p1=tot>0?Math.min(100,ent/tot*100):0, p2=tot>0?Math.min(100-p1,pd/tot*100):0;
  return `<div class="spv-bar"><i style="width:${p1.toFixed(1)}%"></i><i class="pd" style="width:${p2.toFixed(1)}%"></i></div><div class="spv-q"><b class="num">${fQ(ent+pd)}</b> de ${fQ(tot)} ${esc(ttUn(o))}${pd?` <em>· ${fQ(pd)} a conferir</em>`:''}</div>`; }
const spStTxt=I=>I.par?(I.velha?'Parada desde '+new Date(I.par.inicio).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}):'Parada há '+ltvMin(Date.now()-new Date(I.par.inicio))):I.e.c==='arr'?'Sendo arrumada':I.semAp?'Sem apontar':I.o?'Produzindo':'Sem ordem';
function spLinhas(){ if(S.sp.lin&&spLinhasSup().includes(S.sp.lin)) return (S.sp.troca?spTrocaH(S.sp.troca):'')+spLinhaDet(S.sp.lin); const L=spLinhasSup();
  const cards=L.map(l=>{ const I=spInfoLinha(l), o=I.o, pp=o?(ttPP(o)||96):0, ord=I.par?0:I.semAp?1:o?2:3;
    return {ord,l,h:`<section class="spv-ln ${I.c}"><div class="spv-lnab" role="button" tabindex="0" data-act="spv-lin" data-l="${esc(l)}" aria-label="Abrir ${esc(l)}"><header><h2>${esc(l)}</h2><span class="spv-st ${I.c}">${esc(I.par?'Parada':spStTxt(I))}</span></header>
      ${o?`<div class="spv-op"><b>OP ${esc(o.num)}</b> ${esc(String(o.produto||'').replace(/^\S+\s+-\s+/,''))}</div>${spBarra(o)}`:'<div class="spv-op spv-mut">Sem ordem programada agora</div>'}
      ${I.par?`<div class="spv-al crit">${esc(I.par.motivo==='A definir'?'Motivo a definir':I.par.motivo)} · ${I.velha?'desde '+new Date(I.par.inicio).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})+' · se já voltou, toque em Voltou':'há '+ltvMin(Date.now()-new Date(I.par.inicio))}</div>`:I.semAp?`<div class="spv-al warn">Último apontamento ${I.ua?'às '+spHm(I.ua):'—'}</div>`:I.pm.length?`<div class="spv-al info">Material pedido: ${esc(I.pm[0].item)}</div>`:''}</div>
      <div class="spv-bts2">${o&&!I.par?`<button class="spv-bt ok" data-act="spv-p1" data-l="${esc(l)}"><b>+1 palete</b><small>${fQ(pp)} ${esc(ttUn(o))}</small></button>`:`<button class="spv-bt ok" data-act="spv-ap" data-l="${esc(l)}" ${o?'':'disabled'}><b>Apontar</b></button>`}${I.par?`<button class="spv-bt vt" data-act="spv-par" data-l="${esc(l)}"><b>▶ Voltou</b></button>`:`<button class="spv-bt crit" data-act="spv-par" data-l="${esc(l)}"><b>■ Parou</b></button>`}</div></section>`}; });
  cards.sort((a,b)=>a.ord-b.ord||L.indexOf(a.l)-L.indexOf(b.l));
  return `${S.sp.troca?spTrocaH(S.sp.troca):''}<div class="spv-hero">${spResumo()}${spAgora()}</div><div class="spv-lns">${cards.map(c=>c.h).join('')}</div>`; }
function spLinhaDet(l){ const I=spInfoLinha(l), o=I.o, h=hojeStr(), f=spFeitoLinha(l), pp=o?(ttPP(o)||96):0;
  const prox=ordAbertas().filter(x=>x.linha===l&&(!o||x._id!==o._id)).sort((a,b)=>String(dataEf(a)||'9').localeCompare(String(dataEf(b)||'9'))).slice(0,3);
  const aps=(S.apPend||[]).filter(p=>p.linha===l&&spHj(p.em)).map(p=>({em:p.em,q:p.qtd,num:p.num,st:p.status||'pendente',por:p.operador||''}))
    .concat(ordAbertas().filter(x=>x.linha===l).flatMap(x=>entregasDe(x._id).filter(e=>spHj(e.em||e.quando)).map(e=>({em:e.em||e.quando,q:e.qtd,num:x.num,st:'confirmado',por:''})))).sort((a,b)=>String(b.em).localeCompare(String(a.em))).slice(0,8);
  const big=(a,cls,t,sub,dis)=>`<button class="spv-bt ${cls}" data-act="${a}" data-l="${esc(l)}" ${dis?'disabled':''}><b>${t}</b>${sub?`<small>${sub}</small>`:''}</button>`;
  return `<div class="spv-dt"><div class="spv-dth"><button type="button" class="spv-volta" data-act="spv-lin" data-l="">‹ Todas as linhas</button><h2>${esc(l)}</h2><span class="spv-st ${I.c}">${esc(spStTxt(I))}</span></div>
    ${I.par?`<div class="spv-al crit">${esc(I.par.motivo==='A definir'?'Motivo a definir':I.par.motivo)} · desde ${I.velha?new Date(I.par.inicio).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})+' ':''}${hora(I.par.inicio)}</div>`:''}
    <section class="spv-dtc"><small>Rodando agora</small>${o?`<h3>OP ${esc(o.num)} · ${esc(String(o.produto||'').replace(/^\S+\s+-\s+/,''))}</h3>${spBarra(o)}<p>${typeof otAberto==='function'&&otAberto(o)?'Começou às '+spHm(otAberto(o).ini)+' · ':''}último apontamento ${I.ua?'às '+spHm(I.ua):'—'} · feito hoje na linha ${fQ(f.ok)}${f.pd?' + '+fQ(f.pd)+' a conferir':''}</p>`:'<h3 class="spv-mut">Nenhuma ordem rodando</h3>'}
      <button type="button" class="spv-trb" data-act="spv-troca" data-l="${esc(l)}">${o?'Não é esta? Trocar ordem':'Escolher a ordem que está rodando'}</button></section>
    <div class="spv-dtb">${o&&!I.par?big('spv-p1','ok','+1 palete',fQ(pp)+' '+esc(ttUn(o))):''}${big('spv-ap','ok2','+ Apontar','avulsos, paletes, perda',!o)}${I.par?big('spv-par','vt','▶ Voltou','a linha voltou'):big('spv-par','crit','■ Parou','registrar parada')}${big('spv-pm','pri','Material','pedir ao almox',!o)}${big('spv-ch','warn','Manutenção','abrir chamado')}</div>
    <div class="spv-dtg"><section class="spv-dtc"><small>Próximas ordens</small>${prox.length?prox.map(x=>`<div class="spv-li"><b>OP ${esc(x.num)}</b><span>${esc(String(x.produto||'').replace(/^\S+\s+-\s+/,''))}</span><em>${dataEf(x)?(dataEf(x)===h?'hoje':dataEf(x)<h?'atrasada':dm(dataEf(x))):'sem dia'} · ${fQ(+x.total||0)}</em></div>`).join(''):'<p class="spv-mut">Nenhuma outra ordem aberta.</p>'}</section>
      <section class="spv-dtc"><small>Apontado hoje</small>${aps.length?aps.map(a=>`<div class="spv-li"><b class="num">+${fQ(a.q)}</b><span>OP ${esc(a.num)} · ${spHm(a.em)}${a.por?' · '+esc(a.por):''}</span><em class="${a.st==='pendente'?'pd':a.st==='confirmado'?'ok':'x'}">${a.st==='pendente'?'a conferir':a.st==='confirmado'?'conferido':esc(a.st)}</em></div>`).join(''):'<p class="spv-mut">Nada apontado hoje.</p>'}
        ${I.pm.length?`<small style="margin-top:10px">Material pedido</small>${I.pm.map(p=>`<div class="spv-li"><b>${esc(p.item)}</b><span>${fQ(p.qtd)} ${esc(p.um||'')} · há ${ltvMin(Date.now()-new Date(p.em).getTime())}</span>${p.urgente?'<em class="x">urgente</em>':''}</div>`).join('')}`:''}</section></div></div>`; }
/* +1 palete direto (com Desfazer por 10 s) */
async function spMais1(l){ const T=S.tt, o=spRodando(l); if(!o||T.enviando) return; const pp=ttPP(o)||96, P=spGaranteP(); T.enviando=true;
  try{ if(typeof otAberto==='function'&&!otAberto(o)&&!(typeof otAtivaNaLinha==='function'&&otAtivaNaLinha(l))) await otIniciar(o,new Date().toISOString(),P.nome,null);
    const falta=Math.max(0,(+o.total||0)-entregueDe(o)-spPendOrd(o)), d={ordem:o._id,num:o.num,linha:o.linha,produto:o.produto||'',em:new Date().toISOString(),por:S.uid||null,qtd:pp,origem:'posto',operador:P.nome,cracha:null,status:'pendente',passa:pp>falta?Math.round((pp-falta)*1000)/1000:0,pal:1,porPal:pp,rapido:true};
    const r=await S.db.collection('apontpend').add(d); S.apPend=[Object.assign({_id:r&&r.id},d)].concat(S.apPend||[]); try{ SOMpo('ok'); }catch(e){}
    S.sp.undo={id:r&&r.id,t:`+${fQ(pp)} ${ttUn(o)} na ${l}`,s:`OP ${o.num} · 1 palete · vai para o PCP conferir`,ate:Date.now()+10000}; setTimeout(()=>{ if(S.sp.undo&&Date.now()>=S.sp.undo.ate){ S.sp.undo=null; render(); } },10100); }
  catch(e){ console.warn('[supervisor] +1 palete',e); T.msg='Não foi possível apontar. Confira a internet e tente de novo.'; }
  T.enviando=false; render(); }
async function spDesfaz(){ const u=S.sp.undo; if(!u||!u.id) return; S.sp.undo=null;
  try{ await S.db.doc('apontpend/'+u.id).update({status:'desfeito',desfeitoEm:new Date().toISOString(),desfeitoPor:spGaranteP().nome}); S.apPend=(S.apPend||[]).filter(p=>p._id!==u.id); S.sp.flash={t:'Desfeito',s:u.t+' não foi apontado.',ate:Date.now()+5000}; }
  catch(e){ S.tt.msg='Não foi possível desfazer. Confira a internet.'; } render(); }
function spAvisos(){ const u=S.sp.undo, f=S.sp.flash, ag=Date.now(); let h='';
  if(u&&u.ate>ag) h+=`<div class="spv-ok" role="status"><div><b>${esc(u.t)}</b><span>${esc(u.s)}</span></div><button type="button" data-act="spv-desfaz">Desfazer</button></div>`;
  else if(f&&f.ate>ag) h+=`<div class="spv-ok" role="status"><div><b>${esc(f.t)}</b><span>${esc(f.s||'')}</span></div></div>`;
  return h; }
function spAcao(a,l){ const T=S.tt; spGaranteP(); T.msg='';
  if(a==='spv-ch'){ poChamado(l,''); return; }
  if(a==='spv-par'){ const p=poParAberta(l); T.po={parL:p?'':l}; poVai('popar'); return; }
  const acao=a==='spv-ap'?'ap':'pm', o=spRodando(l); T.po={acao}; T.hub=null;
  if(o){ poAbreOrdem(o._id); return; }
  const xs=ordAbertas().filter(x=>x.linha===l).sort((x,y)=>String(dataEf(x)).localeCompare(String(dataEf(y)))).slice(0,8);
  if(!xs.length){ T.msg=l+' não tem ordem aberta para '+(acao==='ap'?'apontar':'pedir material')+'.'; render(); return; }
  if(xs.length===1){ poAbreOrdem(xs[0]._id); return; }
  T.po.cands=xs.map(x=>x._id); T.po.rancho=''; poVai('poesc'); }
/* ---------- Ranchos (22/12 11h40: "incluir pra ele uma tela tipo o monitor do rancho") — o mesmo Monitor do rancho (vDiario em modo monitor) ---------- */
function spRanchos(){ try{ const D=S.dbo; if(D){ D.modo='monitor'; if(!S.sp.rDia||S.sp.rDia!==hojeStr()){ S.sp.rDia=hojeStr(); D.dia=hojeStr(); } D.so=''; } const _od=ordensDoDia; let h; try{ ordensDoDia=function(){ return _od.apply(this,arguments).filter(o=>!spFx(o.linha)); }; h=vDiario(); } finally{ ordensDoDia=_od; } return `<div class="spv-mon">${h}</div>`; }catch(e){ console.warn('[supervisor] ranchos',e); return '<div class="cq-vz">Não foi possível montar o monitor do rancho.</div>'; } }
/* ---------- Pátio agora ---------- */
function spPatio(){ const B=window.Painel&&Painel.bordoSup; if(!B) return '<div class="cq-vz">O diário de bordo ainda não carregou.</div>'; B.iniciar(); if(!B.pronto()) return '<div class="cq-vz">Carregando o diário de bordo…</div>';
  let xs=spMemo('patio',()=>B.patio()); const f=S.sp.pf, nT=xs.length;
  if(f==='carregar') xs=xs.filter(c=>!c.et.carr);
  const fb=(v,t)=>`<button data-act="spv-pf" data-v="${v}" aria-pressed="${S.sp.pf===v}">${t}</button>`;
  const selo=(on,t)=>`<span class="spv-et${on?' on':''}">${on?'✓ ':''}${t}</span>`;
  const card=c=>{ const ms=Date.now()-new Date(c.cheg).getTime(), tc=ms>2*36e5?'crit':ms>36e5?'warn':'';
    const its=c.itens.map(i=>`<div class="spv-it">${pfImg(i.c,i.d,68)}<div class="spv-itn"><b>${esc(i.c)}</b><span>${esc(String(i.d||'').replace(/^\S+\s+-\s+/,''))}</span></div><div class="spv-itq"><b>${spN(i.q)}</b><small>${esc(String(i.un||'').toLowerCase())}</small></div><div class="spv-itq spv-itp"><b>${i.pal!=null?spN(i.pal):'—'}</b><small>paletes</small></div></div>`).join('');
    return `<section class="spv-cam"><header><span class="spv-nº">${esc(c.ord||'')}</span><div><h2>${esc(c.mot||'Motorista')}</h2><small>${esc(c.placa)}${c.veic?' · '+esc(c.veic):''}</small></div>
      <div class="spv-cli"><b>${esc(c.cli||'Cliente não informado')}</b><small>${c.carga?'Carga '+esc(c.carga):c.fora?esc(c.fora)+(c.foraPeds.length?' · pedido '+esc(c.foraPeds.join(', ')):''):'Sem carga'}${c.emp?' · '+esc(c.emp):''}${c.pal?' · '+spN(c.pal)+' pal.':''}</small></div>
      <div class="spv-tp ${tc}"><b>${ltvMin(ms)}</b><small>no pátio · chegou ${spHm(c.cheg)}</small></div></header>
      <div class="spv-ets">${selo(c.et.sep,'Separado')}${selo(c.et.fat,'Faturado')}${selo(c.et.carr,'Carregado')}</div>
      ${c.fj?`<div class="spv-al info">Também leva ${esc(c.fj)} (fora do Focco: sem itens no sistema)</div>`:''}${c.semItens?(c.fora?`<div class="spv-al info">Pedido de ${esc(c.fora)}${c.foraPeds.length?' nº '+esc(c.foraPeds.join(', ')):''}: é de fora do Focco, então o sistema não tem os itens. Confira na nota.</div>`:'<div class="spv-al info">Sem os itens da carga: o robô ainda não leu esta carga no Focco ou o caminhão está sem carga/pedido no diário.</div>'):`<div class="spv-its">${its}</div>`}</section>`; };
  const gb=(v,t)=>`<button data-act="spv-pg" data-v="${v}" aria-pressed="${S.sp.pg===v}">${t}</button>`;
  return `<div class="spv-fs"><span>${nT} caminh${nT===1?'ão':'ões'} no pátio</span><div class="spv-fsb"><div class="spv-seg" aria-label="Agrupar">${gb('cam','Por caminhão')}${gb('mat','Por material')}</div><div class="spv-seg">${fb('todos','Todos')}${fb('carregar','Falta carregar')}</div></div></div>
    ${xs.length&&S.sp.pg==='mat'?spPatioMat(xs):xs.length?`<div class="spv-cams">${xs.map(card).join('')}</div>`:`<div class="cq-vz">${nT?'Nenhum caminhão neste filtro.':'Nenhum caminhão esperando no pátio.'}</div>`}`; }

/* 22/12 16h58 ("pode agrupar por material no tablet do supervisor, no pátio?"): o mesmo pátio somado por material — total, paletes e em que
   caminhão vai cada parte (com ✓ no caminhão que já carregou). Respeita o filtro Todos / Falta carregar. */
function spPatioMat(xs){ const m={}; let sem=0;
  xs.forEach(c=>{ if(c.semItens){ sem++; return; } c.itens.forEach(i=>{ const k=String(i.c||i.d).toUpperCase(), o=m[k]||(m[k]={c:i.c,d:i.d,un:i.un,q:0,pal:0,semPal:false,cams:[]});
    o.q+=i.q; if(i.pal!=null) o.pal+=i.pal; else o.semPal=true; o.cams.push({ord:c.ord,mot:c.mot,emp:c.emp,q:i.q,pal:i.pal,carr:!!c.et.carr}); }); });
  const L=Object.values(m).sort((a,b)=>b.q-a.q), tP=L.reduce((t,o)=>t+o.pal,0);
  const lin=o=>{ const ja=o.cams.filter(z=>z.carr).reduce((t,z)=>t+z.q,0);
    return `<section class="spv-mt"><div class="spv-it">${pfImg(o.c,o.d,68)}<div class="spv-itn"><b>${esc(o.c)}</b><span>${esc(String(o.d||'').replace(/^\S+\s+-\s+/,''))}</span></div><div class="spv-itq"><b>${spN(o.q)}</b><small>${esc(String(o.un||'').toLowerCase())}${ja?' · '+spN(ja)+' já carregado':''}</small></div><div class="spv-itq spv-itp"><b>${o.pal&&!o.semPal?spN(o.pal):o.pal?spN(o.pal)+'+':'—'}</b><small>paletes</small></div></div>
      <div class="spv-mtc">${o.cams.map(z=>`<span class="spv-mtz${z.carr?' ok':''}"><b>nº ${esc(String(z.ord||''))}</b> ${esc(z.mot||'')}${z.emp&&z.emp!=='Colafix'?' · '+esc(z.emp):''} · <em>${spN(z.q)} ${esc(String(o.un||'').toLowerCase())}${z.pal!=null?' · '+spN(z.pal)+' pal.':''}</em>${z.carr?' ✓':''}</span>`).join('')}</div></section>`; };
  return `<p class="spv-mts">${L.length} materia${L.length===1?'l':'is'}${tP?' · '+spN(tP)+' paletes':''}${sem?` · ${sem} caminh${sem===1?'ão':'ões'} sem itens (não entra${sem===1?'':'m'} na soma)`:''}</p><div class="spv-cams">${L.map(lin).join('')}</div>`; }
/* ---------- Sai hoje ---------- */
function spSai(){ const B=window.Painel&&Painel.bordoSup; if(!B) return '<div class="cq-vz">Os agendamentos ainda não carregaram.</div>'; B.iniciar(); if(!B.pronto()) return '<div class="cq-vz">Carregando os agendamentos…</div>';
  const R=spMemo('sai:'+S.sp.per,()=>B.sai(S.sp.per)), q=String(S.sp.q||'').trim().toLowerCase(), dias=R.dias||[], varios=dias.length>1;
  const ls=R.ls.filter(o=>!q||(String(o.c)+' '+String(o.d)).toLowerCase().includes(q)), mx=Math.max(1,...R.ls.map(o=>o.q)), tPal=R.ls.reduce((a,o)=>a+(o.pal||0),0), tJa=R.ls.reduce((a,o)=>a+(o.jaPal||0),0);
  const dd=d=>{ const x=new Date(d+'T12:00:00'); return ['dom','seg','ter','qua','qui','sex','sáb'][x.getDay()]+' '+d.slice(8,10)+'/'+d.slice(5,7); };
  const pb=(v,t)=>`<button data-act="spv-per" data-v="${v}" aria-pressed="${S.sp.per===v}">${t}</button>`;
  const lin=(o,ix)=>`<div class="spv-rr"><span class="spv-pos">${ix+1}</span>${pfImg(o.c,o.d,60)}<div class="spv-rn"><b>${esc(o.c)}</b><span>${esc(String(o.d||'').replace(/^\S+\s+-\s+/,''))}</span><i class="spv-rb"><i style="width:${Math.max(3,Math.round(o.q/mx*100))}%">${o.ja?`<em style="width:${Math.min(100,Math.round(o.ja/o.q*100))}%"></em>`:''}</i></i>${varios?`<small>${dias.filter(d=>o.pd[d]).map(d=>dd(d).slice(0,3)+' '+spN(o.pd[d])).join(' · ')}</small>`:''}</div>
    <div class="spv-rv spv-rp"><b>${spN(o.q)}</b><small>${esc(String(o.un||'').toLowerCase())}${o.pal?'<span class="spv-rpp"> · '+spN(o.pal)+' pal.</span>':''}</small></div><div class="spv-rv spv-rj ${o.ja?(o.ja>=o.q?'tudo':'ok'):''}"><b>${o.ja?spN(o.ja):'0'}</b><small>já saiu${o.jaPal?' · '+spN(o.jaPal)+' pal.':''}</small></div><div class="spv-rv"><b class="spv-mutb">${o.pal?spN(o.pal):'—'}</b><small>paletes</small></div><div class="spv-rv"><b class="spv-mutb">${o.cam||'—'}</b><small>carga${o.cam===1?'':'s'}</small></div></div>`;
  return `<div class="spv-fs"><span>${R.nC} carga${R.nC===1?'':'s'} · ${varios?dd(dias[0])+' a '+dd(dias[dias.length-1]):dd(dias[0]||hojeStr())}${tPal?' · '+spN(tPal)+' paletes':''}${tJa?' · já saíram '+spN(tJa):''}${R.semIt?' · '+R.semIt+' sem itens lidos':''}</span>
      <div class="spv-seg">${pb('hoje','Hoje')}${pb('amanha','Amanhã')}${pb('prox','Próximos 5 dias')}</div></div>
    <div class="spv-busca"><input id="spv-q" type="search" placeholder="Pesquisar material (código ou nome)" value="${esc(S.sp.q||'')}" autocomplete="off" aria-label="Pesquisar material"></div>
    ${ls.length?`<div class="spv-rk">${ls.map(lin).join('')}</div>`:`<div class="cq-vz">${R.ls.length?'Nenhum produto com "'+esc(S.sp.q)+'".':'Nenhuma carga agendada neste período.'}</div>`}`; }
/* ---------- telas do posto, para o supervisor ---------- */
{ const _vp=vPosto; vPosto=function(){ if(!spOn()) return _vp.apply(this,arguments); const T=S.tt;
    if(T.fase==='pook'){ S.sp.lin=''; S.sp.flash={t:T.okTit||'Registrado',s:T.okTxt||'',ate:Date.now()+6000}; setTimeout(()=>{ try{ render(); }catch(e){} },6100); T.fase='espera'; T.hub=null; T.po=null; T.p=spPessoa(); }
    if(T.fase==='espera'||T.fase==='pomenu'||T.fase==='sem'||!T.fase||!T.p){ if(T.fase!=='espera') T.fase='espera'; const a=S.sp.aba;
      return spPagina(a==='ranchos'?spRanchos():a==='patio'?spPatio():a==='sai'?spSai():a==='conversa'&&typeof spConversa==='function'?spConversa():spLinhas()); }
    spGaranteP(); let h=_vp.apply(this,arguments); if(h&&(T.fase==='poap'||T.fase==='popm')) h=spKp(h,T.fase); if(h&&T.fase==='poini') h=h.replace(/(<input[^>]*id="ot-h")/,'$1 readonly inputmode="none"'); return h&&h.replace('<div class="cq po','<div class="cq po spv-in').replace('FOLHA BIPADA ✓ · ','').replace(/ \(Esc\)| \(Enter\)/g,''); }; }
/* 22/12 11h35 (foto do tablet: "não precisa da câmera por enquanto; não está cabendo na tela e tudo que eu aperto abre o teclado e não
   dá pra enxergar"): no tablet do supervisor a câmera não liga (o espaço dela some), nenhum campo recebe o foco sozinho e as quantidades
   são digitadas num teclado numérico da própria tela (os campos ficam inputmode="none": o teclado do Android não abre). */
{ const _cl=ttCamLiga; ttCamLiga=function(){ if(spOn()){ if(ttCam.stream) ttCamDesliga(); return Promise.resolve(); } return _cl.apply(this,arguments); }; }
{ const _co=poCamOff; poCamOff=function(){ return spOn()||_co.apply(this,arguments); }; }
{ const _pf=poFoco; poFoco=function(){ if(spOn()) return; return _pf.apply(this,arguments); }; }
/* o "teclado que abre em tudo": o campo invisível do coletor (#cr-cap, js/18) ganhava o foco a cada toque e o Android abria o teclado.
   No supervisor ele não existe (sem crachá/folha por enquanto); nos outros tablets fica com inputmode="none" (o coletor continua digitando nele). */
{ const _cc=crCapPoe; crCapPoe=function(){ if(spOn()){ const i=document.getElementById('cr-cap'); if(i){ i.blur(); i.remove(); } return; } const r=_cc.apply(this,arguments); const i=document.getElementById('cr-cap'); if(i&&i.getAttribute('inputmode')!=='none') i.setAttribute('inputmode','none'); return r; }; }
const SPKP_CAMPOS=['po-av','po-pmq','po-pp'];
function spKp(h,f){ const alvo=S.sp.kp&&h.includes('id="'+S.sp.kp+'"')?S.sp.kp:(f==='poap'?'po-av':'po-pmq'); if(!h.includes('id="'+alvo+'"')) return h; S.sp.kp=alvo;
  SPKP_CAMPOS.forEach(id=>{ h=h.replace(new RegExp('(<input id="'+id+'" class="po-in[^"]*)" inputmode="numeric"'),'$1'+(id===alvo?' spv-kpal':'')+'" inputmode="none" readonly data-spkp="'+id+'"'); });
  h=h.replace(/<small class="po-dica">[^<]*<\/small>/g,'');
  const k=['1','2','3','4','5','6','7','8','9','0','⌫','C'].map(x=>`<button type="button" data-act="spv-kp" data-k="${x}" class="${/\d/.test(x)?'':'f'}" aria-label="${x==='⌫'?'Apagar':x==='C'?'Limpar':x}">${x}</button>`).join('');
  const lb={'po-av':'avulsos','po-pmq':'quantidade','po-pp':'por palete'}[alvo];
  return h.replace('<div class="cq-rod">',`<div class="spv-kp" role="group" aria-label="Teclado numérico"><div class="spv-kpt">Digitando: <b>${lb}</b> · toque no campo para trocar</div><div class="spv-kpg">${k}</div></div><div class="cq-rod">`); }
document.addEventListener('click',ev=>{ if(!spOn()) return; const i=ev.target.closest&&ev.target.closest('[data-spkp]'); if(i){ S.sp.kp=i.dataset.spkp; render(); return; }
  const b=ev.target.closest&&ev.target.closest('[data-act="spv-kp"]'); if(!b) return; ev.preventDefault(); ev.stopImmediatePropagation();
  const el=document.getElementById(S.sp.kp||''); if(!el) return; const k=b.dataset.k, mx=+el.getAttribute('maxlength')||6; let v=String(el.value||'');
  v=k==='C'?'':k==='⌫'?v.slice(0,-1):(v==='0'?k:(v+k).slice(0,mx)); el.value=v; el.dispatchEvent(new Event('input',{bubbles:true})); if(S.tt) S.tt.ult=Date.now(); },true);
/* 22/12 13h21 ("quando eu arrasto a tela para baixo ela volta pra cima"): cada dado novo redesenha a tela; a posição da rolagem é guardada
   antes e devolvida depois, se continua na mesma tela/aba */
{ const _r=render; render=function(){ if(!(spOn()&&ttAtivo())) return _r.apply(this,arguments); const T=S.tt||{}, k=(T.fase||'')+'|'+(S.sp.aba||''), m=document.querySelector('.cq .cq-main'), st=m?m.scrollTop:0, wy=window.scrollY||0, de=document.scrollingElement?document.scrollingElement.scrollTop:0;
    const x=_r.apply(this,arguments); if(spRender.k===k){ const n=document.querySelector('.cq .cq-main'); if(n&&st) n.scrollTop=st; if(wy) window.scrollTo(0,wy); else if(de&&document.scrollingElement) document.scrollingElement.scrollTop=de; } spRender.k=k; return x; }; }
const spRender={k:''};
/* Voltar/Pronto: sempre para a tela inicial do supervisor (não tem folha nem menu do operador) */
{ const _pv=poVolta; poVolta=function(){ if(spOn()){ const T=S.tt; if(T.fase==='poch'||T.fase==='popar'||T.fase==='poap'||T.fase==='popm'||T.fase==='poesc'||T.fase==='pofolha'||T.fase==='pook'||T.fase==='poini'){ ttVoltar(); return; } } return _pv.apply(this,arguments); }; }
{ const _tv=ttVoltar; ttVoltar=function(){ const r=_tv.apply(this,arguments); if(spOn()){ S.tt.p=spPessoa(); S.tt.fase='espera'; render(); } return r; }; }
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act]'); if(!b||!spOn()||!ttAtivo()) return; const a=b.dataset.act, T=S.tt;
  if(a==='po-outra'){ ev.preventDefault(); ev.stopImmediatePropagation(); ttVoltar(); return; }
  if(!/^spv-/.test(a)) return; ev.preventDefault(); T.ult=Date.now();
  if(a==='spv-aba'){ S.sp.aba=b.dataset.v; T.msg=''; if(b.dataset.v==='linhas') S.sp.lin=''; if(b.dataset.v==='ranchos'&&S.dbo) S.dbo.dia=hojeStr(); render(); return; }
  if(a==='spv-pf'){ S.sp.pf=b.dataset.v; render(); return; }
  if(a==='spv-pg'){ S.sp.pg=b.dataset.v; render(); return; }
  if(a==='spv-troca'){ S.sp.troca=b.dataset.l||''; render(); if(S.sp.troca) setTimeout(()=>{ const x=document.querySelector('.spv-tr'); if(x) x.scrollIntoView({block:'start'}); },30); return; }
  if(a==='spv-trok'){ spTrocaOk(b.dataset.id); return; }
  if(a==='spv-lin'){ S.sp.lin=b.dataset.l||''; S.sp.aba='linhas'; T.msg=''; render(); try{ (document.querySelector('.cq .cq-main')||document.scrollingElement).scrollTop=0; }catch(e){} return; }
  if(a==='spv-p1'){ spMais1(b.dataset.l); return; }
  if(a==='spv-desfaz'){ spDesfaz(); return; }
  if(a==='spv-per'){ S.sp.per=b.dataset.v; render(); return; }
  if(['spv-ap','spv-par','spv-pm','spv-ch'].includes(a)){ spAcao(a,b.dataset.l); return; } },true);
document.addEventListener('input',ev=>{ const t=ev.target; if(!t||t.id!=='spv-q'||!spOn()) return; S.sp.q=t.value; S.tt.ult=Date.now(); const p=t.selectionStart; render(); const n=document.getElementById('spv-q'); if(n){ n.focus(); try{ n.setSelectionRange(p,p); }catch(e){} } });
/* o tablet do supervisor não volta sozinho para o início com o caminhão no meio de um registro em 1 min: 5 min */
{ const _vt=vTotem; vTotem=function(){ const h=_vt.apply(this,arguments); if(spOn()) S.tt.ocioso=5*60000; return h; }; }
/* os dados do diário (pátio e o que sai) começam a carregar já ao abrir */
setInterval(()=>{ if(spOn()&&ttAtivo()&&window.Painel){ if(Painel.bordoSup) Painel.bordoSup.iniciar(); if(Painel.agCfgPal) Painel.agCfgPal(); } },3000);
/* 22/12 14h03 ("a quantidade em paletes faz falta aqui"): os paletes vêm do cadastro de itens (Palete por item) e o tablet só lia um item
   por vez (a foto/ordem aberta). O supervisor lê o cadastro inteiro uma vez (e de novo a cada hora), sem ficar ouvindo. */
let spItLido=0;
function spItens(){ if(!S.db||Date.now()-spItLido<36e5) return; spItLido=Date.now();
  S.db.collection('itens').limit(1000).get().then(q=>{ const xs=(q.docs||[]).map(d=>Object.assign({_id:d.id},d.data())), ids=new Set(xs.map(x=>x._id));
    S.itens=xs.concat((S.itens||[]).filter(x=>!ids.has(x._id))); Object.keys(spCache).forEach(k=>delete spCache[k]); render(); }).catch(e=>{ spItLido=0; console.warn('[supervisor] itens',e); }); }
setInterval(()=>{ if(spOn()&&ttAtivo()) spItens(); },3000);
document.head.insertAdjacentHTML('beforeend',`<style>
.spv .cq-main{display:flex;flex-direction:column;gap:14px}
.spv-abas{display:flex;gap:8px;flex-wrap:wrap}.spv-abas button{font-family:inherit;font-weight:700;font-size:19px;line-height:1.1;padding:12px 22px;border-radius:12px;border:2px solid var(--cq-ln,#d6dde3);background:var(--cq-card,#fff);color:inherit;cursor:pointer;min-height:56px}
.spv-abas button[aria-current]{background:#0f2b3d;color:#fff;border-color:#0f2b3d}.spv-bdg{font-size:13px;font-weight:700;margin-left:6px;padding:2px 8px;border-radius:99px;background:#e6edf2;color:#33506a}.spv-bdg.crit{background:#fde3e3;color:#a32d2d}
.spv-lns{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:14px}
.spv-ln{border:2px solid var(--cq-ln,#d6dde3);border-radius:16px;padding:14px 16px;background:var(--cq-card,#fff);display:flex;flex-direction:column;gap:8px}
.spv-ln.crit{border-color:#e24b4a;background:#fff6f6}.spv-ln.warn{border-color:#ef9f27}.spv-ln.ok{border-color:#9fd5b7}.spv-ln.arr{border-color:#378add}
.spv-ln header{display:flex;justify-content:space-between;align-items:center;gap:8px}.spv-ln h2{margin:0;font-size:24px}
.spv-st{font-weight:800;font-size:14px;padding:4px 10px;border-radius:99px;background:#eef2f5;color:#4a5b68}.spv-st.ok{background:#e1f5ee;color:#085041}.spv-st.crit{background:#e24b4a;color:#fff}.spv-st.warn{background:#faeeda;color:#633806}.spv-st.arr{background:#e6f1fb;color:#0c447c}
.spv-op{font-size:16px;font-weight:600}.spv-mut{color:#7a8894;font-weight:500}
.spv-bar{height:10px;border-radius:6px;background:#e6ebef;overflow:hidden}.spv-bar i{display:block;height:100%;background:#1d9e75}.spv-ln.crit .spv-bar i{background:#e24b4a}.spv-ln.warn .spv-bar i{background:#ef9f27}
.spv-q{font-size:16px}.spv-q small{color:#7a8894;margin-left:6px}
.spv-al{font-size:14px;font-weight:700;padding:6px 10px;border-radius:10px}.spv-al.warn{background:#faeeda;color:#633806}.spv-al.crit{background:#fcebeb;color:#791f1f}.spv-al.info{background:#e6f1fb;color:#0c447c;font-weight:600}
.spv-bts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px}
.spv-bt{display:flex;align-items:center;justify-content:center;gap:8px;min-height:58px;border-radius:12px;border:2px solid transparent;font-family:inherit;font-weight:800;font-size:18px;line-height:1;cursor:pointer;color:#fff}
.spv-bt b{font-size:20px}.spv-bt.ok{background:#1d7a5c}.spv-bt.crit{background:#c0392b}.spv-bt.pri{background:#185fa5}.spv-bt.warn{background:#fff;color:#854f0b;border-color:#ef9f27}
.spv-bt:active{transform:scale(.98)}
.spv-fs{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;font-size:17px}.spv-fs .crit,.spv-rk .crit{color:#a32d2d}
.spv-seg{display:flex;gap:6px;flex-wrap:wrap}.spv-seg button{font-family:inherit;font-weight:700;font-size:16px;line-height:1;padding:12px 16px;border-radius:10px;border:2px solid var(--cq-ln,#d6dde3);background:var(--cq-card,#fff);color:inherit;cursor:pointer;min-height:48px}.spv-seg button[aria-pressed="true"]{background:#0f2b3d;color:#fff;border-color:#0f2b3d}
.spv-cams{display:flex;flex-direction:column;gap:14px}
.spv-cam{border:2px solid var(--cq-ln,#d6dde3);border-radius:16px;background:var(--cq-card,#fff);padding:14px 16px}.spv-cam.falta{border-color:#e24b4a}
.spv-cam header{display:grid;grid-template-columns:auto minmax(0,1fr) minmax(0,1.4fr) auto;gap:14px;align-items:center}
.spv-nº{font-family:inherit;font-weight:800;font-size:26px;line-height:1;background:#0f2b3d;color:#fff;border-radius:12px;min-width:52px;height:52px;display:flex;align-items:center;justify-content:center}
.spv-cam h2{margin:0;font-size:22px}.spv-cam header small{display:block;color:#5e6e7a;font-size:14px;margin-top:2px}.spv-cli b{font-size:17px}
.spv-tp{text-align:right}.spv-tp b{font-size:24px}.spv-tp.warn b{color:#b26a00}.spv-tp.crit b{color:#c0392b}
.spv-ets{display:flex;gap:8px;margin:10px 0}.spv-et{font-size:14px;font-weight:700;padding:5px 12px;border-radius:99px;background:#eef2f5;color:#7a8894}.spv-et.on{background:#e1f5ee;color:#085041}
.spv-its,.spv-rk{width:100%;border-collapse:collapse;font-size:16px}.spv-its th,.spv-rk th{text-align:left;font-size:13px;color:#5e6e7a;font-weight:700;padding:6px 8px;border-bottom:2px solid #e3e8ec}
.spv-its td,.spv-rk td{padding:9px 8px;border-bottom:1px solid #edf1f4;vertical-align:middle}.spv-its td span,.spv-rk td>span{display:block;font-size:13px;color:#5e6e7a}.spv-its .n,.spv-rk .n{text-align:right;white-space:nowrap}
.spv-its tr.crit td{background:#fff3f3}.spv-its tr.warn td{background:#fff9ef}
.spv-sit{display:inline-block;font-size:14px;font-weight:800;padding:5px 10px;border-radius:10px}.spv-sit.ok{background:#e1f5ee;color:#085041}.spv-sit.warn{background:#faeeda;color:#633806}.spv-sit.crit{background:#e24b4a;color:#fff}.spv-sit.mut{background:#eef2f5;color:#5e6e7a}
.spv-busca input{width:100%;font-size:18px;padding:12px 14px;border-radius:12px;border:2px solid var(--cq-ln,#d6dde3);background:var(--cq-card,#fff);color:inherit}
.spv-rk td{position:relative}.spv-rk .spv-rb{position:absolute;left:8px;bottom:3px;height:4px;border-radius:2px;background:#9fe1cb}.spv-rk tr.crit .spv-rb{background:#f09595}.spv-rk td small{display:block;font-size:12px;color:#5e6e7a;font-weight:500}.spv-rk .ok{color:#0f6e56;font-weight:700}
.spv-nota{font-size:13px;color:#5e6e7a;margin:0}
.spv-rod{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;font-size:14px;color:#5e6e7a;margin-top:auto}.spv-rbs{display:flex;gap:8px;flex-wrap:wrap}
.cq.esc .spv-ln,.cq.esc .spv-cam,.cq.esc .spv-abas button,.cq.esc .spv-seg button,.cq.esc .spv-busca input{background:#162633;border-color:#2b4152;color:#e8eef2}.cq.esc .spv-ln.crit{background:#3a1c1c}
.cq.esc .spv-its td,.cq.esc .spv-rk td{border-color:#2b4152}.cq.esc .spv-its tr.crit td{background:#3a1c1c}.cq.esc .spv-its tr.warn td{background:#3a2e17}
@media (max-width:900px){.spv-cam header{grid-template-columns:auto 1fr}.spv-cli,.spv-tp{grid-column:1/-1;text-align:left}}

.spv-ft{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;flex-shrink:0;border-radius:14px;overflow:hidden;background:#fff;border:1px solid #e3e8ec}
.spv-ft img{width:100%;height:100%;object-fit:contain}.spv-ft.vz{border:0;gap:2px}.spv-ft.vz svg{width:46%;height:46%;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linejoin:round}.spv-ft.vz b{font-size:10px;letter-spacing:.04em;opacity:.85}
.spv-its{display:flex;flex-direction:column;gap:8px}
.spv-it{display:grid;grid-template-columns:auto minmax(0,1fr) 110px 110px;gap:14px;align-items:center;padding:8px 12px 8px 8px;border-radius:14px;background:#f7f9fa;border:1px solid #edf1f4}
.spv-it.crit{background:#fff4f3;border-color:#f6c9c5}.spv-it.warn{background:#fffaf0;border-color:#f3dfb6}
.spv-itn b{font-size:15px;letter-spacing:.02em;color:#5e6e7a;display:block}.spv-itn span{font-size:18px;font-weight:700;line-height:1.2}
.spv-itq{text-align:right}.spv-itq b{font-size:28px;line-height:1}.spv-itq small{display:block;font-size:13px;color:#5e6e7a;margin-top:3px}
.spv-sit{justify-self:end;text-align:center}
.spv-rk{display:flex;flex-direction:column;gap:8px}
.spv-rr{display:grid;grid-template-columns:34px auto minmax(0,1fr) 130px 110px 100px;gap:14px;align-items:center;padding:10px 14px 10px 10px;border-radius:16px;background:var(--cq-card,#fff);border:1px solid #e3e8ec}
.spv-rr.crit{border-color:#f0a8a2;background:#fffafa}
.spv-pos{font-size:18px;font-weight:800;color:#9aa8b3;text-align:center}
.spv-rn b{display:block;font-size:14px;color:#5e6e7a;letter-spacing:.02em}.spv-rn span{display:block;font-size:18px;font-weight:700;line-height:1.2}.spv-rn small{display:block;font-size:13px;color:#5e6e7a;margin-top:4px}
.spv-rb{display:block;height:6px;border-radius:4px;background:#eef2f5;margin-top:7px;overflow:hidden}.spv-rb>i{display:block;height:100%;border-radius:4px;background:#1d9e75}.spv-rr.crit .spv-rb>i{background:#e24b4a}
.spv-rv{text-align:right}.spv-rv b{display:block;font-size:26px;line-height:1}.spv-rv small{display:block;font-size:12px;color:#5e6e7a;margin-top:4px}
.spv-rv .crit{color:#c0392b}.spv-rv .ok{color:#0f6e56}.spv-mutb{color:#33424e}
.spv-cam{box-shadow:0 1px 2px rgba(15,43,61,.06),0 6px 18px rgba(15,43,61,.06)}.spv-ln{box-shadow:0 1px 2px rgba(15,43,61,.05),0 4px 14px rgba(15,43,61,.05)}
.cq.esc .spv-it{background:#1b2d3b;border-color:#2b4152}.cq.esc .spv-it.crit{background:#3a1c1c}.cq.esc .spv-it.warn{background:#3a2e17}.cq.esc .spv-rr{background:#162633;border-color:#2b4152}.cq.esc .spv-mutb{color:#e8eef2}.cq.esc .spv-ft{border-color:#2b4152}
@media (max-width:1000px){.spv-rr{grid-template-columns:auto minmax(0,1fr) auto;}.spv-pos{display:none}.spv-rr .spv-rv:not(.spv-rp){display:none}.spv-it{grid-template-columns:auto minmax(0,1fr) auto}.spv-sit{grid-column:2/-1;justify-self:start}}

.spv-kp{border:2px solid var(--cq-ln,#d6dde3);border-radius:16px;padding:10px 12px;background:var(--cq-card,#fff);width:100%;box-sizing:border-box;flex-shrink:0}
.spv-kpt{font-size:14px;color:#5e6e7a;margin-bottom:6px}.spv-kpg{display:grid;grid-template-columns:repeat(6,1fr);gap:8px}
.spv-kpg button{min-height:52px;border-radius:12px;border:2px solid #d6dde3;background:#f7f9fa;font-family:inherit;font-weight:800;font-size:26px;color:inherit;cursor:pointer}.spv-kpg button.f{font-size:20px;background:#eef2f5}.spv-kpg button:active{transform:scale(.97);background:#e1f5ee}
.spv-in .po-in[readonly]{caret-color:transparent;cursor:pointer}.spv-in .po-in.spv-kpal{outline:3px solid #1d9e75;outline-offset:2px}
.spv-in .po-box{padding:12px 16px}.spv-in .po-in{font-size:34px;height:64px}.spv-in .po-pal button{width:56px;height:56px}.spv-in .cq-h{margin:0;font-size:20px}
.spv-mon .mdsair,.spv-mon .mdclock,.spv-mon .mdlogo{display:none!important}
.spv .cq-main,.spv-in .cq-main{max-width:100%;box-sizing:border-box;overflow-y:auto}.spv-in .cq-main>*{flex:none!important}
@media (max-width:1100px){.spv-lns{grid-template-columns:repeat(auto-fill,minmax(290px,1fr))}.spv-ln h2{font-size:21px}.spv-bt{min-height:52px;font-size:16px}}
.cq.esc .spv-kp{background:#162633;border-color:#2b4152}.cq.esc .spv-kpg button{background:#1b2d3b;border-color:#2b4152}

.spv-trb{align-self:flex-start;background:transparent;border:0;padding:2px 0;font-family:inherit;font-size:14px;font-weight:700;color:#185fa5;text-decoration:underline;cursor:pointer}
.spv-tr{border:2px solid #185fa5;border-radius:16px;background:var(--cq-card,#fff);padding:14px 16px;display:flex;flex-direction:column;gap:10px}.spv-tr header{display:flex;justify-content:space-between;align-items:center}.spv-tr h2{margin:0;font-size:22px}
.spv-trx{border:0;background:#eef2f5;border-radius:10px;width:48px;height:48px;font-size:28px;cursor:pointer;color:inherit}
.spv-trl{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}
.spv-tro{display:flex;flex-direction:column;align-items:flex-start;gap:3px;text-align:left;font-family:inherit;color:inherit;border:2px solid #d6dde3;border-radius:14px;padding:12px 14px;background:#f7f9fa;cursor:pointer;min-height:70px}.spv-tro b{font-size:18px}.spv-tro span{font-size:15px;font-weight:600}.spv-tro small{font-size:13px;color:#5e6e7a}
.spv-tro.on{border-color:#1d9e75;background:#e1f5ee}.spv-tro:active{transform:scale(.99)}
.cq.esc .spv-tr,.cq.esc .spv-tro{background:#162633;border-color:#2b4152}.cq.esc .spv-tro.on{background:#0f3a2c}

/* ---- 22/12 visual ---- */
.spv .cq-main{gap:16px}
.spv-abas{gap:6px;padding:5px;background:#e9eef2;border-radius:16px;align-self:flex-start}.spv-abas button{border:0;background:transparent;min-height:50px;font-size:18px;padding:10px 20px}.spv-abas button[aria-current]{background:#0f2b3d;color:#fff;box-shadow:0 2px 6px rgba(15,43,61,.25)}
.spv-rs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.spv-rs>div{background:var(--cq-card,#fff);border-radius:16px;padding:12px 18px;box-shadow:0 1px 2px rgba(15,43,61,.06)}.spv-rs b{display:block;font-size:32px;line-height:1.05}.spv-rs span{font-size:14px;color:#5e6e7a;font-weight:600}.spv-rs em{font-style:normal;color:#b26a00}.spv-rs .crit b{color:#c0392b}
.spv-ag{background:#fff;border-radius:18px;padding:12px 14px;border:2px solid #f0c9a0;box-shadow:0 1px 2px rgba(15,43,61,.06)}.spv-ag.ok{border-color:#9fd5b7;background:#f3fbf7}.spv-ag h2{margin:0 0 8px;font-size:15px;letter-spacing:.06em;text-transform:uppercase;color:#7a5418}.spv-ag.ok h2{color:#0f6e56}.spv-ag p{margin:0;color:#0f6e56;font-weight:600}
.spv-agl{display:flex;gap:10px;overflow-x:auto;padding-bottom:2px;scrollbar-width:thin}.spv-agi{flex:0 0 auto;max-width:330px;text-align:left;font-family:inherit;color:inherit;border:0;border-left:6px solid;border-radius:12px;padding:10px 14px;cursor:pointer;background:#f7f9fa}
.spv-agi b{display:block;font-size:16px}.spv-agi span{display:block;font-size:13px;color:#5e6e7a;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.spv-agi.crit{border-color:#e24b4a;background:#fff3f2}.spv-agi.warn{border-color:#ef9f27;background:#fffaf0}.spv-agi.info{border-color:#378add;background:#f1f7fd}.spv-agm{align-self:center;font-weight:800;color:#5e6e7a;padding:0 8px}
.spv-lns{grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px}
.spv-ln{border:0;border-top:6px solid #c8d2da;border-radius:18px;padding:0;gap:0;overflow:hidden;box-shadow:0 1px 2px rgba(15,43,61,.06),0 6px 16px rgba(15,43,61,.06)}
.spv-ln.ok{border-top-color:#1d9e75}.spv-ln.crit{border-top-color:#e24b4a;background:#fff}.spv-ln.warn{border-top-color:#ef9f27}.spv-ln.arr{border-top-color:#378add}
.spv-lnab{display:flex;flex-direction:column;gap:8px;padding:14px 16px 10px;cursor:pointer}.spv-lnab:active{background:#f4f7f9}
.spv-ln h2{font-size:22px}.spv-op{font-size:15px;font-weight:500;color:#33424e;line-height:1.3}.spv-op b{color:#0f2b3d;font-weight:800;margin-right:4px}
.spv-bar{height:12px;display:flex}.spv-bar i{flex:none}.spv-bar i.pd{background:repeating-linear-gradient(45deg,#9fe1cb 0 6px,#c8eee0 6px 12px)!important}.spv-q em{font-style:normal;color:#b26a00;font-size:14px}
.spv-bts2{display:grid;grid-template-columns:1.4fr 1fr;gap:8px;padding:0 12px 12px}
.spv-bt{flex-direction:column;gap:2px;min-height:62px;border-radius:14px}.spv-bt b{font-size:19px}.spv-bt small{font-size:13px;font-weight:600;opacity:.85}.spv-bt.vt{background:#1d7a5c}.spv-bt.ok2{background:#fff;color:#1d7a5c;border-color:#1d7a5c}.spv-bt[disabled]{opacity:.4}
.spv-ok{display:flex;justify-content:space-between;align-items:center;gap:12px;background:#0f6e56;color:#fff;border-radius:16px;padding:12px 16px;box-shadow:0 6px 18px rgba(15,110,86,.25)}.spv-ok b{display:block;font-size:19px}.spv-ok span{font-size:14px;opacity:.9}.spv-ok button{font-family:inherit;font-weight:800;font-size:17px;border:2px solid #fff;background:transparent;color:#fff;border-radius:12px;padding:10px 18px;cursor:pointer;min-height:50px}
.spv-dt{display:flex;flex-direction:column;gap:14px}.spv-dth{display:flex;align-items:center;gap:14px;flex-wrap:wrap}.spv-dth h2{margin:0;font-size:30px}
.spv-volta{font-family:inherit;font-weight:800;font-size:17px;border:0;background:#e9eef2;color:#0f2b3d;border-radius:12px;padding:12px 16px;cursor:pointer;min-height:50px}
.spv-dtc{background:var(--cq-card,#fff);border-radius:18px;padding:14px 18px;box-shadow:0 1px 2px rgba(15,43,61,.06);display:flex;flex-direction:column;gap:8px}.spv-dtc>small{font-size:13px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#5e6e7a}.spv-dtc h3{margin:0;font-size:22px}.spv-dtc p{margin:0;color:#5e6e7a;font-size:14px}
.spv-dtb{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}.spv-dtb .spv-bt{min-height:78px}
.spv-dtg{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px}
.spv-li{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid #edf1f4;font-size:15px}.spv-li:last-child{border-bottom:0}.spv-li span{color:#33424e;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.spv-li em{font-style:normal;font-size:12.5px;font-weight:800;padding:3px 9px;border-radius:99px;background:#eef2f5;color:#5e6e7a}.spv-li em.pd{background:#faeeda;color:#633806}.spv-li em.ok{background:#e1f5ee;color:#085041}.spv-li em.x{background:#fcebeb;color:#791f1f}
.cq.esc .spv-rs>div,.cq.esc .spv-ag,.cq.esc .spv-dtc{background:#162633}.cq.esc .spv-agi{background:#1b2d3b}.cq.esc .spv-abas{background:#0f1d28}.cq.esc .spv-op,.cq.esc .spv-li span{color:#cfd9e0}.cq.esc .spv-lnab:active{background:#1b2d3b}
@media (max-width:900px){.spv-rs b{font-size:26px}.spv-bts2{grid-template-columns:1fr 1fr}}

/* ---- 22/12 13h38 casca de tablet ---- */
.cq.spv{--spv-r:18px}
.spv .cq-cab{height:64px;border-bottom-width:4px;padding:0 20px;gap:14px}.spv .cq-logo{height:30px}.spv .cq-tt{font-size:20px;font-weight:700}.spv .cq-clk{font-size:30px}.spv .cq-pe small{display:none}.spv .cq-pe{padding:5px 14px 5px 5px}.spv .cq-pe>span{width:34px;height:34px;font-size:16px}
.spv-hbt{display:flex;gap:6px}.spv-ib{display:inline-flex;align-items:center;gap:6px;height:46px;min-width:46px;justify-content:center;border:1px solid var(--linha);background:var(--card);color:var(--tx);border-radius:12px;cursor:pointer;font-family:inherit;font-weight:700;font-size:15px;padding:0 10px}.spv-ib svg{width:22px;height:22px}.spv-ib.sair{padding:0 14px}
.spv .cq-main{padding:16px 20px 18px;gap:14px;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
.spv .spv-rod{display:none}
nav.spv-abas{flex:none;display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;padding:6px 12px calc(6px + env(safe-area-inset-bottom));margin:0;background:var(--card);border-top:1px solid var(--linha);border-radius:0;box-shadow:0 -4px 16px rgba(20,63,84,.06);align-self:stretch}
nav.spv-abas button{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:62px;padding:6px 4px;border:0;border-radius:14px;background:transparent;color:var(--tx2);font-size:14px;font-weight:700;box-shadow:none}
nav.spv-abas button svg{width:26px;height:26px}nav.spv-abas button[aria-current]{background:color-mix(in srgb,var(--pri) 12%,transparent);color:var(--pri);box-shadow:none}
nav.spv-abas .spv-bdg{position:absolute;top:4px;left:calc(50% + 8px);margin:0;min-width:22px;text-align:center;padding:2px 6px;font-size:12px;background:var(--pri);color:var(--prifg)}nav.spv-abas .spv-bdg.crit{background:#e24b4a;color:#fff}
.spv-toast{position:absolute;left:50%;transform:translateX(-50%);bottom:92px;width:min(640px,calc(100% - 40px));z-index:5;pointer-events:none}.spv-toast>*{pointer-events:auto;animation:spvUp .22s ease-out}
@keyframes spvUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
.spv-hero{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:14px;align-items:stretch}
.spv-hero .spv-rs{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.spv-hero .spv-rs>div{display:flex;flex-direction:column;justify-content:center;padding:12px 14px}
.spv-rs>div,.spv-ag,.spv-dtc,.spv-ln{background:var(--card)}.spv-rs b{color:var(--tx)}.spv-rs span,.spv-dtc p,.spv-dtc>small{color:var(--tx2)}
.spv-ag{border-width:0;border-left:6px solid #ef9f27;padding:12px 14px;display:flex;flex-direction:column;justify-content:center;min-width:0}.spv-ag.ok{border-left-color:#1d9e75;background:var(--card)}
.spv-ag h2{font-size:13px}.spv-agi{padding:9px 13px}.spv-agi b{font-size:15px}
.spv-lns{grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:14px}
.spv-ln{display:flex;flex-direction:column}.spv-lnab{flex:1}.spv-ln.crit{background:var(--card)}
.spv-ln h2,.spv-dth h2,.spv-dtc h3{color:var(--tx)}.spv-op{color:var(--tx2)}.spv-op b{color:var(--tx)}
.spv-volta{background:var(--card);color:var(--tx);border:1px solid var(--linha)}
.spv-li{border-bottom-color:var(--linha)}.spv-li span{color:var(--tx2)}
.cq.esc .spv-agi{background:#1b2730}.cq.esc .spv-agi.crit{background:#32201f}.cq.esc .spv-agi.warn{background:#2e2717}.cq.esc .spv-agi.info{background:#17263a}.cq.esc .spv-agi span{color:var(--tx2)}
.cq.esc .spv-lnab:active{background:#1b2730}.cq.esc nav.spv-abas{box-shadow:none}
@media (orientation:portrait),(max-width:960px){.spv-hero{grid-template-columns:1fr}.spv-lns{grid-template-columns:repeat(2,minmax(0,1fr))}.spv .cq-tt{display:none}.spv-dtb{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:620px){.spv-lns{grid-template-columns:1fr}.spv-ib.sair span{display:none}}

.spv-lns{grid-template-columns:repeat(auto-fit,minmax(290px,1fr))}
.spv-ln header{flex-wrap:nowrap}.spv-ln h2{white-space:nowrap;font-size:24px}.spv-st{white-space:nowrap}
.spv-lnab{gap:10px;padding:16px 18px 12px}.spv-op{font-size:16px}.spv-q{font-size:17px}.spv-bts2 .spv-bt{min-height:68px}
.spv-hero .spv-rs b{font-size:34px}
.cq.esc nav.spv-abas button{background:transparent;border:0;color:var(--tx2)}.cq.esc nav.spv-abas button[aria-current]{background:#1d3446;color:#8fc1e8}
.cq.esc .spv-ln{border-top:6px solid #3a4b58}.cq.esc .spv-ln.ok{border-top-color:#1d9e75}.cq.esc .spv-ln.crit{border-top-color:#e24b4a;background:#2a1a1a}.cq.esc .spv-ln.warn{border-top-color:#ef9f27}.cq.esc .spv-ln.arr{border-top-color:#378add}
.cq.esc .spv-bar{background:#2a363e}.cq.esc .spv-al.crit{background:#4a2522;color:#f6c0ba}.cq.esc .spv-al.warn{background:#3d2f14;color:#f3d39a}.cq.esc .spv-al.info{background:#17304a;color:#b5d4f4}
.cq.esc .spv-st.ok{background:#173d30;color:#9fe1cb}
@media (orientation:portrait),(max-width:960px){.spv-lns{grid-template-columns:repeat(auto-fit,minmax(330px,1fr))}}

.spv-in .cq-cab{height:64px;border-bottom-width:4px;padding:0 20px;gap:14px}.spv-in .cq-logo{height:30px}.spv-in .cq-tt{font-size:20px;font-weight:700}.spv-in .cq-clk{font-size:30px}.spv-in .cq-pe small{display:none}.spv-in .cq-pe{padding:5px 14px 5px 5px}.spv-in .cq-pe>span{width:34px;height:34px;font-size:16px}
.spv-in .cq-main{padding:14px 20px 16px;gap:12px}

.spv-in .po-box{padding:12px 16px!important;justify-content:flex-start!important}.spv-in .po-pal b{font-size:52px!important;line-height:1}.spv-in .po-pal button{width:48px!important;height:48px!important}.spv-in .cq-h{font-size:20px!important;margin:0!important}.spv-in .po-pph small{display:none}
.spv-in .po-in{height:58px!important;font-size:28px!important}.spv-in .po-pal{margin-top:auto}

.spv-rr{grid-template-columns:34px auto minmax(0,1fr) 130px 120px 100px 90px}
.spv-rj b{color:#8a99a4}.spv-rj.ok b{color:#1d7a5c}.spv-rj.tudo b{color:#1d7a5c}.spv-rj.tudo small::after{content:' ✓'}
.spv-rb>i{position:relative;overflow:hidden}.spv-rr .spv-rb>i{background:#9cc4ea}.spv-rb>i>em{position:absolute;left:0;top:0;bottom:0;background:#1d9e75}
@media (max-width:1000px){.spv-rr{grid-template-columns:auto minmax(0,1fr) auto auto}.spv-rr .spv-rv.spv-rj{display:flex}}
.spv-rpp{display:none}@media (max-width:1000px){.spv-rpp{display:inline}}

.spv-fsb{display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end}.spv-mts{margin:0;color:var(--tx2);font-size:15px}
.spv-mt{background:var(--card,#fff);border-radius:16px;padding:10px;box-shadow:0 1px 2px rgba(15,43,61,.06),0 6px 18px rgba(15,43,61,.06);display:flex;flex-direction:column;gap:8px}
.spv-mt .spv-it{background:transparent;border:0}.spv-mtc{display:flex;flex-wrap:wrap;gap:8px;padding:0 8px 4px}
.spv-mtz{font-size:14.5px;padding:7px 12px;border-radius:10px;background:#eef3f7;color:var(--tx)}.spv-mtz em{font-style:normal;font-weight:700}.spv-mtz.ok{background:#e1f5ee;color:#085041}
.cq.esc .spv-mtz{background:#1b2730}.cq.esc .spv-mtz.ok{background:#173d30;color:#9fe1cb}
</style>`);

/* 22/12: no tablet não tem teclado físico — tira "(Enter)"/"(Esc)" também dos botões que o posto reescreve ao digitar */
function spLimpaBt(){ if(!(S.tt&&S.tt.p&&S.tt.p.sup)&&!document.querySelector('.cq.spv-in')) return; document.querySelectorAll('.cq.spv-in .cq-rod button b,.cq.spv-in .cq-rod button').forEach(b=>{ if(b.children.length&&b.tagName!=='B') return; const t=b.textContent, n=t.replace(/ \((Enter|Esc)\)/g,''); if(n!==t) b.textContent=n; }); }
if(typeof poAtualiza==='function'){ const _pa=poAtualiza; poAtualiza=function(){ const r=_pa.apply(this,arguments); spLimpaBt(); setTimeout(spLimpaBt,30); return r; }; }
/* ===FIM SUPERVISOR=== */
