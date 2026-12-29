/* Painel Colafix · 102-modo-app.js — 29/12/2026 ("podemos reutilizar esse estilo para outros também" → "pode fazer do Fernando agora"):
   o mesmo jeito de app do gestor comercial (js/101) no login do Fernando (cargo "Silos e calendário (só consulta)", cpsSimples() em js/99c),
   SEM mexer no conteúdo das telas dele: some o topo do painel e o cabeçalho de cada tela vira o cabeçalho petróleo com a logo, a hora e o
   avatar (abre o menu da conta com Sair); as abas "Nível dos silos / Areia de amanhã" saem (a barra de baixo já tem as duas); cartões sem
   borda com sombra suave; a barra de baixo dele (#cps-nav) flutuante com o botão ativo em petróleo. */
"use strict";
const APX_VIEWS={painel:'',areiaamanha:'Linha 1 e Linha 2',silosver:'Só consulta',calendario:'O que a Fixcol vai produzir'};
const apxOn=()=>{ try{ return cpsSimples()&&Object.prototype.hasOwnProperty.call(APX_VIEWS,S.view); }catch(e){ return false; } };
function apxHero(tit,sub){ const ag=new Date(), hm=String(ag.getHours()).padStart(2,'0')+':'+String(ag.getMinutes()).padStart(2,'0');
  const n=String((S.nomes&&S.nomes[S.uid])||(window.Painel&&Painel.nomeDe?Painel.nomeDe(S.uid):'')||'').trim().split(/\s+/), ini=(((n[0]||'')[0]||'')+((n[1]||'')[0]||'')).toUpperCase();
  const dia=ag.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});
  return `<header class="cgx-hero apx-hero"><div class="cgx-hb"><img class="cgx-logo" src="icons/logo-colafix-escuro.png" alt="Colafix" width="120" height="32"><span class="cgx-hr"><b data-cgx-hr>${hm}</b><button class="cgx-av apx-tema" type="button" data-act="apx-tema" aria-label="Trocar tela clara / escura" title="Tela clara ou escura">◐</button><span class="quem cgx-q"><button class="cgx-av" type="button" aria-label="Minha conta: trocar senha ou sair">${esc(ini||'•')}</button></span></span></div>
    <small class="cgx-dia">${esc(sub||dia.replace(/^./,x=>x.toUpperCase()))}</small><h1>${esc(tit)}</h1></header>`; }
function apxAplica(){ const on=apxOn(); document.body.classList.toggle('apx-on',on); if(!on) return;
  const V=document.getElementById('view'); if(!V||V.querySelector(':scope > .apx-hero')) return;
  const hd=V.querySelector(':scope > .head'), h1=hd&&hd.querySelector('h1');
  let tit=h1?[...h1.childNodes].filter(x=>x.nodeType===3).map(x=>x.textContent).join('').trim():'';
  if(!tit) tit={painel:'Início',areiaamanha:'Areia de amanhã',silosver:'Nível dos silos',calendario:'Produção'}[S.view]||'';
  if(hd) hd.classList.add('apx-esc');
  V.querySelectorAll(':scope > nav.tabs').forEach(n=>n.classList.add('apx-esc'));
  V.insertAdjacentHTML('afterbegin',apxHero(tit,APX_VIEWS[S.view])); }
/* o tema (claro/escuro) continua para ele (14/12: "tema fica"): o botão do cabeçalho aperta o do topo do painel */
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act="apx-tema"]'); if(!b) return; const t=document.getElementById('tp-tema'); if(t) t.click(); });
{ const _r=render; render=function(){ const x=_r.apply(this,arguments); try{ apxAplica(); }catch(e){ console.warn('[apx]',e); } return x; }; }
{ const st=document.createElement('style'); st.id='apx-css'; st.textContent=`
body.apx-on header.top{display:none!important}
body.apx-on,body.apx-on .app,body.apx-on main,body.apx-on .content{background:var(--ground,#F5F1E8)!important}
body.apx-on #view>.apx-esc{display:none!important}
body.apx-on #view>.apx-hero{margin-bottom:18px}
@media (max-width:700px){body.apx-on .content{padding-top:0!important}}
body.apx-on #view .card{border:0!important;border-radius:24px!important;box-shadow:0 1px 2px rgba(20,63,84,.04),0 12px 30px rgba(20,63,84,.08)!important}
body.apx-on #view .chip{border-radius:14px}
body.apx-on #view .cps-dh{border-radius:18px}
body.apx-on #cps-nav{left:14px!important;right:14px!important;bottom:calc(12px + env(safe-area-inset-bottom))!important;border-radius:24px!important;border:1px solid rgba(255,255,255,.6)!important;background:rgba(255,255,255,.84)!important;-webkit-backdrop-filter:saturate(1.6) blur(18px);backdrop-filter:saturate(1.6) blur(18px);box-shadow:0 14px 34px rgba(20,63,84,.18)!important;padding:6px!important;gap:4px}
body.apx-on #cps-nav button{border-radius:18px!important;min-height:60px;color:#5E6E76!important;background:transparent!important;font-weight:600}
body.apx-on #cps-nav button[aria-current="page"]{background:var(--teal-strong,#143F54)!important;color:#fff!important}
body.apx-on .content{padding-bottom:124px!important}
@media (min-width:901px){body.apx-on #view>.apx-hero{max-width:none}}
@media (prefers-color-scheme:dark){body.apx-on .content{background:transparent!important}body.apx-on #cps-nav{background:rgba(30,36,39,.86)!important;border-color:rgba(255,255,255,.08)!important}body.apx-on #cps-nav button[aria-current="page"]{background:#EEF1F2!important;color:#1C1D21!important}}`; document.head.appendChild(st); }
{ const st=document.createElement('style'); st.textContent='.apx-tema{font-size:18px;line-height:1}'; document.head.appendChild(st); }
