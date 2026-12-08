/* 07/12/2026 · pedidos de ajuste do painel (prefixo aj7)
   1. [Painel da produção] "pode tirar esse painel não tem necessidade" → a aba Painel (prodpainel) sai da Produção; quem cair nela (link antigo,
      clique no módulo) vai para a Programação.
   2. [Programação] "análise pcp pode vir pra cá" → aba "Análise PCP" nas abas da Produção, logo depois de Programação (abre O que precisa produzir;
      só para quem pode ver a Análise).
   2b. (08/12) a Análise PCP e o Importar dados (upload do sistema) abrem DENTRO da Produção, como o Calendário.
   3. [Programação] "pode tirar os cards de cima não tem necessidade" → saem os cartões Abertas · Para hoje · Pendente · Sem linha (as ordens sem linha
      continuam no aviso da fila logo abaixo). */
"use strict";
VIEWS.prodanl={nome:'Análise PCP',ic:'analise',mob:'Análise'}; CRUMB.prodanl='Análise PCP';
VIEWS.prodimp={nome:'Importar dados',ic:'baixar',mob:'Importar'}; CRUMB.prodimp='Importar dados';
const aj7ImpOk=()=>{ try{ return !!VIEWS.anlbase&&viewOk('anlbase'); }catch(e){ return false; } };
/* telas do sistema (Base de dados, Painel × sistema, Estoque Focco, Inventário…) = o grupo "Sistema" da Análise: ficam na aba Importar dados */
const AJ7_IMP={ includes(v){ if(v==='anlbase'||v==='anlapt') return true; try{ const g=(NAV_GRP.analise||[]).find(x=>x.k==='sis'); return !!(g&&g.v.includes(v)); }catch(e){ return false; } } };
/* administradora: a Análise não tem mais item na lateral → qualquer tela dela abre dentro da Produção */
const aj7SemLat=()=>{ try{ return sbPerfil()==='adm'&&mTabs(MODS.find(m=>m.id==='producao')).includes('prodanl'); }catch(e){ return false; } };
const aj7Rel=v=>{ try{ return sbPerfil()==='adm'&&typeof ADM_REL!=='undefined'&&ADM_REL.includes(v); }catch(e){ return false; } }; /* Previsto × Realizado etc. ficam em Relatórios */
const aj7EhAnl=v=>modDe(v)==='analise';
const aj7Ctx=()=>!!S.aj7p&&aj7EhAnl(S.view)&&!aj7Rel(S.view);
const aj7AnlOk=()=>{ try{ return viewOk('anlest'); }catch(e){ return false; } };
{ const _mt=mTabs; mTabs=function(m){ let r=_mt.apply(this,arguments); try{ if(m&&m.id==='producao'&&Array.isArray(r)){ r=r.filter(v=>v!=='prodpainel');
      if(aj7AnlOk()&&r.includes('programacao')&&!r.includes('prodanl')){ r=r.slice(); r.splice(r.indexOf('programacao')+1,0,'prodanl'); }
      if(aj7ImpOk()&&!r.includes('prodimp')){ r=r.slice(); r.push('prodimp'); } } }catch(e){} return r; }; }
/* 08/12 · "quando aperto em Análise PCP entra em outra aba; tem que ficar aqui que nem o Calendário, e o upload do sistema também":
   as telas da Análise abertas pelas abas da Produção ficam DENTRO da Produção (mesmas abas em cima, menu continua em Produção).
   S.aj7p = a Análise está sendo vista pela Produção. Entrar pela lateral (Análise PCP / Importar dados) continua abrindo o módulo próprio. */
{ const _go=go; go=function(v){ const resto=[].slice.call(arguments,1);
    if(v==='prodpainel') v='programacao';
    else if(v==='prodanl'){ if(aj7AnlOk()){ v='anlest'; S.aj7p=true; } else v='programacao'; }
    else if(v==='prodimp'){ if(aj7ImpOk()){ v='anlbase'; S.aj7p=true; } else v='programacao'; }
    else if(aj7EhAnl(v)) S.aj7p=!aj7Rel(v)&&(S.mod==='producao'||aj7SemLat());
    else S.aj7p=false;
    return _go.apply(this,[v].concat(resto)); }; }
{ const _r=render; render=function(){ if(S.view==='prodpainel') S.view='programacao';
    else if(S.view==='prodanl'){ if(aj7AnlOk()){ S.view='anlest'; S.aj7p=true; } else S.view='programacao'; }
    else if(S.view==='prodimp'){ if(aj7ImpOk()){ S.view='anlbase'; S.aj7p=true; } else S.view='programacao'; }
    if(aj7Ctx()) S.mod='producao';
    return _r.apply(this,arguments); }; }
const aj7Sub=(vs,n)=>`<div class="navsub" role="tablist" aria-label="${esc(n)}">${vs.map(v=>`<button data-go="${v}" role="tab" aria-selected="${S.view===v}">${ic(VIEWS[v].ic,15)}${esc(VIEWS[v].nome)}</button>`).join('')}</div>`;
/* abas da Produção quando a Análise está aberta por ela: marca a aba certa e põe as telas da Análise numa linha abaixo */
{ const _ab=abas; abas=function(){ const h=_ab.apply(this,arguments); if(!aj7Ctx()||!h) return h;
    const imp=AJ7_IMP.includes(S.view), alvo=imp?'prodimp':'prodanl';
    let r=h.replace(/ aria-current="page"/g,'').replace(`data-go="${alvo}"`,`data-go="${alvo}" aria-current="page"`);
    try{ const A=MODS.find(m=>m.id==='analise');
      if(imp){ const vs=mViews(A).filter(v=>AJ7_IMP.includes(v)); if(vs.length>1) r+=aj7Sub(vs,'Importar dados'); }
      else { /* mesmos grupos da Análise (Produzir · Mês · …), sem o do sistema, que é a aba Importar dados */
        const gs=(navGrupos(A)||[]).map(g=>Object.assign({},g,{v:g.v.filter(v=>!AJ7_IMP.includes(v))})).filter(g=>g.v.length);
        if(gs.length>1){ const g0=gs.find(g=>g.v.includes(S.view));
          r+=`<div class="navsub" role="tablist" aria-label="Análise PCP">${gs.map(g=>{ const al=S.navUlt&&S.navUlt[g.k]&&g.v.includes(S.navUlt[g.k])?S.navUlt[g.k]:g.v[0]; return `<button data-go="${al}" role="tab" aria-selected="${g0===g}">${ic(g.ic,15)}${esc(g.n)}</button>`; }).join('')}</div>`;
          if(g0&&g0.v.length>1) r+=aj7Sub(g0.v,g0.n);
          try{ if(g0) S.navUlt[g0.k]=S.view; }catch(e){} }
        else { const vs=gs.length?gs[0].v:[]; if(vs.length>1) r+=aj7Sub(vs,'Análise PCP'); } } }catch(e){}
    return r; }; }
{ const _v=vProgramacao; vProgramacao=function(){ const h=_v.apply(this,arguments); return h.replace(/<div class="rsm num prog-k">[\s\S]*?<\/div>/,''); }; }
/* lateral: com a Análise/Importar abertos pela Produção, o item marcado é a Produção (não "Importar dados"/"Análise PCP") */
function aj7Lateral(){ if(!aj7Ctx()) return; const nl=document.getElementById('navlist'); if(!nl) return;
  nl.querySelectorAll('[aria-current="page"]').forEach(b=>{ if(b.dataset.go==='anlbase'||b.dataset.mod==='analise') b.removeAttribute('aria-current'); });
  const p=nl.querySelector('[data-mod="producao"]'); if(p) p.setAttribute('aria-current','page'); }
{ const _r=render; render=function(){ try{ return _r.apply(this,arguments); } finally{ try{ aj7Lateral(); Promise.resolve().then(aj7Lateral); }catch(e){} } }; }
