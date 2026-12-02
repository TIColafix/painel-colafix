/* Painel Colafix · 96-ajustes0212.js (pedidos de ajuste de 02/12/2026).
   1. "Equipe e cargos · a pesquisa não está funcionando": as buscas do topo ("Buscar…", tecla /) e da lateral ("Pesquisar…", Ctrl+K)
      da administradora não achavam as pessoas da equipe (só ordens, fichas, itens e funcionários do RH). Agora acham quem tem acesso
      ao painel pelo nome, usuário ou cargo; tocar abre Equipe e cargos já filtrado por essa pessoa. A caixa de busca da própria
      tela (Procurar pessoa, usuário ou cargo…) já funcionava e não mudou. Prefixo `aj12`.
   (A logo espremida na lateral recolhida foi corrigida no css/moldura.css; a prévia do link no index.html.) */
"use strict";
function aj12Pessoas(q){ try{ if(!(S.acs&&S.acs.dono)) return []; const ws=tpNorm(q).trim().split(/\s+/).filter(Boolean); if(!ws.length) return [];
  return (S.acs.lista||[]).filter(eqVis).map(d=>{ const nome=acsNome(d._id), u=eqUsuario(d._id), cargo=pnlPerfilNome(d.perfil||'outro'); return {d,nome,u,cargo,txt:tpNorm([nome,u,u?'@'+u:'',cargo].join(' '))}; })
    .filter(x=>ws.every(w=>x.txt.includes(w))).sort((a,b)=>a.nome.localeCompare(b.nome)).slice(0,5)
    .map(x=>({g:'Equipe do painel',t:x.nome,s:[x.u?'@'+x.u:'',x.cargo,x.d.ativo===false?'bloqueado':''].filter(Boolean).join(' · '),k:'aj12p',id:x.d._id,q:x.nome})); }catch(e){ console.warn('[busca equipe]',e); return []; } }
{ const _b=tpBusca; tpBusca=function(q){ const r=_b.apply(this,arguments)||[]; if(String(q||'').trim().length<2) return r; return aj12Pessoas(q).concat(r); }; }
{ const _a=tpAbrir; tpAbrir=function(x){ if(x&&x.k==='aj12p'){ S.tp.pop=null; try{ tpFechaPop(); }catch(e){} const E=S.eq; E.aba='pessoas'; E.fil=''; E.q=x.q||''; go('acessos'); return; } return _a.apply(this,arguments); }; }
