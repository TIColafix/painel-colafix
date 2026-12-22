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
{ const _tl=ttLinhas; ttLinhas=function(){ if(spOn()){ const t=linhasOrd(); if(t.length) return t; } return _tl.apply(this,arguments); }; }
S.sp={aba:'linhas',pf:'todos',per:'hoje',q:''};
function spPessoa(){ const n=(S.nomes&&S.nomes[S.uid])||(S.acs&&S.acs.doc&&S.acs.doc.nome)||'Supervisor'; return {nome:/supervis/i.test(n)?n:n+' · supervisor',papel:'operador',semCracha:true,linha:'*',sup:true}; }
function spGaranteP(){ const T=S.tt; if(!T.p) T.p=spPessoa(); T.ult=Date.now(); return T.p; }
const spN=x=>Number(x||0).toLocaleString('pt-BR',{maximumFractionDigits:1});
const spHm=iso=>{ if(!iso) return ''; const d=new Date(iso); return isNaN(d)?'':pad(d.getHours())+':'+pad(d.getMinutes()); };
const spAbas=[['linhas','Linhas'],['ranchos','Ranchos'],['patio','Pátio agora'],['sai','Sai hoje']];
/* 21/12 16h56 ("tudo nesse login tem que ser rápido e fluido; não precisa por enquanto pegar o saldo"): sem estoque/produzir; as contas do
   pátio e do que sai são guardadas por 4 s (o desenho da tela acontece a cada dado novo e não refaz a conta toda vez) */
const spCache={}; function spMemo(k,fn){ const c=spCache[k], ag=Date.now(); if(c&&ag-c.t<4000) return c.v; const v=fn(); spCache[k]={t:ag,v}; return v; }
function spPagina(corpo){ const T=S.tt; spGaranteP();
  const ab=`<nav class="spv-abas" aria-label="Telas do supervisor">${spAbas.map(([k,t])=>`<button data-act="spv-aba" data-v="${k}" ${S.sp.aba===k?'aria-current="page"':''}>${t}${k==='patio'?spBadgePatio():k==='conversa'&&typeof scBadge==='function'?scBadge():''}</button>`).join('')}</nav>`;
  return poPagina('Supervisor de produção',`${ab}${poMsg()}${corpo}<div class="spv-rod"><span>Registra no nome de <b>${esc(T.p.nome)}</b></span><span class="spv-rbs"><button class="cq-sec" data-act="cq-tema">${cqEsc()?'Tela clara':'Tela escura'}</button><button class="cq-sec" data-act="cq-cheia">${document.fullscreenElement?'Sair da tela cheia':'Tela cheia'}</button><button class="cq-sec" data-act="po-sair">Sair</button></span></div>`).replace('<div class="cq po','<div class="cq po spv'); }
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
function spLinhas(){ const L=linhasOrd();
  const cards=L.map(l=>{ const e=poEstLinha(l), o=spRodando(l), par=poParAberta(l); let pr='', al='', ord=2;
    if(o){ const tot=+o.total||0, ent=entregueDe(o), pc=tot>0?Math.min(100,Math.round(ent/tot*100)):0, un=ttUn(o), ua=spUltAp(o), sem=ua?Date.now()-new Date(ua).getTime():null;
      pr=`<div class="spv-bar"><i style="width:${pc}%"></i></div><div class="spv-q"><b>${fQ(ent)}</b> de ${fQ(tot)} ${esc(un)} <small>${pc}%</small></div>`;
      if(!par&&sem!=null&&sem>2*36e5) al=`<div class="spv-al warn">Sem apontar há ${ltvMin(sem)} · último às ${spHm(ua)}</div>`;
      else if(!par&&!ua&&o.inicio&&Date.now()-new Date(o.inicio).getTime()>2*36e5) al='<div class="spv-al warn">Nenhum apontamento nesta ordem ainda</div>';
      ord=par?0:al?1:2; }
    else ord=par?0:3;
    const c=par?'crit':e.c==='arr'?'arr':al?'warn':o?'ok':'';
    const prod=o?`<div class="spv-op">Ordem ${esc(o.num)} · ${esc(String(o.produto||'').replace(/^\S+\s+-\s+/,''))}</div>`:'<div class="spv-op spv-mut">Sem ordem programada agora</div>';
    const bt=(a,cls,ic,t)=>`<button class="spv-bt ${cls}" data-act="${a}" data-l="${esc(l)}">${ic}<span>${t}</span></button>`;
    return {ord,l,h:`<section class="spv-ln ${c}"><header><h2>${esc(l)}</h2><span class="spv-st ${c}">${esc(par?(Date.now()-new Date(par.inicio)>20*36e5?'Parada desde '+new Date(par.inicio).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}):'Parada há '+ltvMin(Date.now()-new Date(par.inicio))):e.c==='arr'?'Sendo arrumada':o?'Produzindo':'Sem ordem')}</span></header>
      ${prod}${pr}${par?`<div class="spv-al crit">${esc(par.motivo==='A definir'?'Motivo a definir':par.motivo)} · desde ${Date.now()-new Date(par.inicio)>20*36e5?new Date(par.inicio).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})+' ':''}${hora(par.inicio)}${Date.now()-new Date(par.inicio)>20*36e5?' · se a linha já voltou, toque em Voltou':''}</div>`:''}${al}${e.ch?`<div class="spv-al info">${esc(e.ch)}</div>`:''}
      <button type="button" class="spv-trb" data-act="spv-troca" data-l="${esc(l)}">${o?'Não é esta? Trocar ordem':'Escolher a ordem que está rodando'}</button><div class="spv-bts">${bt('spv-ap','ok','<b>+</b>','Apontar')}${par?bt('spv-par','ok','<b>▶</b>','Voltou'):bt('spv-par','crit','<b>■</b>','Parou')}${bt('spv-pm','pri','<b>◫</b>','Material')}${bt('spv-ch','warn','<b>⚙</b>','Manutenção')}</div></section>`}; });
  cards.sort((a,b)=>a.ord-b.ord||L.indexOf(a.l)-L.indexOf(b.l));
  return `${S.sp.troca?spTrocaH(S.sp.troca):''}<div class="spv-lns">${cards.map(c=>c.h).join('')}</div>`; }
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
function spRanchos(){ try{ const D=S.dbo; if(D){ D.modo='monitor'; if(!S.sp.rDia||S.sp.rDia!==hojeStr()){ S.sp.rDia=hojeStr(); D.dia=hojeStr(); } D.so=''; } const h=vDiario(); return `<div class="spv-mon">${h}</div>`; }catch(e){ console.warn('[supervisor] ranchos',e); return '<div class="cq-vz">Não foi possível montar o monitor do rancho.</div>'; } }
/* ---------- Pátio agora ---------- */
function spPatio(){ const B=window.Painel&&Painel.bordoSup; if(!B) return '<div class="cq-vz">O diário de bordo ainda não carregou.</div>'; B.iniciar(); if(!B.pronto()) return '<div class="cq-vz">Carregando o diário de bordo…</div>';
  let xs=spMemo('patio',()=>B.patio()); const f=S.sp.pf, nT=xs.length;
  if(f==='Colafix'||f==='Fixcol') xs=xs.filter(c=>c.emp===f); else if(f==='carregar') xs=xs.filter(c=>!c.et.carr);
  const fb=(v,t)=>`<button data-act="spv-pf" data-v="${v}" aria-pressed="${S.sp.pf===v}">${t}</button>`;
  const selo=(on,t)=>`<span class="spv-et${on?' on':''}">${on?'✓ ':''}${t}</span>`;
  const card=c=>{ const ms=Date.now()-new Date(c.cheg).getTime(), tc=ms>2*36e5?'crit':ms>36e5?'warn':'';
    const its=c.itens.map(i=>`<div class="spv-it">${pfImg(i.c,i.d,68)}<div class="spv-itn"><b>${esc(i.c)}</b><span>${esc(String(i.d||'').replace(/^\S+\s+-\s+/,''))}</span></div><div class="spv-itq"><b>${spN(i.q)}</b><small>${esc(String(i.un||'').toLowerCase())}</small></div><div class="spv-itq spv-itp"><b>${i.pal!=null?spN(i.pal):'—'}</b><small>paletes</small></div></div>`).join('');
    return `<section class="spv-cam"><header><span class="spv-nº">${esc(c.ord||'')}</span><div><h2>${esc(c.mot||'Motorista')}</h2><small>${esc(c.placa)}${c.veic?' · '+esc(c.veic):''}</small></div>
      <div class="spv-cli"><b>${esc(c.cli||'Cliente não informado')}</b><small>${c.carga?'Carga '+esc(c.carga):'Sem carga'}${c.emp?' · '+esc(c.emp):''}${c.pal?' · '+spN(c.pal)+' pal.':''}</small></div>
      <div class="spv-tp ${tc}"><b>${ltvMin(ms)}</b><small>no pátio · chegou ${spHm(c.cheg)}</small></div></header>
      <div class="spv-ets">${selo(c.et.sep,'Separado')}${selo(c.et.fat,'Faturado')}${selo(c.et.carr,'Carregado')}</div>
      ${c.semItens?'<div class="spv-al info">Sem os itens da carga: o robô ainda não leu esta carga no Focco ou o caminhão está sem carga/pedido no diário.</div>':`<div class="spv-its">${its}</div>`}</section>`; };
  return `<div class="spv-fs"><span>${nT} caminh${nT===1?'ão':'ões'} no pátio</span><div class="spv-seg">${fb('todos','Todos')}${fb('carregar','Falta carregar')}${fb('Colafix','Colafix')}${fb('Fixcol','Fixcol')}</div></div>
    ${xs.length?`<div class="spv-cams">${xs.map(card).join('')}</div>`:`<div class="cq-vz">${nT?'Nenhum caminhão neste filtro.':'Nenhum caminhão esperando no pátio.'}</div>`}`; }
/* ---------- Sai hoje ---------- */
function spSai(){ const B=window.Painel&&Painel.bordoSup; if(!B) return '<div class="cq-vz">Os agendamentos ainda não carregaram.</div>'; B.iniciar(); if(!B.pronto()) return '<div class="cq-vz">Carregando os agendamentos…</div>';
  const R=spMemo('sai:'+S.sp.per,()=>B.sai(S.sp.per)), q=String(S.sp.q||'').trim().toLowerCase(), dias=R.dias||[], varios=dias.length>1;
  const ls=R.ls.filter(o=>!q||(String(o.c)+' '+String(o.d)).toLowerCase().includes(q)), mx=Math.max(1,...R.ls.map(o=>o.q)), tPal=R.ls.reduce((a,o)=>a+(o.pal||0),0);
  const dd=d=>{ const x=new Date(d+'T12:00:00'); return ['dom','seg','ter','qua','qui','sex','sáb'][x.getDay()]+' '+d.slice(8,10)+'/'+d.slice(5,7); };
  const pb=(v,t)=>`<button data-act="spv-per" data-v="${v}" aria-pressed="${S.sp.per===v}">${t}</button>`;
  const lin=(o,ix)=>`<div class="spv-rr"><span class="spv-pos">${ix+1}</span>${pfImg(o.c,o.d,60)}<div class="spv-rn"><b>${esc(o.c)}</b><span>${esc(String(o.d||'').replace(/^\S+\s+-\s+/,''))}</span><i class="spv-rb"><i style="width:${Math.max(3,Math.round(o.q/mx*100))}%"></i></i>${varios?`<small>${dias.filter(d=>o.pd[d]).map(d=>dd(d).slice(0,3)+' '+spN(o.pd[d])).join(' · ')}</small>`:''}</div>
    <div class="spv-rv"><b>${spN(o.q)}</b><small>${esc(String(o.un||'').toLowerCase())}</small></div><div class="spv-rv"><b class="spv-mutb">${o.pal?spN(o.pal):'—'}</b><small>paletes</small></div><div class="spv-rv"><b class="spv-mutb">${o.cam||'—'}</b><small>carga${o.cam===1?'':'s'}</small></div></div>`;
  return `<div class="spv-fs"><span>${R.nC} carga${R.nC===1?'':'s'} · ${varios?dd(dias[0])+' a '+dd(dias[dias.length-1]):dd(dias[0]||hojeStr())}${tPal?' · '+spN(tPal)+' paletes':''}${R.semIt?' · '+R.semIt+' sem itens lidos':''}</span>
      <div class="spv-seg">${pb('hoje','Hoje')}${pb('amanha','Amanhã')}${pb('prox','Próximos 5 dias')}</div></div>
    <div class="spv-busca"><input id="spv-q" type="search" placeholder="Pesquisar material (código ou nome)" value="${esc(S.sp.q||'')}" autocomplete="off" aria-label="Pesquisar material"></div>
    ${ls.length?`<div class="spv-rk">${ls.map(lin).join('')}</div>`:`<div class="cq-vz">${R.ls.length?'Nenhum produto com "'+esc(S.sp.q)+'".':'Nenhuma carga agendada neste período.'}</div>`}`; }
/* ---------- telas do posto, para o supervisor ---------- */
{ const _vp=vPosto; vPosto=function(){ if(!spOn()) return _vp.apply(this,arguments); const T=S.tt;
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
/* Voltar/Pronto: sempre para a tela inicial do supervisor (não tem folha nem menu do operador) */
{ const _pv=poVolta; poVolta=function(){ if(spOn()){ const T=S.tt; if(T.fase==='poch'||T.fase==='popar'||T.fase==='poap'||T.fase==='popm'||T.fase==='poesc'||T.fase==='pofolha'||T.fase==='pook'||T.fase==='poini'){ ttVoltar(); return; } } return _pv.apply(this,arguments); }; }
{ const _tv=ttVoltar; ttVoltar=function(){ const r=_tv.apply(this,arguments); if(spOn()){ S.tt.p=spPessoa(); S.tt.fase='espera'; render(); } return r; }; }
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act]'); if(!b||!spOn()||!ttAtivo()) return; const a=b.dataset.act, T=S.tt;
  if(a==='po-outra'){ ev.preventDefault(); ev.stopImmediatePropagation(); ttVoltar(); return; }
  if(!/^spv-/.test(a)) return; ev.preventDefault(); T.ult=Date.now();
  if(a==='spv-aba'){ S.sp.aba=b.dataset.v; T.msg=''; if(b.dataset.v==='ranchos'&&S.dbo) S.dbo.dia=hojeStr(); render(); return; }
  if(a==='spv-pf'){ S.sp.pf=b.dataset.v; render(); return; }
  if(a==='spv-troca'){ S.sp.troca=b.dataset.l||''; render(); if(S.sp.troca) setTimeout(()=>{ const x=document.querySelector('.spv-tr'); if(x) x.scrollIntoView({block:'start'}); },30); return; }
  if(a==='spv-trok'){ spTrocaOk(b.dataset.id); return; }
  if(a==='spv-per'){ S.sp.per=b.dataset.v; render(); return; }
  if(['spv-ap','spv-par','spv-pm','spv-ch'].includes(a)){ spAcao(a,b.dataset.l); return; } },true);
document.addEventListener('input',ev=>{ const t=ev.target; if(!t||t.id!=='spv-q'||!spOn()) return; S.sp.q=t.value; S.tt.ult=Date.now(); const p=t.selectionStart; render(); const n=document.getElementById('spv-q'); if(n){ n.focus(); try{ n.setSelectionRange(p,p); }catch(e){} } });
/* o tablet do supervisor não volta sozinho para o início com o caminhão no meio de um registro em 1 min: 5 min */
{ const _vt=vTotem; vTotem=function(){ const h=_vt.apply(this,arguments); if(spOn()) S.tt.ocioso=5*60000; return h; }; }
/* os dados do diário (pátio e o que sai) começam a carregar já ao abrir */
setInterval(()=>{ if(spOn()&&ttAtivo()&&window.Painel){ if(Painel.bordoSup) Painel.bordoSup.iniciar(); if(Painel.agCfgPal) Painel.agCfgPal(); } },3000);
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
</style>`);
/* ===FIM SUPERVISOR=== */
