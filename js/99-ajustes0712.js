/* 07/12/2026 · pedidos de ajuste do painel (prefixo aj7)
   1. [Painel da produção] "pode tirar esse painel não tem necessidade" → a aba Painel (prodpainel) sai da Produção; quem cair nela (link antigo,
      clique no módulo) vai para a Programação.
   2. [Programação] "análise pcp pode vir pra cá" → aba "Análise PCP" nas abas da Produção, logo depois de Programação (abre O que precisa produzir;
      só para quem pode ver a Análise).
   3. [Programação] "pode tirar os cards de cima não tem necessidade" → saem os cartões Abertas · Para hoje · Pendente · Sem linha (as ordens sem linha
      continuam no aviso da fila logo abaixo). */
"use strict";
VIEWS.prodanl={nome:'Análise PCP',ic:'analise',mob:'Análise'}; CRUMB.prodanl='Análise PCP';
const aj7AnlOk=()=>{ try{ return viewOk('anlest'); }catch(e){ return false; } };
{ const _mt=mTabs; mTabs=function(m){ let r=_mt.apply(this,arguments); try{ if(m&&m.id==='producao'&&Array.isArray(r)){ r=r.filter(v=>v!=='prodpainel');
      if(aj7AnlOk()&&r.includes('programacao')&&!r.includes('prodanl')){ r=r.slice(); r.splice(r.indexOf('programacao')+1,0,'prodanl'); } } }catch(e){} return r; }; }
{ const _go=go; go=function(v){ if(v==='prodanl') v=aj7AnlOk()?'anlest':'programacao'; else if(v==='prodpainel') v='programacao'; return _go.apply(this,[v].concat([].slice.call(arguments,1))); }; }
{ const _r=render; render=function(){ if(S.view==='prodpainel') S.view='programacao'; else if(S.view==='prodanl') S.view=aj7AnlOk()?'anlest':'programacao'; return _r.apply(this,arguments); }; }
{ const _v=vProgramacao; vProgramacao=function(){ const h=_v.apply(this,arguments); return h.replace(/<div class="rsm num prog-k">[\s\S]*?<\/div>/,''); }; }
