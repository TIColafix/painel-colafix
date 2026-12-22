/* Painel Colafix · 99g-supchat.js — 21/12/2026 16h55 ("incluir um chat que nem o da separação para falar com o meu login e o do Marcelo ·
   tipo um grupo"). Grupo único "Produção": o tablet do supervisor (cargo supprod), a administradora e quem ela marcar em Participantes.
   supchat/{id} = {txt, em, por(uid), nome}. Participantes: config/supchat.membros = [uid]. Lido até: perfis/{uid}.supchatLido (e no aparelho).
   No tablet do supervisor: aba "Conversa". No painel de quem participa: botão "Produção" no canto de baixo, com o número de não lidas. */
"use strict";
S.sc={msgs:null,membros:null,aberto:false,part:false,lido:'',lidoLido:false,ult:'',vistos:null};
const scEhSup=()=>{ try{ return typeof spOn==='function'&&spOn(); }catch(e){ return false; } };
function scMembro(){ try{ if(!S.uid||!S.acs||!S.acs.pronto) return false; if(S.acs.dono||scEhSup()) return true; return !!(S.sc.membros&&S.sc.membros.includes(S.uid)); }catch(e){ return false; } }
const scNome=()=>{ const n=(S.nomes&&S.nomes[S.uid])||(S.acs&&S.acs.doc&&S.acs.doc.nome)||'Alguém'; return scEhSup()&&!/supervis/i.test(n)?n+' · supervisor':n; };
let scLig=false, scCfgLig=false;
setInterval(()=>{ if(!S.db||!S.uid||!S.acs||!S.acs.pronto) return;
  if(!scCfgLig){ scCfgLig=true; inscrever('supchatcfg',()=>S.db.doc('config/supchat'),g=>{ S.sc.membros=(g&&g.exists&&(g.data()||{}).membros)||[]; scUi(); }); }
  if(!S.sc.lidoLido){ S.sc.lidoLido=true; try{ S.sc.lido=localStorage.getItem('supchat.lido:'+S.uid)||''; }catch(e){} S.db.doc('perfis/'+S.uid).get().then(g=>{ const l=g&&g.exists&&(g.data()||{}).supchatLido||''; if(l>S.sc.lido) S.sc.lido=l; scUi(); }).catch(()=>{}); }
  if(!scLig&&scMembro()){ scLig=true; inscrever('supchat',()=>S.db.collection('supchat').orderBy('em','desc').limit(200),snap=>{ const xs=snap.docs.map(d=>Object.assign({_id:d.id},d.data())).sort((a,b)=>String(a.em).localeCompare(String(b.em))); scNovas(xs); S.sc.msgs=xs; scUi(); if(scEhSup()) try{ rerenderTt(); }catch(e){} }); }
  scUi(); },1000);
function scNaoLidas(){ const l=S.sc.lido||''; return (S.sc.msgs||[]).filter(m=>m.por!==S.uid&&String(m.em)>l).length; }
function scNovas(xs){ const v=S.sc.vistos; S.sc.vistos=new Set(xs.map(m=>m._id)); if(!v) return; const nv=xs.filter(m=>!v.has(m._id)&&m.por!==S.uid); if(!nv.length) return;
  const aberto=scEhSup()?(S.sp&&S.sp.aba==='conversa'):S.sc.aberto; if(aberto&&document.visibilityState==='visible'){ scMarcaLido(); return; }
  try{ if(typeof ttBip==='function') ttBip(); }catch(e){} try{ const m=nv[nv.length-1]; toast('💬 '+(m.nome||'Mensagem')+': '+String(m.txt||'').slice(0,80)); }catch(e){} }
function scMarcaLido(){ const xs=S.sc.msgs||[]; const u=xs.length?xs[xs.length-1].em:''; if(!u||u<=(S.sc.lido||'')) return; S.sc.lido=u; try{ localStorage.setItem('supchat.lido:'+S.uid,u); }catch(e){}
  clearTimeout(scMarcaLido._t); scMarcaLido._t=setTimeout(()=>{ S.db.doc('perfis/'+S.uid).set({supchatLido:S.sc.lido},{merge:true}).catch(()=>{}); },1500); }
async function scEnvia(txt){ txt=String(txt||'').trim().slice(0,500); if(!txt||!S.db) return false;
  try{ await S.db.collection('supchat').add({txt,em:new Date().toISOString(),por:S.uid,nome:scNome()}); return true; }catch(e){ console.warn('[conversa]',e); toast('Não foi possível enviar. Confira a internet.'); return false; } }
const scHm=iso=>{ const d=new Date(iso); if(isNaN(d)) return ''; const h=(typeof hojeStr==='function'?hojeStr():''), dd=d.toISOString().slice(0,10); const hh=pad(d.getHours())+':'+pad(d.getMinutes());
  const loc=new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10); return loc===h?hh:loc.slice(8,10)+'/'+loc.slice(5,7)+' '+hh; };
function scMsgsH(){ const xs=S.sc.msgs; if(!xs) return '<div class="pch-vz">Carregando a conversa…</div>'; if(!xs.length) return '<div class="pch-vz">Nenhuma mensagem ainda. Escreva para o grupo da produção.</div>';
  let ant=''; return xs.map(m=>{ const eu=m.por===S.uid, mesmo=ant===m.por; ant=m.por; return `<div class="pch-m${eu?' eu':''}${mesmo?' seg':''}">${!eu&&!mesmo?`<b>${esc(m.nome||'')}</b>`:''}<p>${esc(m.txt||'')}</p><small>${scHm(m.em)}</small></div>`; }).join(''); }
function scMembrosTxt(){ const ids=new Set((S.sc.membros||[]).concat(S.acs&&S.acs.dono?[S.uid]:[])); const ns=[...ids].map(id=>(S.nomes&&S.nomes[id])||'').filter(Boolean); return ['Supervisor (tablet)'].concat(ns).join(', '); }
function scPartH(){ if(!(S.acs&&S.acs.dono)) return ''; const L=((S.acs.lista)||[]).filter(a=>a._id&&a._id!==S.uid&&a.ativo!==false&&a.perfil!=='supprod'&&!['tv','tvbordo','tvtodas','posto','chamados','oficina','nexus','motorista','tablet'].includes(a.perfil));
  L.sort((a,b)=>String((S.nomes&&S.nomes[a._id])||a.nome||'').localeCompare(String((S.nomes&&S.nomes[b._id])||b.nome||'')));
  return `<div class="pch-part"><b>Quem participa do grupo</b><small>Você e o tablet do supervisor sempre participam. Marque quem mais entra (ex.: Marcelo).</small><div>${L.map(a=>{ const n=(S.nomes&&S.nomes[a._id])||a.nome||a.usuario||a._id; return `<label><input type="checkbox" data-pch-m="${esc(a._id)}" ${(S.sc.membros||[]).includes(a._id)?'checked':''}> ${esc(n)}</label>`; }).join('')||'<small>Nenhum outro login.</small>'}</div></div>`; }
/* ---------- painel normal: botão no canto + janela ---------- */
function scUi(){ try{ let b=document.getElementById('pch-bt'); const mostra=scMembro()&&!scEhSup()&&!(typeof ttAtivo==='function'&&ttAtivo())&&!document.body.classList.contains('tv')&&!/[?&]tv=/.test(location.search);
    if(!mostra){ if(b) b.remove(); const j=document.getElementById('pch-jan'); if(j) j.remove(); return; }
    const n=scNaoLidas();
    if(!b){ b=document.createElement('button'); b.id='pch-bt'; b.type='button'; b.dataset.act='pch-abre'; document.body.appendChild(b); }
    const hb=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg><span>Produção</span>${n?`<em>${n}</em>`:''}`; if(b.__h!==hb){ b.innerHTML=hb; b.__h=hb; b.setAttribute('aria-label','Conversa da produção'+(n?' · '+n+' não lidas':'')); }
    b.classList.toggle('tem',!!n);
    let j=document.getElementById('pch-jan');
    if(!S.sc.aberto){ if(j) j.remove(); return; }
    if(!j){ j=document.createElement('section'); j.id='pch-jan'; j.setAttribute('aria-label','Conversa da produção');
      j.innerHTML=`<header><div><b>Produção</b><small id="pch-quem"></small></div><span>${S.acs&&S.acs.dono?'<button type="button" class="pch-lk" data-act="pch-part">Participantes</button>':''}<button type="button" class="pch-x" data-act="pch-fecha" aria-label="Fechar">×</button></span></header><div id="pch-pt"></div><div class="pch-msgs" id="pch-msgs"></div><form class="pch-in" data-pch-form><input id="pch-txt" type="text" maxlength="500" placeholder="Escrever para o grupo…" autocomplete="off" aria-label="Mensagem"><button type="submit">Enviar</button></form>`;
      document.body.appendChild(j); setTimeout(()=>{ const t=document.getElementById('pch-txt'); if(t) t.focus(); },30); }
    const q=j.querySelector('#pch-quem'), tq=scMembrosTxt(); if(q.textContent!==tq) q.textContent=tq;
    const pt=j.querySelector('#pch-pt'), hp=S.sc.part?scPartH():''; if(pt.__h!==hp){ pt.innerHTML=hp; pt.__h=hp; }
    const ms=j.querySelector('#pch-msgs'), hm=scMsgsH(); if(ms.__h!==hm){ const fim=ms.scrollTop+ms.clientHeight>=ms.scrollHeight-40||!ms.__h; ms.innerHTML=hm; ms.__h=hm; if(fim) ms.scrollTop=ms.scrollHeight; }
    if(document.visibilityState==='visible') scMarcaLido(); }catch(e){ console.warn('[conversa]',e); } }
{ const _r=render; render=function(){ const x=_r.apply(this,arguments); try{ scUi(); }catch(e){} return x; }; }
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act^="pch-"]'); if(!b) return; const a=b.dataset.act;
  if(a==='pch-abre'){ S.sc.aberto=!S.sc.aberto; scUi(); return; } if(a==='pch-fecha'){ S.sc.aberto=false; scUi(); return; } if(a==='pch-part'){ S.sc.part=!S.sc.part; scUi(); return; } });
document.addEventListener('submit',async ev=>{ const f=ev.target; if(!f||!f.hasAttribute||!(f.hasAttribute('data-pch-form')||f.hasAttribute('data-scs-form'))) return; ev.preventDefault();
  const t=f.querySelector('input'); const v=t.value; if(!v.trim()) return; t.value=''; if(f.hasAttribute('data-scs-form')&&S.sp) S.sp.scTxt=''; const ok=await scEnvia(v); if(!ok){ t.value=v; } t.focus(); });
document.addEventListener('change',async ev=>{ const t=ev.target; if(!t||!t.dataset||t.dataset.pchM===undefined||!(S.acs&&S.acs.dono)) return; const id=t.dataset.pchM;
  const m=new Set(S.sc.membros||[]); if(t.checked) m.add(id); else m.delete(id); S.sc.membros=[...m]; try{ await S.db.doc('config/supchat').set({membros:S.sc.membros},{merge:true}); }catch(e){ erro(e); } scUi(); });
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') scUi(); });
/* ---------- tablet do supervisor: aba Conversa ---------- */
if(typeof spAbas!=='undefined') spAbas.push(['conversa','Conversa']);
function scBadge(){ const n=scNaoLidas(); return n&&!(S.sp&&S.sp.aba==='conversa')?` <small class="spv-bdg crit">${n}</small>`:''; }
function spConversa(){ if(S.sp) S.sp.scTxt=S.sp.scTxt||''; setTimeout(()=>{ const m=document.getElementById('scs-msgs'); if(m) m.scrollTop=m.scrollHeight; scMarcaLido(); },20);
  return `<section class="scs"><header><b>Produção</b><small>${esc(scMembrosTxt())}</small></header><div class="scs-msgs" id="scs-msgs">${scMsgsH()}</div>
    <form class="scs-in" data-scs-form><input id="scs-txt" type="text" maxlength="500" placeholder="Escrever para o grupo…" autocomplete="off" aria-label="Mensagem" value="${esc((S.sp&&S.sp.scTxt)||'')}"><button type="submit">Enviar</button></form></section>`; }
document.addEventListener('input',ev=>{ const t=ev.target; if(t&&t.id==='scs-txt'&&S.sp){ S.sp.scTxt=t.value; if(S.tt) S.tt.ult=Date.now(); } });
/* com a aba Conversa aberta, o campo de texto não é apagado pelo redesenho */
{ const _rt=rerenderTt; rerenderTt=function(){ const a=document.activeElement; if(a&&a.id==='scs-txt'){ const m=document.getElementById('scs-msgs'), h=scMsgsH(); if(m&&m.__h!==h){ m.innerHTML=h; m.__h=h; m.scrollTop=m.scrollHeight; scMarcaLido(); } return; } return _rt.apply(this,arguments); }; }
document.head.insertAdjacentHTML('beforeend',`<style>
#pch-bt{position:fixed;right:18px;bottom:18px;z-index:900;display:flex;align-items:center;gap:8px;padding:11px 16px;border-radius:999px;border:0;background:#0f2b3d;color:#fff;font:inherit;font-weight:700;font-size:15px;cursor:pointer;box-shadow:0 6px 20px rgba(15,43,61,.25)}
#pch-bt svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round}#pch-bt em{font-style:normal;background:#e24b4a;color:#fff;border-radius:999px;min-width:22px;height:22px;display:inline-grid;place-items:center;font-size:12px;padding:0 6px}
#pch-bt.tem{background:#b3261e}
#pch-jan{position:fixed;right:18px;bottom:76px;z-index:901;width:min(400px,calc(100vw - 36px));height:min(560px,calc(100vh - 120px));display:flex;flex-direction:column;background:var(--surface,#fff);color:var(--ink,#13293a);border:1px solid var(--line,#dfe6eb);border-radius:18px;box-shadow:0 18px 50px rgba(15,43,61,.22);overflow:hidden}
#pch-jan header{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:12px 14px;background:#0f2b3d;color:#fff}#pch-jan header b{font-size:16px;display:block}#pch-jan header small{font-size:12px;opacity:.8}
#pch-jan header span{display:flex;gap:6px;align-items:center}.pch-x{background:transparent;border:0;color:#fff;font-size:26px;line-height:1;cursor:pointer;padding:0 4px}.pch-lk{background:rgba(255,255,255,.14);border:0;color:#fff;border-radius:8px;padding:6px 10px;font:inherit;font-size:12px;font-weight:700;cursor:pointer}
.pch-part{padding:10px 14px;border-bottom:1px solid var(--line,#e3e9ed);max-height:190px;overflow:auto;font-size:14px}.pch-part small{display:block;color:var(--muted,#6b7a86);margin:2px 0 6px}.pch-part label{display:flex;gap:8px;align-items:center;padding:3px 0}
.pch-msgs,.scs-msgs{flex:1;overflow:auto;padding:12px 14px;display:flex;flex-direction:column;gap:6px;background:var(--surface-2,#f6f8f9)}
.pch-m{max-width:82%;align-self:flex-start;background:#fff;border:1px solid #e3e9ed;border-radius:14px 14px 14px 4px;padding:7px 11px}.pch-m.seg{margin-top:-2px}
.pch-m.eu{align-self:flex-end;background:#0f2b3d;color:#fff;border-color:#0f2b3d;border-radius:14px 14px 4px 14px}.pch-m b{display:block;font-size:12px;color:#185fa5;margin-bottom:2px}
.pch-m p{margin:0;white-space:pre-wrap;word-wrap:break-word;font-size:15px;line-height:1.35}.pch-m small{display:block;text-align:right;font-size:11px;opacity:.6;margin-top:2px}
.pch-vz{margin:auto;color:var(--muted,#6b7a86);text-align:center;font-size:14px;padding:20px}
.pch-in,.scs-in{display:flex;gap:8px;padding:10px;border-top:1px solid var(--line,#e3e9ed);background:var(--surface,#fff)}
.pch-in input,.scs-in input{flex:1;min-width:0;border:1.5px solid var(--line,#d6dde3);border-radius:12px;padding:10px 12px;font:inherit;font-size:15px;background:var(--surface,#fff);color:inherit}
.pch-in button,.scs-in button{border:0;border-radius:12px;background:#1d7a5c;color:#fff;font:inherit;font-weight:800;padding:0 16px;cursor:pointer}
.scs{display:flex;flex-direction:column;border:2px solid var(--cq-ln,#d6dde3);border-radius:16px;overflow:hidden;background:var(--cq-card,#fff);min-height:430px;flex:1}
.scs header{padding:12px 16px;border-bottom:1px solid #e3e9ed}.scs header b{font-size:20px;display:block}.scs header small{color:#5e6e7a}
.scs .pch-m p{font-size:18px}.scs-in input{font-size:19px;padding:14px}.scs-in button{font-size:19px;padding:0 26px;min-height:56px}
.cq.esc .scs,.cq.esc .scs-in{background:#162633;border-color:#2b4152}.cq.esc .scs-msgs{background:#0f1d28}.cq.esc .pch-m{background:#1b2d3b;border-color:#2b4152;color:#e8eef2}.cq.esc .pch-m.eu{background:#1d7a5c}.cq.esc .scs-in input{background:#0f1d28;color:#e8eef2;border-color:#2b4152}
@media print{#pch-bt,#pch-jan{display:none}}
</style>`);
/* ===FIM CONVERSA=== */
