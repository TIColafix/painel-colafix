/* Painel Colafix · 99e-favoritos.js — 21/12/2026 ("tenho como deixar um favoritos nessa lateral? programação, silos, almox e expedição…
   pode ser uma estrela onde eu aperte e vai para o módulo favoritos").
   ☆ ao lado do nome da tela (no topo): aperta → a tela entra em "★ Favoritos", no alto do menu da lateral; aperta de novo (★) → sai.
   Cada login tem os seus, em todos os aparelhos: perfis/{uid}.favs = [id da tela]. Só muda o menu: não dá nem tira acesso
   (tela sem permissão não aparece). */
"use strict";
S.favs=[]; let favLido=false;
const favLoc=()=>'favs:'+(S.uid||'');
setInterval(()=>{ if(favLido||!S.db||!S.uid||!S.acs||!S.acs.pronto) return; favLido=true;
  try{ const l=JSON.parse(localStorage.getItem(favLoc())||'null'); if(Array.isArray(l)) S.favs=l; }catch(e){}
  S.db.doc('perfis/'+S.uid).get().then(g=>{ const f=g&&g.exists&&g.data().favs; if(Array.isArray(f)){ S.favs=f; try{ localStorage.setItem(favLoc(),JSON.stringify(f)); }catch(e){} } renderNav(); }).catch(e=>{ console.warn('[favoritos]',e); }); },500);
async function favSalva(){ try{ localStorage.setItem(favLoc(),JSON.stringify(S.favs)); }catch(e){} try{ await S.db.doc('perfis/'+S.uid).set({favs:S.favs},{merge:true}); }catch(e){ erro(e); } }
const favOk=v=>{ try{ return !!(VIEWS[v]&&viewOk(v)); }catch(e){ return false; } };
const favNome=v=>{ const mi=(typeof modDe==='function')?modDe(v):null, m=mi?MODS.find(x=>x.id===mi):null, n=(VIEWS[v]&&VIEWS[v].nome)||v;
  /* "Diário de bordo / Diário de bordo" vira só o nome; telas com nome genérico levam o do módulo junto */
  return m&&m.nome&&m.nome!==n&&/^(Painel|Visão geral|Resumo|Geral|Início|Lista|Relatório|Ajustes|Tela|TV|Indicadores|Histórico)$/i.test(n.trim())?m.nome+' · '+n:n; };
const favStar='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/></svg>';
function favBloco(){ const xs=S.favs.filter(favOk); if(!xs.length) return '';
  return `<div class="fav-b"><div class="fav-h">${favStar}<span>Favoritos</span></div>${xs.map(v=>`<button class="navbtn fav-i" data-go="${v}" ${S.view===v?'aria-current="page"':''}>${ic((VIEWS[v]&&VIEWS[v].ic)||'grid')}<span>${esc(favNome(v))}</span></button>`).join('')}</div>`; }
{ const _rn=renderNav; renderNav=function(){ const r=_rn.apply(this,arguments);
  try{ const nl=$('#navlist'); if(nl){ const h=favBloco(), velho=nl.querySelector(':scope>.fav-b'); if(!h){ if(velho) velho.remove(); }
      else if(!velho||velho.__h!==h){ const d=document.createElement('div'); d.innerHTML=h; const novo=d.firstElementChild; novo.__h=h; if(velho) velho.replaceWith(novo); else nl.prepend(novo); } }
    const cr=$('#crumb'); if(cr&&S.view&&VIEWS[S.view]&&!cr.querySelector('.fav-st')){ const on=S.favs.includes(S.view);
      cr.insertAdjacentHTML('beforeend',`<button class="fav-st${on?' on':''}" data-act="fav-tg" type="button" title="${on?'Tirar dos favoritos':'Pôr nos favoritos (aparece no alto do menu)'}" aria-pressed="${on}">${favStar}<span>${on?'Favorito':'Favoritar'}</span></button>`); } }catch(e){ console.warn('[favoritos]',e); }
  return r; }; }
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act="fav-tg"]'); if(!b||!S.uid) return; ev.preventDefault();
  const v=S.view; if(!v) return; const on=S.favs.includes(v); S.favs=on?S.favs.filter(x=>x!==v):S.favs.concat([v]);
  const cr=$('#crumb'), st=cr&&cr.querySelector('.fav-st'); if(st) st.remove(); renderNav(); favSalva();
  try{ toast(on?'Saiu dos favoritos':'★ Nos favoritos: fica no alto do menu'); }catch(e){} });
document.head.insertAdjacentHTML('beforeend',`<style>
.fav-b{margin:2px 0 10px;padding-bottom:8px;border-bottom:1px solid rgba(255,255,255,.12)}
.fav-h{display:flex;align-items:center;gap:8px;padding:6px 12px 4px;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#f5c542}
.fav-h svg{width:14px;height:14px;fill:#f5c542;stroke:none}
.fav-st{display:inline-flex;align-items:center;gap:5px;margin-left:12px;padding:3px 9px;border:1px solid var(--line,#d6dde3);border-radius:999px;background:transparent;color:var(--muted,#6b7a86);font:600 12px/1.2 inherit;cursor:pointer;vertical-align:middle}
.fav-st svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2}
.fav-st:hover{border-color:#e0a800;color:#9a7300}
.fav-st.on{border-color:#e0a800;background:#fff7d6;color:#8a6500}.fav-st.on svg{fill:#f5c542;stroke:#c99700}
</style>`);
/* ===FIM FAVORITOS=== */
