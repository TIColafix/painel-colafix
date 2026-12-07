/* 07/12/2026 · Programação: marcar a ordem com cor (prefixo mko)
   Pedido: "tem como colocar um botão pra mim colocar uma cor aqui? vermelha e amarelo pastel (depois: "e verde") pra mim poder diferenciar as ordens que eu tenho que verificar".
   - Dois botões redondos na barra da ordem (vermelho, amarelo pastel). Clicar marca; clicar de novo na mesma cor tira.
   - Fica na ordem: marca:{cor:'verm'|'amar', em, por} (todos veem a mesma cor; aparece também no celular). Tirar = marca:null. Histórico da ordem anota.
   - A linha inteira fica com o fundo pastel e uma barra à esquerda. Filtro rápido no topo da Programação: "Marcadas" (mostra só as marcadas). */
"use strict";
const MKO={verm:{n:'Vermelho',t:'Marcar de vermelho'},amar:{n:'Amarelo',t:'Marcar de amarelo'},verd:{n:'Verde',t:'Marcar de verde'}}; /* verde: 07/12 "e verde" */
S.mko=S.mko||{so:false};
const mkoCor=o=>o&&o.marca&&MKO[o.marca.cor]?o.marca.cor:'';
const mkoPode=()=>{ try{ return dbPode().prod; }catch(e){ return false; } }; /* quem edita a Produção */
/* 07/12 ("botão pequeno e discreto"): um pontinho só; clicar abre vermelho · amarelo · sem cor ao lado, e fecha ao escolher */
function mkoBtns(o){ if(!mkoPode()) return ''; const c=mkoCor(o), ab=S.mko.ab===o._id;
  return `<span class="mko ${ab?'ab':''}"><button type="button" class="mko-t ${c}" data-act="mko-abre" data-id="${esc(o._id)}" title="${c?'Cor: '+MKO[c].n.toLowerCase()+' · trocar':'Marcar com cor'}" aria-label="Marcar a ordem com cor" aria-expanded="${ab}"></button>${ab?`<span class="mko-op">${Object.keys(MKO).map(k=>`<button type="button" class="mko-b ${k} ${c===k?'on':''}" data-act="mko" data-id="${esc(o._id)}" data-v="${k}" title="${MKO[k].n}" aria-label="${MKO[k].n}"></button>`).join('')}${c?`<button type="button" class="mko-x" data-act="mko" data-id="${esc(o._id)}" data-v="" title="Sem cor" aria-label="Sem cor">×</button>`:''}</span>`:''}</span>`; }
{ const _r=ordRow; ordRow=function(o){ let h=_r.apply(this,arguments); try{ const c=mkoCor(o);
    if(c) h=h.replace('<div class="orow ','<div class="orow mko-'+c+' ');
    h=h.replace('<span class="ofp">','<span class="ofp">'+mkoBtns(o));
  }catch(e){ console.warn('[marca ordem]',e); } return h; }; }
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act="mko-abre"]'); if(b){ ev.stopPropagation(); ev.preventDefault(); S.mko.ab=S.mko.ab===b.dataset.id?null:b.dataset.id; render(); return; }
  if(S.mko.ab&&!(ev.target.closest&&ev.target.closest('.mko'))){ S.mko.ab=null; render(); } },true);
document.addEventListener('click',async ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act="mko"]'); if(!b) return; ev.stopPropagation(); ev.preventDefault(); S.mko.ab=null;
  const o=(S.ordens||[]).find(x=>x._id===b.dataset.id); if(!o||!mkoPode()) return; const k=b.dataset.v, tira=!k||mkoCor(o)===k, agora=new Date().toISOString();
  const marca=tira?null:{cor:k,em:agora,por:S.uid||null};
  if(tira&&!mkoCor(o)){ render(); return; }
  const u={marca,hist:histAdd(o,tira?'Cor tirada':'Marcada de '+MKO[k].n.toLowerCase())};
  o.marca=marca; render(); /* aparece na hora */
  if(!(await ordUpd(o._id,u))){ o.marca=null; render(); } },true);
/* filtro "Marcadas" na Programação */
function mkoFiltro(){ const n=(S.ordens||[]).filter(o=>o.status==='aberta'&&mkoCor(o)).length; if(!n&&!S.mko.so) return '';
  return `<button type="button" class="mko-f ${S.mko.so?'on':''}" data-act="mko-so" aria-pressed="${S.mko.so}"><span class="mko-b verm"></span><span class="mko-b amar"></span><span class="mko-b verd"></span>Marcadas <b class="num">${n}</b>${S.mko.so?' · mostrar todas':''}</button>`; }
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act="mko-so"]'); if(!b) return; S.mko.so=!S.mko.so; render(); });
{ const _v=vProgramacao; vProgramacao=function(){ let h=_v.apply(this,arguments); try{ const f=mkoFiltro(); if(f){ const k='<div class="orow'; const i=h.indexOf(k); h=i>=0?h.slice(0,i)+'<div class="mko-fw">'+f+'</div>'+h.slice(i):f+h; }
    if(S.mko.so){ const t=document.createElement('template'); t.innerHTML=h; t.content.querySelectorAll('.orow').forEach(r=>{ if(!/\bmko-(verm|amar|verd)\b/.test(r.className)) r.remove(); }); const d=document.createElement('div'); d.appendChild(t.content); h=d.innerHTML; }
  }catch(e){ console.warn('[marca ordem] filtro',e); } return h; }; }
document.head.insertAdjacentHTML('beforeend',`<style id="mko-css">
.mko{display:inline-flex;gap:4px;align-items:center;margin-right:2px;vertical-align:middle}
.mko-t{width:18px;height:18px;border-radius:50%;border:1.5px solid #C5CED3;background:transparent;cursor:pointer;padding:0;opacity:.75}
.mko-t:hover,.mko.ab .mko-t{opacity:1;border-color:#8A99A3}.mko-t.verm{background:#E57373;border-color:#E57373;opacity:1}.mko-t.amar{background:#F2C94C;border-color:#F2C94C;opacity:1}.mko-t.verd{background:#6FBF8E;border-color:#6FBF8E;opacity:1}
.mko-op{display:inline-flex;gap:4px;align-items:center;padding:2px 4px;border:1px solid var(--line);border-radius:999px;background:var(--surface)}
.mko-b{width:16px;height:16px;border-radius:50%;border:1.5px solid transparent;cursor:pointer;padding:0;display:inline-block;vertical-align:middle}
.mko-b.verm{background:#F2A7A3}.mko-b.amar{background:#F7DC86}.mko-b.verd{background:#A8DDB9}.mko-b.on{border-color:#1B3A4B}.mko-b:hover{transform:scale(1.12)}
.mko-x{width:16px;height:16px;border:0;background:transparent;color:var(--muted);font-size:15px;line-height:14px;cursor:pointer;padding:0}
.orow.mko-verm{background:#FDECEB!important;box-shadow:inset 5px 0 0 #E57373}
.orow.mko-amar{background:#FFF7D6!important;box-shadow:inset 5px 0 0 #F2C94C}
.orow.mko-verd{background:#E6F5EC!important;box-shadow:inset 5px 0 0 #6FBF8E}
.mko-fw{margin:4px 0 8px}
.mko-f{display:inline-flex;align-items:center;gap:6px;font:inherit;font-size:13px;font-weight:600;border:1px solid var(--line);background:var(--surface);border-radius:999px;padding:5px 12px 5px 6px;cursor:pointer;color:var(--ink)}
.mko-f .mko-b{width:12px;height:12px;cursor:inherit}.mko-f.on{background:var(--teal-strong);border-color:var(--teal-strong);color:#fff}
@media (max-width:760px){ .mko-t{width:22px;height:22px} .mko-b,.mko-x{width:22px;height:22px} }
</style>`);
