/* 89 · Menu lateral mais rápido e que recolhe (16/11, pedido "o menu lateral demora muito para carregar e deixe a opção de deixar ela fechado para dar mais espaço").
   - Antes o menu era refeito do zero a cada dado que chegava do banco (dezenas de vezes ao abrir). Agora: na administradora o menu
     de base não é desenhado só para ser trocado em seguida (`S._navSkip`) e o menu em grupos só é trocado quando muda (js/56).
   - Abrir o painel: o último menu deste aparelho aparece na hora (`localStorage colafix.navCache`, só os nomes das telas),
     enquanto o acesso carrega; some quando o menu de verdade é desenhado.
   - Recolher: botão no pé da lateral (`#side-min`); recolhida, a lateral fica com a logo da Colafix (pequena) e só os ícones (68 px) e o nome aparece ao passar o mouse.
     Lembrado no aparelho (`localStorage colafix.sideMin`). Prefixo `sm-`. */
const SM_KEY='colafix.sideMin', NC_KEY='colafix.navCache';
function smLer(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
function smGrava(k,v){ try{ if(v==null) localStorage.removeItem(k); else localStorage.setItem(k,v); }catch(e){} }
function smAplica(){ const on=smLer(SM_KEY)==='1'; document.body.classList.toggle('side-min',on); const b=document.getElementById('side-min');
  if(b){ b.innerHTML=(on?'<span class="sm-ar">»</span>':'<span class="sm-ar">«</span>')+'<span>'+(on?'Abrir menu':'Recolher menu')+'</span>'; b.title=on?'Abrir o menu lateral':'Recolher o menu lateral (fica só com os ícones)'; b.setAttribute('aria-pressed',on); } }
function smBotao(){ if(document.getElementById('side-min')) return; const aj=document.getElementById('nav-ajustes'); if(!aj) return;
  const b=document.createElement('button'); b.id='side-min'; b.type='button'; b.className='navbtn sm-bt'; aj.after(b); smAplica(); }
function smTitulos(){ document.querySelectorAll('.side .navbtn').forEach(b=>{ const t=(b.textContent||'').trim(); if(t&&b.id!=='side-min') b.title=t; }); }
/* menu salvo: aparece na hora, enquanto o acesso carrega */
(function(){ const nl=document.getElementById('navlist'); if(!nl||nl.firstElementChild) return; let c=null; try{ c=JSON.parse(smLer(NC_KEY)||'null'); }catch(e){}
  if(c&&c.h){ nl.innerHTML=c.h; nl.classList.add('nav-cache'); if(c.adm) document.body.classList.add('sbg-adm'); } })();
{ const _rn=renderNav; renderNav=function(){ let adm=false; try{ adm=sbPerfil()==='adm'; }catch(e){}
    /* 30/11 (vídeo "viu o jeito que a lateral pisca?"): fora da administradora, a lista de módulos era refeita a cada desenho e as telas
       de baixo (Agendamentos, Diário de bordo) eram tiradas e postas de novo em seguida. Se a lista de módulos não mudou, não refaz. */
    let pula=adm; if(!adm){ try{ const p=sbPerfil(); const nl=document.getElementById('navlist');
      if(p!=='rh'&&p!=='gx'&&nl){ const base=modsVis().map(x=>x.id+(S.mod===x.id&&S.view!=='ajustes'&&S.view!=='itens'&&S.view!=='acessos'?'*':'')+x.nome).join('|');
        if(base===S._navBase&&nl.firstElementChild&&!nl.classList.contains('nav-cache')&&nl.querySelector('[data-mod]')) pula=true; S._navBase=base; } }catch(e){} }
    S._navSkip=pula; try{ _rn.apply(this,arguments); } finally{ S._navSkip=false; }
    try{ const nl=document.getElementById('navlist'); if(nl){ nl.classList.remove('nav-cache'); if(nl.firstElementChild){ const h=nl.innerHTML; if(h!==renderNav._ult){ renderNav._ult=h; smGrava(NC_KEY,JSON.stringify({h:h.replace(/\s*aria-current="page"/g,''),adm})); } } }
      smBotao(); smTitulos(); }catch(e){ console.warn('[menu lateral]',e); } }; }
smBotao(); smAplica();
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('#side-min'); if(!b) return; ev.preventDefault(); ev.stopPropagation();
  smGrava(SM_KEY,document.body.classList.contains('side-min')?null:'1'); smAplica(); try{ window.dispatchEvent(new Event('resize')); }catch(e){} },true);
document.head.insertAdjacentHTML('beforeend',`<style id="sm-css">
#navlist.nav-cache{pointer-events:none;opacity:.75}
.side .sm-bt{flex-shrink:0;color:rgba(255,255,255,.62);font-size:12.5px;margin-top:2px}.side .sm-bt:hover{color:#fff}
.sm-ar{display:inline-flex;width:20px;justify-content:center;font-size:16px;line-height:1}
@media (min-width:901px){
 body.side-min .side{width:68px;padding-left:6px;padding-right:6px}
 body.side-min .side .brand{justify-content:center;padding-left:0;padding-right:0}
 body.side-min .side .brand{flex-direction:column;gap:5px;margin:0 -6px;width:auto}
 body.side-min .side .brand>*:not(img){display:none!important}
 body.side-min .side .brand>img:not(.assin){display:block!important;width:56px;max-width:56px;height:auto;margin:0 auto}
 body.side-min .side .modulo,body.side-min .side #gxs,body.side-min .side .gxg-sub{display:none}
 body.side-min .side .navbtn{justify-content:center;padding-left:0;padding-right:0;gap:0}
 body.side-min .side .navbtn>span:not(.sm-ar),body.side-min .side .navbtn small,body.side-min .side .navbtn .badge{display:none}
 body.side-min .side .navbtn{font-size:0}
 body.side-min .side .navbtn svg{width:20px;height:20px;flex-shrink:0}
 body.side-min .side .sm-bt .sm-ar{font-size:18px}
 /* 17/11: recolhida sem nada cortado e o topo na cor da lateral */
 body.side-min .side{overflow-x:hidden}
 body.side-min .side #navlist{overflow-x:hidden}
 body.side-min .side .gxe-h{display:none}
 body.side-min .side .brand{background:transparent;box-shadow:none;border-bottom:1px solid rgba(255,255,255,.12);margin:0 -6px 6px}
 body.side-min .side .brand>img:not(.assin){content:url(icons/logo-colafix-escuro.png);width:58px;max-width:58px}
 body.side-min .side .navbtn{position:relative}
 body.side-min .side .navbtn .badge{display:inline-flex!important;position:absolute;top:2px;right:3px;min-width:16px;height:16px;padding:0 4px;font-size:10px;line-height:16px;justify-content:center;border-radius:8px}
}
</style>`);
/* 02/12/2026 ("tem como abrir e recolher o módulo nessa lateral?"): cada módulo que tem telas embaixo (Agendamentos, Diário de bordo…)
   ganha uma setinha ▾ no fim do botão; tocar nela recolhe/abre só as telas daquele módulo, sem trocar de tela.
   Lembrado no aparelho (localStorage colafix.navFech = ids recolhidos). Prefixo `nf-`. */
const NF_KEY='colafix.navFech';
function nfLer(){ try{ return JSON.parse(smLer(NF_KEY)||'[]')||[]; }catch(e){ return []; } }
function nfAplica(){ const nl=document.getElementById('navlist'); if(!nl) return; const fe=new Set(nfLer());
  nl.querySelectorAll('.navbtn[data-mod]').forEach(b=>{ const sub=b.nextElementSibling; if(!sub||!sub.classList.contains('gxg-sub')) return; const id=b.dataset.mod, f=fe.has(id);
    let t=b.querySelector('.nf-tg'); if(!t){ t=document.createElement('span'); t.className='nf-tg'; t.setAttribute('role','button'); t.tabIndex=0; t.dataset.navtog=id; b.appendChild(t); }
    t.textContent=''; t.dataset.f=f?'1':''; t.setAttribute('aria-expanded',String(!f)); t.setAttribute('aria-label',(f?'Abrir':'Recolher')+' as telas de '+(b.textContent||'').trim()); t.title=f?'Abrir as telas deste módulo':'Recolher as telas deste módulo';
    if(sub.hidden!==f) sub.hidden=f; b.classList.toggle('nf-fech',f); }); }
function nfToca(id){ const fe=new Set(nfLer()); if(fe.has(id)) fe.delete(id); else fe.add(id); smGrava(NF_KEY,fe.size?JSON.stringify([...fe]):null); nfAplica(); }
document.addEventListener('click',ev=>{ const t=ev.target.closest&&ev.target.closest('[data-navtog]'); if(!t) return; ev.preventDefault(); ev.stopPropagation(); nfToca(t.dataset.navtog); },true);
document.addEventListener('keydown',ev=>{ const t=ev.target.closest&&ev.target.closest('[data-navtog]'); if(!t||(ev.key!=='Enter'&&ev.key!==' ')) return; ev.preventDefault(); ev.stopPropagation(); nfToca(t.dataset.navtog); },true);
(function(){ const nl=document.getElementById('navlist'); if(!nl) return; let ag=0; new MutationObserver(()=>{ if(ag) return; ag=1; requestAnimationFrame(()=>{ ag=0; nfAplica(); }); }).observe(nl,{childList:true,subtree:true}); nfAplica(); })();
document.head.insertAdjacentHTML('beforeend',`<style id="nf-css">
.side .navbtn[data-mod]{position:relative}
.nf-tg::before{content:'▾'}.nf-tg[data-f='1']::before{content:'▸'}
.nf-tg{margin-left:auto;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:7px;font-size:13px;color:rgba(255,255,255,.7);flex-shrink:0;cursor:pointer}
.nf-tg:hover,.nf-tg:focus-visible{background:rgba(255,255,255,.12);color:#fff;outline:none}
@media (min-width:901px){ body.side-min .nf-tg{display:none} }
</style>`);
/* 02/12/2026 ("essa parte de cima de todos os módulos é muito básica e ocupa muito espaço… pode já ajustar todos"): topo das telas
   mais enxuto, em todos os módulos, sem mexer em cada um:
   - a etiqueta em maiúsculas em cima do título some quando só repete o caminho (a barra de cima já diz "Módulo / Tela");
     quando traz algo a mais (data, setor), fica pequena ao lado do título;
   - a frase de ajuda fixa (.sub sem números) vira um ⓘ ao lado do título (passar o mouse ou tocar mostra o texto);
   - título menor numa linha só, ações alinhadas à direita, campos e botões do topo com a mesma altura.
   Prefixo `tp-`. */
function tpoNorm(t){ return String(t||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim(); }
function tpoAplica(){ const V=document.getElementById('view'); if(!V||document.body.classList.contains('tv')) return; const cr=tpoNorm((document.getElementById('crumb')||{}).textContent||'');
  V.querySelectorAll('.head:not([data-tp])').forEach(hd=>{ hd.dataset.tp='1'; const h1=hd.querySelector('h1'); if(!h1) return; hd.classList.add('tp-on');
    const eb=hd.querySelector('.eyebrow'); if(eb&&!eb.dataset.tpk){ const t=tpoNorm(eb.textContent), ws=t.split(' ').filter(Boolean), rep=!t||ws.every(w=>cr.includes(w)||tpoNorm(h1.textContent).includes(w));
      if(rep) eb.classList.add('tp-x'); else { const tit=(eb.textContent||'').trim(); const s=document.createElement('span'); s.className='tp-ctx'; s.textContent=tit.charAt(0)+tit.slice(1).toLowerCase(); eb.classList.add('tp-x'); h1.after(s); } }
    const sub=[...hd.querySelectorAll(':scope > div > .sub, :scope > div > p.sub, :scope > .sub')][0];
    if(sub&&!sub.children.length){ const tx=(sub.textContent||'').trim(); if(tx.length>=25&&!/\d/.test(tx)){ sub.classList.add('tp-x'); const b=document.createElement('button'); b.type='button'; b.className='tp-i'; b.textContent='i'; b.title=tx; b.setAttribute('aria-label','Ajuda: '+tx); b.dataset.tpTip=tx; h1.appendChild(b); } }
  }); }
/* 07/12/2026: a dica usa a classe .tp-tip (era .tp-pop, o mesmo nome da caixa da busca/avisos do topo, que era apagada a cada clique) */
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('.tp-i'); document.querySelectorAll('.tp-tip').forEach(p=>{ if(!b||p.dataset.de!==b.dataset.tpTip) p.remove(); }); if(!b) return;
  ev.preventDefault(); ev.stopPropagation(); if(document.querySelector('.tp-tip')) { document.querySelector('.tp-tip').remove(); return; }
  const p=document.createElement('div'); p.className='tp-tip'; p.setAttribute('role','tooltip'); p.dataset.de=b.dataset.tpTip; p.textContent=b.dataset.tpTip; document.body.appendChild(p);
  const r=b.getBoundingClientRect(); p.style.left=Math.max(8,Math.min(innerWidth-p.offsetWidth-8,r.left-10))+'px'; p.style.top=(r.bottom+8+scrollY)+'px'; },true);
(function(){ const V=document.getElementById('view'); if(!V) return; let ag=0; new MutationObserver(()=>{ if(ag) return; ag=1; requestAnimationFrame(()=>{ ag=0; try{ tpoAplica(); }catch(e){} }); }).observe(V,{childList:true,subtree:true}); tpoAplica(); })();
document.head.insertAdjacentHTML('beforeend',`<style id="tp-css">
body:not(.tv) #view .head.tp-on{align-items:center;gap:8px 14px;margin-bottom:14px;padding-right:0}
body:not(.tv) #view .head.tp-on .tp-x{display:none!important}
body:not(.tv) #view .head.tp-on h1{font-size:23px!important;line-height:30px!important;margin:0!important;display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap}
body:not(.tv) #view .head.tp-on .tp-ctx{display:inline-block;margin-left:10px;font-size:13px;font-weight:600;color:var(--muted);vertical-align:middle}
body:not(.tv) #view .head.tp-on .sub,body:not(.tv) #view .head.tp-on>div>p{font-size:13.5px;margin-top:2px}
body:not(.tv) #view .head.tp-on>div:first-child{display:flex;flex-direction:column;justify-content:center;min-width:0}
body:not(.tv) #view .head.tp-on>div:first-child:has(> .tp-ctx){flex-direction:row;flex-wrap:wrap;align-items:center}
body:not(.tv) #view .head.tp-on>div:not(:first-child),body:not(.tv) #view .head.tp-on>.ag-acts{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:flex-end}
body:not(.tv) #view .head.tp-on :is(select.txt,input.txt,.btn,button.ag-bt,.ag-fdb,.ag-esel,.ag-fs){min-height:38px!important;height:38px;padding-top:0!important;padding-bottom:0!important;font-size:14px!important;border-radius:10px;box-sizing:border-box}
body:not(.tv) #view .head.tp-on :is(.btn,button.ag-bt,.ag-fdb){display:inline-flex;align-items:center;white-space:nowrap}
.tp-i{font:inherit;font-size:12px!important;font-weight:800;font-style:italic;font-family:Georgia,serif;width:20px;height:20px;border-radius:50%;border:1.5px solid var(--muted);background:none;color:var(--muted);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0;line-height:1;flex:none}
.tp-i:hover,.tp-i:focus-visible{border-color:var(--teal-strong,#1f5f99);color:var(--teal-strong,#1f5f99);outline:none}
.tp-tip{position:absolute;z-index:9999;max-width:min(420px,92vw);background:#16323f;color:#fff;font-size:13.5px;line-height:1.4;padding:9px 12px;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.2)}
</style>`);
