/* Painel Colafix · 56-menus-grupos.js (26/10) — a mesma organização do menu do Marcelo (js/55) para a administradora e para o RH.
   Administradora (S.acs.dono, fora do "?gestor=1"): 17 módulos viram 9 itens na lateral; o grupo aberto mostra os módulos dentro
     (as abas de cada módulo não mudam): Meu dia · Produção (Produção · Análise PCP · Tablet da produção) ·
     Almoxarifado (Almoxarifado · Inventário · Monitor do rancho) · Silos (Silos · Nível dos silos · Celular dos silos) ·
     Manutenção · RH · Visão do gestor · Telas de TV · Sistema (Meu menu · Cópia de segurança). Módulo que não está em grupo vai no fim.
   RH sozinho: Início ·
     Pessoas (Funcionários · Admissões e vagas · Terceirizados · Quem está hoje · Uniformes) · Ausências (Férias · Atestados · Almoço) · Prazos (Agenda · Experiência · Troca dos PJ · Exames e NRs) · Documentos · Relatórios · Cadastros (30/10).
   Busca na lateral (a mesma caixa do js/55, `#gxs`): cada perfil com o que é dele — vazia mostra os avisos; digitando acha
     ações, telas, ordens/ranchos/fichas/itens (busca do topo, tpBusca), chamados abertos e pessoas do RH (window.RHBusca). */
"use strict";
/* 08/12/2026: Análise PCP e Importar dados saíram da lateral; viraram abas da Produção (js/99-ajustes0712.js) */
const ADM_FORA=['analise'];
const ADMG=[{id:'inicio'},{g:'Produção',ms:['producao','relatorios','ordfocco','tabprod']},{g:'Almoxarifado',ms:['premix','almox','monitor']},{g:'Silos',ms:['silos','silosver','silocel']},
  {id:'manut'},{id:'rh'},{id:'frota'},{id:'gestor'},{id:'telas'},{g:'Sistema',ic:'ajuste',ms:['meumenu','backup']}];
/* 04/12/2026 ("pensando na lei de Hick os menus precisam ser enxugados mas mantendo as informações"; escolha: por área da empresa):
   a lateral da administradora tem 7 escolhas no primeiro nível: Meu dia · Fábrica ▸ · Expedição ▸ · Comercial · RH · Gestão ▸ · Sistema ▸ (no pé).
   A área da tela aberta fica aberta; as outras ficam fechadas e abrem com um toque (lembrado no aparelho, localStorage colafix.areaAb).
   Dentro da área, um grupo (Produção, Silos, Almoxarifado) mostra as telas dele só quando é o grupo aberto. Área com um módulo só vira botão direto.
   Nada some: todo módulo continua na lateral (o que não está em área vai em "Outros") e a busca da lateral acha todas as telas. */
const ADMA=[{id:'inicio'},
  {a:'fab',n:'Fábrica',ic:'fabrica',it:[{g:'Produção',ms:['producao','relatorios','ordfocco','tabprod']},{g:'Silos',ms:['silos','silosver','silocel']},{g:'Almoxarifado',ms:['premix','almox','monitor']},{id:'manut'}]},
  {a:'exp',n:'Expedição',ic:'caminhao',it:[{id:'bordo'},{id:'separa'},{id:'sepcont'},{id:'agend'},{id:'portaria'},{id:'carros'},{id:'motorista'},{id:'frota'}]},
  {a:'com',n:'Comercial',ic:'grafico',it:[{id:'comercial'}]},
  {a:'pes',n:'RH',ic:'equipe',it:[{id:'rh'}]},
  {a:'ges',n:'Gestão',ic:'olho',it:[{id:'gestor'},{id:'telas'}]},
  {a:'out',n:'Outros',ic:'grid',it:[]},
  {a:'sis',n:'Sistema',ic:'ajuste',pe:1,it:[{id:'meumenu'},{id:'backup'}]}];
const SBA_KEY='colafix.areaAb';
const sbaLer=()=>{ try{ return new Set(JSON.parse(localStorage.getItem(SBA_KEY)||'[]')); }catch(e){ return new Set(); } };
const sbaGrava=st=>{ try{ if(st.size) localStorage.setItem(SBA_KEY,JSON.stringify([...st])); else localStorage.removeItem(SBA_KEY); }catch(e){} };
/* menu do RH reorganizado (30/10, escolha da usuária): cada item abre direto a tela; Uniformes em Pessoas */
if(typeof P==='object'&&!P.dinheiro) P.dinheiro='<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>';
const RHG=[{v:'rhinicio'},
  {g:'Minha agenda',ic:'check',vs:[['rhtarefas','Tarefas e calendário'],['rhpedidos','Pedidos do pessoal'],['rhagenda','Todos os prazos']]}, /* 31/10; 03/11: a Agenda saiu de Prazos e veio para cá (pedido da Juliana) */
  {g:'Pessoas',ic:'equipe',vs:[['rhfunc','Funcionários'],['rhvagas','Admissões e vagas'],['rhpres','Quem está hoje'],['rhunif','Uniformes']]},
  {g:'Ausências',ic:'relogio',vs:[['rhferias','Férias'],['rhatest','Atestados e faltas'],['rhalmoco','Almoço/café']]},
  {g:'Prazos',ic:'cal2',vs:[['rhexp','Experiência'],['rhpj','Troca dos PJ'],['rhqual','Exames e NRs']]},
  {g:'Documentos',ic:'folha',vs:[['rhdocs','Contratos e documentos'],['rhfichas','Fichas de EPI'],['rhcom','Comunicados']]},
  {g:'Relatórios',ic:'grafico',vs:[['rhrelmes','Relatório do mês'],['rhfech','Fechamento da folha'],['rhind','Indicadores'],['rhpont','Pontualidade'],['rhalmdir','Almoço (diretoria)']]},
  {v:'rhpjpag'}, /* 10/11: item fixo na lateral, fora de Relatórios (pedido da usuária) */
  {v:'rhfuncoes'}];
const RH_SUB={};
function sbRhSolo(){ try{ const ms=modsVis(); return ms.length===1&&ms[0].id==='rh'; }catch(e){ return false; } }
function sbPerfil(){ try{ if(typeof gxSolo==='function'&&gxSolo()) return 'gx'; if(!S.acs||!S.acs.pronto) return ''; if(sbRhSolo()) return 'rh'; if(S.acs.dono) return 'adm'; }catch(e){} return ''; }
/* ---------------- administradora ---------------- */
/* Produção da administradora (pedidos de 26/10): abas só Painel · Programação · Calendário · Conferir apontamentos;
   os indicadores vão para "Relatórios" (item próprio no grupo Produção, com as abas dele) e a TV sai das abas. */
const ADM_PROD=['prodpainel','programacao','calendario','apconf'], ADM_REL=['prodind','indicadores'];
const admRelVis=()=>ADM_REL.filter(v=>{ try{ return !!VIEWS[v]&&viewOk(v); }catch(e){ return false; } });
const admEhRel=()=>ADM_REL.includes(S.view)&&(S.mod==='producao'||S.mod==='analise'); /* 18/11: o Previsto × Realizado (Análise) também fica em Relatórios */
const admEhImp=()=>S.view==='anlbase'; /* 18/11: Importar dados (Base de dados) fica na lateral, abaixo da Análise PCP */
{ const _mt=mTabs; mTabs=function(m){ const r=_mt.apply(this,arguments); try{ if(sbPerfil()==='adm'&&m&&m.id==='rh'){ const g=rhgDe(S.view); if(!g||!g.vs) return []; const xs=g.vs.map(t=>t[0]).filter(v=>r.includes(v)); return xs.length>1?xs:[]; } if(sbPerfil()==='adm'&&m&&m.id===S.mod&&admEhRel()) return admRelVis(); if(sbPerfil()==='adm'&&m&&m.id==='analise'){ if(admEhImp()) return []; return r.filter(v=>v!=='anlbase'&&!ADM_REL.includes(v)); } if(sbPerfil()!=='adm'||!m||m.id!=='producao') return r; if(admEhRel()) return admRelVis(); const xs=ADM_PROD.filter(v=>r.includes(v)); return xs.length?xs:r; }catch(e){ return r; } }; }
function admNav(){ const nl=$('#navlist'); if(!nl) return; const ms=modsVis(), por={}; ms.forEach(m=>por[m.id]=m); const usados=new Set();
  const rv=admRelVis(); if(por.producao&&rv.length) por.relatorios={id:'relatorios',nome:'Relatórios',ic:'grafico',go:rv[0]};
  try{ if(por.analise&&VIEWS.anlbase&&viewOk('anlbase')) por.importar={id:'importar',nome:'Importar dados',ic:'baixar',go:'anlbase'}; }catch(e){}
  const fora=['ajustes','itens','acessos'].includes(S.view), cur=id=>!fora&&(id==='relatorios'?admEhRel():id==='importar'?admEhImp():S.mod===id&&!admEhRel()&&!admEhImp());
  const alvo=m=>m.go?`data-go="${m.go}"`:`data-mod="${m.id}"`;
  const um=m=>`<button class="navbtn" ${alvo(m)} ${cur(m.id)?'aria-current="page"':''}>${ic(m.ic)}<span>${esc(m.nome)}</span></button>`;
  /* item de área: módulo sozinho ou grupo (as telas do grupo aparecem quando ele é o aberto) */
  const itH=(g,emArea)=>{ if(!g.ms){ const m=por[g.id]; if(!m) return ''; usados.add(m.id); return um(m); }
    const xs=g.ms.map(id=>por[id]).filter(Boolean); xs.forEach(m=>usados.add(m.id)); if(!xs.length) return ''; if(xs.length===1) return um(xs[0]);
    const ab=xs.some(m=>cur(m.id));
    return `<button class="navbtn gxn-nb gxg-gr" ${alvo(xs[0])} ${ab?'data-aberto="1" aria-current="page"':''}>${ic(g.ic||xs[0].ic)}<span>${esc(g.g)}</span>${emArea&&!ab?`<small class="sba-q">${xs.length}</small>`:''}</button>`
      +(ab||!emArea?`<div class="gxg-sub">${xs.map(m=>`<button class="navbtn gxg-si" ${alvo(m)} ${cur(m.id)?'aria-current="page"':''}><span>${esc(m.nome)}</span></button>`).join('')}</div>`:''); };
  const abertas=sbaLer(); let h='', pe='';
  /* trocou de área (navegou para outra): as áreas abertas à mão fecham, fica só a da tela */
  const areaCur=(ADMA.find(A=>A.a&&(A.it||[]).some(g=>(g.ms||[g.id]).some(id=>por[id]&&cur(id))))||{}).a||'';
  if(S._sbaCur!==undefined&&S._sbaCur!==areaCur&&abertas.size){ abertas.clear(); sbaGrava(abertas); } S._sbaCur=areaCur;
  const noArea=new Set(); ADMA.forEach(A=>{ (A.it||[]).forEach(g=>(g.ms||[g.id]).forEach(id=>noArea.add(id))); });
  ADMA.forEach(A=>{ if(!A.a){ h+=itH(A,false); return; }
    let its=(A.it||[]).slice(); if(A.a==='out') its=ms.filter(m=>!noArea.has(m.id)&&!usados.has(m.id)&&!ADM_FORA.includes(m.id)).map(m=>({id:m.id}));
    const corpo=its.map(g=>itH(g,true)).filter(Boolean); if(!corpo.length) return;
    let html;
    if(corpo.length===1&&!its.some(g=>g.ms&&g.ms.filter(id=>por[id]).length>1)) html=corpo[0];
    else { const temCur=its.some(g=>(g.ms||[g.id]).some(id=>por[id]&&cur(id))), ab=temCur||abertas.has(A.a);
      html=`<button class="navbtn sba-h${temCur?' sba-cur':''}" type="button" data-area="${A.a}" aria-expanded="${ab}">${ic(A.ic)}<span>${esc(A.n)}</span><span class="sba-ar" aria-hidden="true"></span></button>`
        +`<div class="sba-b" data-areab="${A.a}"${ab?'':' hidden'}>${corpo.join('')}</div>`; }
    if(A.pe) pe+=html; else h+=html; });
  if(pe) h+=`<div class="sba-pe">${pe}</div>`;
  /* RH aberto: os grupos do RH embaixo do item (como no menu do próprio RH) */
  if(S.mod==='rh'&&!fora){ const k=h.indexOf('data-mod="rh"'); if(k>=0){ const fim=h.indexOf('</button>',k)+9, gAt=rhgDe(S.view);
    const sub=RHG.map(g=>{ const v=g.vs?((g.vs.find(t=>sbOk(t[0]))||[])[0]):g.v; if(!v||!sbOk(v)) return ''; const nome=g.g||(VIEWS[v]&&VIEWS[v].nome)||v;
      return `<button class="navbtn gxg-si" data-go="${v}" ${gAt===g?'aria-current="page"':''}><span>${esc(nome)}</span></button>`; }).join('');
    h=h.slice(0,fim)+`<div class="gxg-sub">${sub}</div>`+h.slice(fim); } }
  /* 16/11: só troca o menu quando mudou de verdade (antes era refeito a cada dado que chegava) */
  if(nl.__h!==h||nl.dataset.sbg!=='adm'||!nl.firstElementChild){ nl.innerHTML=h; nl.__h=h; } nl.dataset.sbg='adm'; gxsMonta(nl); }
/* ---------------- RH ---------------- */
/* 02/11 (Juliana): "não tem necessidade de aba terceirizados — os que o RH controla são só os PJ": a tela rhterc sai do menu (continua abrindo pelos avisos) */
if(typeof TELA_SEM_MENU!=='undefined') TELA_SEM_MENU.rhterc=1;
/* 03/11: a folha do café fica dentro do Almoço (mesma faixa e janela da folha do almoço) */
if(typeof TELA_SEM_MENU!=='undefined') TELA_SEM_MENU.rhcafe=1;
function rhgDe(v){ v=RH_SUB[v]||v; return RHG.find(g=>g.vs?g.vs.some(t=>t[0]===v):g.v===v)||null; }
function rhNav(){ const nl=$('#navlist'); if(!nl||nl.dataset.sbg==='rh'&&nl.querySelector('.sbg-rh')) return; const bs={}; nl.querySelectorAll('[data-go]').forEach(b=>{ bs[b.dataset.go]=b; });
  if(!Object.keys(bs).some(v=>v.startsWith('rh'))) return; const curV=RH_SUB[S.view]||S.view, usados=new Set();
  const um=v=>{ const b=bs[v]; if(!b) return ''; usados.add(v); return b.outerHTML; };
  let h=''; RHG.forEach(g=>{ if(!g.vs){ h+=um(g.v); return; } const xs=g.vs.filter(t=>bs[t[0]]); xs.forEach(t=>usados.add(t[0])); if(!xs.length) return; if(xs.length===1){ usados.delete(xs[0][0]); h+=um(xs[0][0]); return; }
    const ab=xs.some(t=>t[0]===curV);
    h+=`<button class="navbtn gxg-gr" data-go="${xs[0][0]}" ${ab?'data-aberto="1"':''} ${ab&&curV===xs[0][0]?'aria-current="page"':''}>${ic(g.ic,18)}<span>${esc(g.g)}</span></button>`
      +(ab?`<div class="gxg-sub">${xs.map(([v,t])=>`<button class="navbtn gxg-si" data-go="${v}" ${curV===v?'aria-current="page"':''}><span>${esc(t)}</span></button>`).join('')}</div>`:''); });
  Object.keys(bs).filter(v=>!usados.has(v)&&!(typeof TELA_SEM_MENU!=='undefined'&&TELA_SEM_MENU[v])).forEach(v=>{ h+=bs[v].outerHTML; });
  nl.innerHTML='<i class="sbg-rh" hidden></i>'+h; nl.dataset.sbg='rh'; gxsMonta(nl); }
function rhAbas(v){ const g=rhgDe(v); if(!g||!g.vs) return ''; const xs=g.vs.filter(t=>{ try{ return viewOk(t[0]); }catch(e){ return false; } }); if(xs.length<2) return ''; const cur=RH_SUB[v]||v;
  return `<nav class="gxg-tabs gxg-rh" aria-label="${esc(g.g)}"><span class="gxg-tt">${ic(g.ic,16)}${esc(g.g)}</span>${xs.map(([x,t])=>`<button class="gxg-tb" data-go="${x}" ${x===cur?'aria-current="page"':''}>${esc(t)}</button>`).join('')}</nav>`; }
/* as telas do RH são registradas depois (modulos/): o embrulho com as abas é posto na hora de desenhar */
{ const _r=render; render=function(){ try{ RHG.forEach(g=>(g.vs||[]).forEach(([v])=>{ const f=S.extViews&&S.extViews[v]; if(typeof f==='function'&&!f._sbg){ const w=function(){ const h=f.apply(this,arguments); try{ return sbRhSolo()?rhAbas(v)+h:h; }catch(e){ return h; } }; w._sbg=1; S.extViews[v]=w; } })); }catch(e){} return _r.apply(this,arguments); }; }
/* ---------------- ligação com a lateral ---------------- */
{ const _g=gxnNav; gxnNav=function(){ const p=sbPerfil(); if(p==='adm'||p==='rh'){ document.body.classList.remove('gx-solo','gx-mod'); return; } return _g.apply(this,arguments); }; }
{ const _rn=renderNav; renderNav=function(){ _rn.apply(this,arguments); try{ const p=sbPerfil(); document.body.classList.toggle('sbg-adm',p==='adm'); if(p==='adm') admNav(); else if(p==='rh') rhNav(); else if(p!=='gx'){ const w=$('#gxs'); if(w) w.remove(); } }catch(e){ console.warn('[menu]',e); } }; }
{ const nl=$('#navlist'); if(nl&&window.MutationObserver) new MutationObserver(()=>{ try{ if(sbPerfil()==='rh'&&!nl.querySelector('.sbg-rh')) rhNav(); }catch(e){} }).observe(nl,{childList:true}); }
/* ---------------- busca por perfil ---------------- */
const sbN=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
function sbBate(q){ const ws=sbN(q).trim().split(/\s+/).filter(Boolean); return t=>{ const pal=sbN(t).split(/[^a-z0-9]+/).filter(Boolean); return ws.every(w=>pal.some(x=>x.startsWith(w)||(/\d/.test(w)&&x.includes(w)))); }; }
function sbClica(attrs,ms){ setTimeout(()=>{ const b=document.createElement('button'); Object.assign(b.dataset,attrs); b.hidden=true; document.body.appendChild(b); b.click(); b.remove(); },ms||80); }
const sbOk=v=>{ try{ return !!VIEWS[v]&&viewOk(v); }catch(e){ return false; } };
function sbRhAcoes(){ const xs=[];
  if(sbOk('rhfunc')){ xs.push(['Nova admissão','admitir contratar funcionário novo cadastro',()=>sbClica({act:'rh-admnova'})]); xs.push(['Novo desligamento','demitir desligar demissão saída',()=>sbClica({act:'rh-deslnovo'})]); }
  if(sbOk('rhferias')) xs.push(['Marcar férias','férias marcar programar',()=>go('rhferias')]);
  if(sbOk('rhdocs')) xs.push(['Gerar documento ou contrato','contrato documento advertência aviso termo',()=>go('rhdocs')]);
  if(sbOk('rhalmoco')){ xs.push(['Ausência no almoço','almoço ausência não almoça',()=>{ try{ RHAlmoco.ausencia(Painel); }catch(e){ go('rhalmoco'); } }]); xs.push(['Importar o Face ID / folha do almoço','csv face id almoço folha assinatura',()=>go('rhalmoco')]); }
  if(sbOk('rhunif')) xs.push(['Entregar uniforme','uniforme camiseta calça entrega solicitação e-mail rh',()=>{ window.RHUnifNovo&&window.RHUnifNovo(); }]);
  if(sbOk('rhvagas')) xs.push(['Nova vaga','vaga candidato contratar',()=>{ go('rhvagas'); sbClica({act:'rhv-vnova'},150); }]);
  if(sbOk('rhfichas')) xs.push(['Imprimir as fichas do mês','fichas epi uniforme imprimir',()=>go('rhfichas')]);
  if(sbOk('rhatest')) xs.push(['Registrar atestado ou falta','atestado falta médico declaração comparecimento ausência',()=>{ go('rhatest'); sbClica({act:'rat-novo'},150); }]);
  if(sbOk('rhfech')) xs.push(['Fechamento da folha','folha contabilidade fechamento mês excel',()=>go('rhfech')]);
  return xs; }
function sbPessoas(q,bate,r){ try{ if(!window.RHBusca||!sbOk('rhfunc')) return; RHBusca.pessoas().filter(p=>bate(p.nome+' '+p.setor+' '+p.funcao)).slice(0,6)
  .forEach(p=>r.push({g:'Pessoas',t:p.nome,s:[p.funcao,p.setor,p.status&&p.status!=='Ativo'?p.status:''].filter(Boolean).join(' · '),run:()=>sbClica({act:'rh-pess',id:p.id},0)})); }catch(e){} }
function sbTelas(q,bate,r,filtro){ const vis=new Set(); Object.keys(VIEWS).forEach(v=>{ if(v==='modulos'||!sbOk(v)||(filtro&&!filtro(v))) return; const nm=VIEWS[v].nome, k=nm+' '+(CRUMB[v]||'')+' '+(VIEWS[v].mob||''); if(!bate(k)) return; const key=sbN(nm); if(vis.has(key)) return; vis.add(key);
  let mod=''; try{ const m=MODS.find(x=>x.id===modDe(v)); mod=m?m.nome:''; }catch(e){} const g=rhgDe(v); r.push({g:'Telas',t:nm,s:g&&g.g?g.g:mod,run:()=>go(v)}); }); }
function sbItensAdm(q){ const r=[], ws=sbN(q).trim(); if(!ws){ let xs=[]; try{ xs=tpAvisos(); }catch(e){} xs.slice(0,8).forEach(a=>r.push({g:'Precisa de você',t:(a.n>1?a.n+' · ':'')+a.t,s:a.s||'',c:a.c,run:()=>tpIr(a.acao)}));
    if(!r.length) r.push({g:'Precisa de você',t:'Tudo em ordem agora',s:'Nada fora do normal.',run:()=>go('inicio')}); return r; }
  const bate=sbBate(q);
  let ac=[]; try{ ac=tpMais().map(([a,t])=>[t,'',()=>tpAcao(a)]); }catch(e){}
  if(sbOk('medicao')) ac.push(['Registrar medição dos silos','silo medir nível medição',()=>go('medicao')]);
  if(sbOk('silorec')) ac.push(['Receber areia ou cimento no silo','silo nota fiscal carga receber',()=>go('silorec')]);
  if(sbOk('apconf')) ac.push(['Conferir apontamentos do posto','apontamento conferir pcp posto',()=>go('apconf')]);
  if(sbOk('manch')) ac.push(['Abrir chamado de manutenção','chamado os manutenção conserto',()=>{ go('manch'); sbClica({act:'man-novo'},150); }]);
  ac=ac.concat(sbRhAcoes());
  ac.forEach(([t,k,f])=>{ if(bate(t+' '+k)) r.push({g:'Fazer',t,s:'',run:f}); });
  sbTelas(q,bate,r);
  try{ tpBusca(q).slice(0,10).forEach(x=>r.push({g:x.g,t:x.t,s:x.s||'',run:()=>tpAbrir(x)})); }catch(e){}
  try{ if(sbOk('manch')){ const n=(q.match(/\d+/)||[])[0]; (S.chamados||[]).filter(c=>!manFechada(c)&&c.status!=='Cancelada'&&(n&&String(c.numero)===String(+n)||bate(['os',manNum(c.numero),c.linha,c.local,c.defeito,c.equip].join(' ')))).slice(0,5)
    .forEach(c=>r.push({g:'Chamados abertos',t:'OS '+manNum(c.numero)+' · '+(c.linha||''),s:String(c.defeito||'').slice(0,70),run:()=>{ go('manch'); sbClica({act:'man-abrir',n:String(c.numero)},120); }})); } }catch(e){}
  sbPessoas(q,bate,r); return r.slice(0,28); }
function sbItensRh(q){ const r=[], ws=sbN(q).trim(); if(!ws){ let xs=[]; try{ xs=avisosModulos(); }catch(e){} xs.slice(0,8).forEach(a=>r.push({g:'Precisa de você',t:a.titulo,s:a.texto||'',c:a.nivel==='crit'?'crit':'warn',run:()=>go(a.go||'rhinicio')}));
    sbRhAcoes().slice(0,4).forEach(([t,k,f])=>r.push({g:'Atalhos',t,s:'',run:f})); return r; }
  const bate=sbBate(q); sbPessoas(q,bate,r); sbRhAcoes().forEach(([t,k,f])=>{ if(bate(t+' '+k)) r.push({g:'Fazer',t,s:'',run:f}); });
  sbTelas(q,bate,r,v=>/^rh/.test(v)); return r.slice(0,24); }
{ const _i=gxsItens; gxsItens=function(q){ const p=sbPerfil(); if(p==='adm') return sbItensAdm(q); if(p==='rh') return sbItensRh(q); return _i.apply(this,arguments); }; }
/* Ctrl+K também para a administradora e o RH */
document.addEventListener('keydown',ev=>{ const p=sbPerfil(); if(p!=='adm'&&p!=='rh') return; if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='k'){ ev.preventDefault(); const i=$('#gxs-q'); i&&i.focus(); } });
document.head.insertAdjacentHTML('beforeend',`<style id="sbg-css">
body.sbg-adm #navlist .navbtn>span{flex:1;min-width:0}
.side .navlist>*{flex-shrink:0}
.side>#nav-ajustes{flex-shrink:0;border-top:1px solid rgba(255,255,255,.12);border-radius:0;margin-top:4px;padding-top:12px}
.side .navlist{overflow-y:auto;min-height:0;flex:0 1 auto;margin-right:-6px;padding-right:6px;scrollbar-width:thin}
/* 02/11 (Juliana): no computador a lateral já mostra as abas do grupo; a barra de abas em cima só aparece no celular */
@media (min-width:861px){.gxg-tabs.gxg-rh{display:none}}
.side .navlist::-webkit-scrollbar{width:6px}.side .navlist::-webkit-scrollbar-thumb{background:rgba(255,255,255,.25);border-radius:3px}
</style>`);

/* 27/10: "Entregar uniforme" nas ações rápidas (+) de quem vê a tela Uniformes do RH */
{ const _tm=tpMais; tpMais=function(){ const xs=_tm.apply(this,arguments); try{ if(viewOk('rhunif')&&window.RHUnifNovo) xs.push(['unif','Entregar uniforme (avisar o RH)','']); }catch(e){} return xs; };
  const _ta=tpAcao; tpAcao=function(a){ if(a==='unif'){ S.tp.pop=null; tpFechaPop(); window.RHUnifNovo&&window.RHUnifNovo(); return; } return _ta.apply(this,arguments); }; }
/* 04/12/2026 · áreas da lateral da administradora (ver ADMA): tocar no nome da área abre/fecha; abrir uma fecha as outras que estavam abertas à mão */
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('.side [data-area]'); if(!b) return; ev.preventDefault(); ev.stopPropagation();
  const a=b.dataset.area, corpo=document.querySelector('.side [data-areab="'+a+'"]'); if(!corpo) return; const abrir=corpo.hidden;
  const st=sbaLer(); if(abrir){ st.clear(); st.add(a); document.querySelectorAll('.side .sba-h:not(.sba-cur)').forEach(h=>{ if(h===b) return; const c=document.querySelector('.side [data-areab="'+h.dataset.area+'"]'); if(c){ c.hidden=true; h.setAttribute('aria-expanded','false'); } }); } else st.delete(a);
  sbaGrava(st); corpo.hidden=!abrir; b.setAttribute('aria-expanded',String(abrir)); const nl=document.getElementById('navlist'); if(nl) nl.__h=null; },true);
document.head.insertAdjacentHTML('beforeend',`<style id="sba-css">
.side .sba-h{position:relative}
.side .sba-h .sba-ar{margin-left:auto;display:inline-flex;width:20px;justify-content:center;color:rgba(255,255,255,.6);font-size:12px}
.side .sba-h .sba-ar::before{content:'▸'}.side .sba-h[aria-expanded="true"] .sba-ar::before{content:'▾'}
.side .sba-q{margin-left:auto;font-size:11px;font-weight:700;color:rgba(255,255,255,.55);background:rgba(255,255,255,.08);border-radius:999px;padding:0 7px;line-height:18px}
.side .sba-h .sba-q{margin-left:auto;margin-right:2px}.side .sba-h[aria-expanded="true"] .sba-q{display:none}
.side .sba-h.sba-cur{color:#fff}
.side .sba-b{margin:0 0 4px 6px;padding-left:4px;border-left:1px solid rgba(255,255,255,.14)}.side .sba-b .navbtn>span{min-width:0;overflow:hidden;text-overflow:ellipsis}.side .sba-b .gxg-sub{margin-left:6px}
.side .sba-b>.navbtn{font-size:.95em}
.side .sba-b .navbtn[data-mod]:not([aria-current])+.gxg-sub{display:none}.side .sba-b .navbtn[data-mod]:not([aria-current]) .nf-tg{display:none}
.side .navbtn .nf-tg,.side .navbtn .sba-ar{flex:none!important}
.side .sba-pe{margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,.1)}
.side .sba-pe .navbtn{font-size:.9em;opacity:.85}
@media (min-width:901px){
 body.side-min .side .sba-h{display:none}
 body.side-min .side .sba-b{display:block!important;margin:0;padding:0;border:0}
 body.side-min .side .sba-b[hidden]{display:block!important}
 body.side-min .side .sba-q{display:none}
}
</style>`);
/* 04/12/2026 (lei de Hick, abas grandes): Visão do gestor (19 abas) e Manutenção (15 abas) em seções, no mesmo jeito da Análise PCP
   (NAV_GRP do js/06: 1ª linha = seções, 2ª linha = as telas da seção; a seção lembra a última tela aberta). Tela nova que não estiver
   numa seção vai em "Outros". O login do gestor (Marcelo) já tem o menu próprio (js/55) e não muda. */
if(typeof NAV_GRP==='object'){
  NAV_GRP.gestor=[
    {k:'gini',n:'Início',ic:'grid',v:['gxinicio','gxacoes']},
    {k:'gpes',n:'Pessoas',ic:'equipe',v:['gxpres','gxsai','gxhe','gxqd','gxunif','gxseg']},
    {k:'gprod',n:'Produção',ic:'grafico',v:['gxprod','gxpar','gxdia']},
    {k:'gman',n:'Manutenção',ic:'chave',v:['gxch','gxpec','gxitens','gxcal']},
    {k:'gcad',n:'Cadastros e TVs',ic:'ajuste',v:['gxturnos','gxcad','gestao']}];
  NAV_GRP.manut=[
    {k:'mdia',n:'Dia a dia',ic:'grid',v:['manpainel','manch','manprev']},
    {k:'mpla',n:'Planejamento',ic:'cal2',v:['manplano','manequip','manpecas']},
    {k:'mind',n:'Indicadores',ic:'grafico',v:['manind','manres']},
    {k:'mtv',n:'Telas e QR',ic:'tv',v:['manmon','tvnman','tvnmanind','manqr']},
    {k:'mcad',n:'Equipe e ajustes',ic:'ajuste',v:['mancrachas','mancfg']}];
  const _ng=navGrupos; navGrupos=function(m){ try{ if(m&&(m.id==='gestor'||m.id==='manut')&&typeof gxSolo==='function'&&gxSolo()) return null; }catch(e){} const r=_ng.apply(this,arguments); if(!r||!m||(m.id!=='gestor'&&m.id!=='manut')) return r;
    /* "Outros" só com telas que aparecem nas abas (as escondidas, como gxmes, ficam fora) */
    try{ const ok=new Set(mTabs(m)); const xs=r.map(g=>g.k==='outros'?Object.assign({},g,{v:g.v.filter(v=>ok.has(v))}):g).filter(g=>g.v.length); return xs.length>1?xs:null; }catch(e){ return r; } };
}
