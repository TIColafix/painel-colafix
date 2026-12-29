/* Painel Colafix · 101-comgestor.js — 29/12/2026: o gestor comercial (perfil comgestor) abre na tela dele, "Início do gestor"
   (tela comgest, feita em modulos/comercial.js, no jeito do tablet do supervisor), e a barra de baixo do celular fica
   Início · Previsão · Mês · Fechamento (sem o Mais), e o topo fica sem busca, ajuste e sino (body.cmg-on), como no login do Fernando. Fica aqui porque primeiraView e mTabs só existem dentro do painel. */
"use strict";
const cgOn=()=>{ try{ const A=S.acs; if(!A) return false; if(A.doc&&A.doc.perfil==='comgestor'&&!A.dono) return true; return !!(A.dono&&window.__comercial&&window.__comercial.O&&window.__comercial.O.vg); }catch(e){ return false; } };
{ const _pv=primeiraView; primeiraView=function(){ try{ if(cgOn()&&!S.acs.dono&&VIEWS.comgest&&viewOk('comgest')) return 'comgest'; }catch(e){} return _pv.apply(this,arguments); }; }
{ const _mt=mTabs; mTabs=function(m){ let r=_mt.apply(this,arguments); try{ if(m&&(m.id||m)==='comercial'&&Array.isArray(r)){ r=r.filter(v=>v!=='comgest'); r=r.filter(v=>!['comcarg','commeses'].includes(v)); if(cgOn()&&VIEWS.comgest){ r=['comgest','comcarg','comprev','commeses'].filter(v=>v==='comgest'||v==='comcarg'||v==='commeses'||r.includes(v)); } /* 29/12 ("é para um senhor de idade, como o Fernando"): só 4 botões, sem o Mais */ } }catch(e){} return r; }; }
{ const _rn=renderNav; renderNav=function(){ const r=_rn.apply(this,arguments); try{ const on=!!(cgOn()&&S.acs&&!S.acs.dono); document.body.classList.toggle('cmg-on',on); document.body.classList.toggle('cgx-full',on&&['comgest','comcarg','commeses','comprev'].includes(S.view)); }catch(e){} return r; }; }
/* foto do cadastro de itens para os módulos (itemfotos/<código>; lida uma vez por código, S.itFoto) */
try{ window.Painel.itFoto=c=>{ const k=String(c||'').toUpperCase(); try{ itFotoLe(k); }catch(e){} return S.itFoto?S.itFoto[k]:undefined; }; }catch(e){}

/* 29/12 11h29-11h37 ("o ranking e as cargas são interessantes para ele"; "pode ver nome de clientes"; "o robô já está funcionando"; "layout
   para não parecer que foi só a versão do desktop copiada" → "pode fazer"): o Início do gestor no jeito de app de celular, só com o que entra
   sozinho (Agendamentos + Diário de bordo, Painel.bordoSup, o mesmo do tablet do supervisor):
   cabeçalho próprio (dia, saudação, hora e "atualizado HH:MM" pela leitura do robô) · 3 números (cargas hoje, no pátio, sacos que saíram) ·
   caminhões do pátio em cartões que deslizam para o lado, com a linha Separado → Faturado → Carregado; tocar abre a folha de baixo com os
   produtos da carga · ranking em grade de fotos (foto do cadastro), Hoje/Amanhã. Aba Cargas = pátio em lista + todos os produtos (Hoje,
   Amanhã, Próximos 5 dias). Barra de baixo com ícones próprios: Hoje · Cargas · Previsão · Meses. */
Object.assign(P,{ cgCasa:'<path d="M4 11l8-6.5 8 6.5"/><path d="M6 9.8V19.5h12V9.8"/><path d="M10 19.5v-5h4v5"/>',
  cgCam:'<path d="M2.5 6.5h11v9h-11z"/><path d="M13.5 9.5h4l3 3.2v2.8h-7"/><circle cx="6.5" cy="17" r="1.8"/><circle cx="17" cy="17" r="1.8"/>',
  cgHist:'<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4.5v3.8h3.8"/><path d="M12 8v4.2l2.8 1.8"/>' });
const CGH={per:'hoje',cper:'hoje',cam:''};
const cgN=x=>Number(x||0).toLocaleString('pt-BR',{maximumFractionDigits:0});
const cgNome=d=>String(d||'').replace(/^\S+\s+-\s+/,'');
const cgMin=ms=>{ const m=Math.max(0,Math.round(ms/60000)); return m<60?m+' min':Math.floor(m/60)+'h'+String(m%60).padStart(2,'0'); };
const cgHm=iso=>{ const d=new Date(iso); return isNaN(d)?'':String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); };
function cgFoto(c,d,cls){ const k=String(c||'').toUpperCase(); try{ itFotoLe(k); }catch(e){} const f=S.itFoto&&S.itFoto[k];
  return typeof f==='string'&&f?`<span class="${cls}"><img src="${esc(f)}" alt=""></span>`:`<span class="${cls} cgx-sem" aria-hidden="true">${esc(cgNome(d).replace(/^(ARGAMASSA|REJUNTE|ARG|REJ)\s+/i,'').slice(0,2).toUpperCase()||k.slice(0,2))}</span>`; }
function cgB(){ const B=window.Painel&&Painel.bordoSup; if(!B) return null; B.iniciar(); return B.pronto()?B:null; }
/* 29/12 13h21 ("o layout ainda incomoda; gostaria de um layout de app premium"): cabeçalho grafite de ponta a ponta (sem o topo do painel),
   com a marca, o avatar (abre Ajustes/Sair), a saudação, "ao vivo" pela leitura do robô e, no Hoje, os 3 números em placas de vidro;
   o conteúdo sobe por cima da curva; barra de baixo flutuante; nomes de cliente e produto em letra normal (não tudo maiúsculo). */
const CG_MIN=new Set(['de','da','do','das','dos','e','em','para']), CG_UN={KG:'kg',G:'g',SC:'sc',UN:'un',L:'L',ML:'ml',MM:'mm',CM:'cm'};
function cgTit(t){ return String(t||'').trim().split(/\s+/).map((w,i)=>{ const u=w.toUpperCase(), l=w.toLowerCase();
  if(CG_UN[u]) return CG_UN[u]; if(/\d/.test(w)) return u; if(i&&CG_MIN.has(l)) return l; if(w.length<=2&&/^[A-ZÀ-Ú]+$/i.test(w)) return u; return l.charAt(0).toUpperCase()+l.slice(1); }).join(' '); }
function cgIni(){ const n=String((S.nomes&&S.nomes[S.uid])||(S.perfil&&S.perfil.nome)||(window.Painel&&Painel.nomeDe?Painel.nomeDe(S.uid):'')||'').trim().split(/\s+/); return ((n[0]||'')[0]||'')+((n[1]||'')[0]||''); }
function cgTopo(oi,o){ o=o||{}; const B=cgB(), ag=new Date(), li=B&&B.lido?B.lido():'', ms=li?Date.now()-new Date(li).getTime():null, ok=ms!=null&&ms<20*60000;
  const dia=ag.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});
  return `<header class="cgx-hero"><div class="cgx-hb"><img class="cgx-logo" src="icons/logo-colafix-escuro.png" alt="Colafix" width="120" height="32"><span class="cgx-hr"><b data-cgx-hr>${cgHm(ag.toISOString())}</b><span class="quem cgx-q"><button class="cgx-av" type="button" aria-label="Minha conta: trocar senha ou sair">${esc(cgIni().toUpperCase()||'•')}</button></span></span></div>
    <small class="cgx-dia">${esc(o.sub||dia.replace(/^./,x=>x.toUpperCase()))}</small><h1>${esc(oi)}</h1>${li&&o.live!==false?`<span class="cgx-live ${ok?'ok':'w'}"><i></i>${ok?'Ao vivo · atualizado '+cgHm(li):'Robô parado desde '+cgHm(li)}</span>`:''}${o.extra||''}${o.stats?cgResumo():''}</header>`; }
setInterval(()=>{ document.querySelectorAll('[data-cgx-hr]').forEach(e=>{ e.textContent=cgHm(new Date().toISOString()); }); },20000);
function cgDados(){ const B=cgB(); if(!B) return null; try{ return {B,R:B.sai('hoje'),Pt:B.patio()}; }catch(e){ return null; } }
function cgResumo(){ const D=cgDados(); if(!D) return '<div class="cgx-nums"><div><b>…</b><span>carregando</span></div></div>';
  const q=D.R.ls.reduce((a,o)=>a+(+o.q||0),0), ja=D.R.ls.reduce((a,o)=>a+(+o.ja||0),0);
  return `<div class="cgx-nums"><button data-go="comcarg"><b>${cgN(D.R.nC)}</b><span>carga${D.R.nC===1?'':'s'} hoje</span></button><button data-go="comcarg"><b>${cgN(D.Pt.length)}</b><span>no pátio</span></button><button data-go="comcarg"><b>${cgN(ja)}</b><span>de ${cgN(q)} sc saíram</span></button></div>`; }
const cgEt=c=>{ const e=c.et||{}; return [['Separado',!!e.sep],['Faturado',!!e.fat],['Carregado',!!e.carr]]; };
function cgLinhaT(c){ const ets=cgEt(c); return `<div class="cgx-tl" aria-label="${esc(ets.map(([t,v])=>t+(v?' sim':' não')).join(', '))}">${ets.map(([t,v],i)=>`${i?`<i class="${v?'on':''}"></i>`:''}<span class="${v?'on':''}">${v?'✓':''}</span>`).join('')}</div><div class="cgx-tll">${ets.map(([t,v])=>`<small class="${v?'on':''}">${t}</small>`).join('')}</div>`; }
function cgCartao(c,larg){ const ms=Date.now()-new Date(c.cheg).getTime(), dem=ms>2*36e5, sc=(c.itens||[]).reduce((a,i)=>a+(+i.q||0),0);
  return `<button class="cgx-cam${larg?' larg':''}${dem?' dem':''}" data-act="cgh-cam" data-v="${esc(c.id)}" aria-label="Ver os produtos da carga de ${esc(c.cli||'cliente')}"><span class="cgx-ch"><small>nº ${esc(String(c.ord||'–'))} · há ${cgMin(ms)}</small>${dem?'<em>demorando</em>':c.et&&c.et.carr?'<em class="ok">pronto para sair</em>':''}</span>
    <b class="cgx-cli">${esc(cgTit(c.cli)||'Cliente não informado')}</b><small class="cgx-mot">${esc(cgTit(c.mot)||'Motorista')}${c.veic?' · '+esc(String(c.veic).toLowerCase()):''}${sc?' · '+cgN(sc)+' sc':''}</small>${cgLinhaT(c)}</button>`; }
function cgFolha(Pt){ const c=Pt.find(x=>x.id===CGH.cam); if(!c) return '';
  const its=(c.itens||[]).slice().sort((a,b)=>(+b.q||0)-(+a.q||0));
  return `<div class="cgx-sh" role="dialog" aria-modal="true" aria-label="Produtos da carga de ${esc(c.cli||'')}"><button class="cgx-shb" data-act="cgh-cam" data-v="" aria-label="Fechar"></button><div class="cgx-shc"><span class="cgx-gr" aria-hidden="true"></span>
    <div class="cgx-shh"><div><small>nº ${esc(String(c.ord||''))} · ${esc(cgTit(c.mot)||'')}${c.placa?' · '+esc(c.placa):''}</small><h2>${esc(cgTit(c.cli)||'Cliente não informado')}</h2>${c.carga?`<small>Carga ${esc(c.carga)}${c.emp?' · '+esc(c.emp):''}</small>`:''}</div><button class="cgx-x" data-act="cgh-cam" data-v="">Fechar</button></div>
    ${cgLinhaT(c)}
    ${its.length?`<div class="cgx-its">${its.map(i=>`<div class="cgx-it">${cgFoto(i.c,i.d,'cgx-itf')}<span class="cgx-itn"><b>${esc(cgTit(cgNome(i.d))||i.c)}</b><small>${esc(i.c)}</small></span><span class="cgx-itq"><b>${cgN(i.q)}</b><small>${esc(String(i.un||'sc').toLowerCase())}${i.pal?' · '+cgN(i.pal)+' pal.':''}</small></span></div>`).join('')}</div>`
      :`<p class="cgx-vz">${c.fora?'Pedido de '+esc(c.fora)+': é de fora do Focco, o sistema não tem os produtos.':'O robô ainda não leu os produtos desta carga.'}</p>`}</div></div>`; }
function cgSeg(k,ops){ return `<div class="cgx-seg" role="group">${ops.map(([v,t])=>`<button data-act="cgh-${k}" data-v="${v}" aria-pressed="${CGH[k]===v}">${t}</button>`).join('')}</div>`; }
function cgGrade(ls,n){ return `<div class="cgx-gd">${ls.slice(0,n).map((o,i)=>`<div class="cgx-gc">${cgFoto(o.c,o.d,'cgx-gf')}<span class="cgx-gp">${i+1}º</span><b class="cgx-gn">${esc(cgTit(cgNome(o.d))||o.c)}</b><span class="cgx-gq"><b>${cgN(o.q)}</b> ${esc(String(o.un||'sc').toLowerCase())}</span></div>`).join('')}</div>`; }
function cgHoje(){ const D=cgDados(); if(!D) return '<section class="cmg-vez"><h2>Carregando as cargas de hoje…</h2></section>';
  const Pt=D.Pt.slice().sort((a,b)=>String(a.cheg).localeCompare(String(b.cheg)));
  const pat=`<div class="cgx-h"><h2>No pátio agora</h2>${Pt.length>1?'<small>deslize ⟷</small>':''}</div>${Pt.length?`<div class="cgx-car">${Pt.map(c=>cgCartao(c)).join('')}</div>`:'<p class="cgx-vz">Nenhum caminhão no pátio agora.</p>'}`;
  const R=CGH.per==='hoje'?D.R:D.B.sai(CGH.per);
  const rk=`<div class="cgx-h"><h2>O que mais sai</h2>${cgSeg('per',[['hoje','Hoje'],['amanha','Amanhã']])}</div>${R.ls.length?cgGrade(R.ls,6)+(R.ls.length>6?`<button class="cgx-mais" data-go="comcarg">Ver todos os ${R.ls.length} produtos ›</button>`:''):`<p class="cgx-vz">Nenhuma carga agendada para ${CGH.per==='hoje'?'hoje':'amanhã'}.</p>`}`;
  return pat+rk+cgFolha(Pt); }
function cgCargas(){ const nm=String((S.nomes&&S.nomes[S.uid])||'').split(' ')[0], h=new Date().getHours();
  const topo=cgTopo('Cargas'); const D=cgDados(); if(!D) return `<div class="cmg">${topo}<section class="cmg-vez"><h2>Carregando as cargas…</h2></section></div>`;
  const Pt=D.Pt.slice().sort((a,b)=>String(a.cheg).localeCompare(String(b.cheg))), R=D.B.sai(CGH.cper), mx=Math.max(1,...R.ls.map(o=>+o.q||0));
  const pat=`<div class="cgx-h"><h2>No pátio agora · ${Pt.length}</h2></div>${Pt.length?`<div class="cgx-lst">${Pt.map(c=>cgCartao(c,true)).join('')}</div>`:'<p class="cgx-vz">Nenhum caminhão no pátio agora.</p>'}`;
  const lst=`<div class="cgx-h"><h2>Produtos que saem</h2></div>${cgSeg('cper',[['hoje','Hoje'],['amanha','Amanhã'],['prox','5 dias']])}<p class="cgx-sub">${cgN(R.nC)} carga${R.nC===1?'':'s'}${R.semIt?' · '+R.semIt+' ainda sem os produtos lidos':''}</p>
    ${R.ls.length?`<div class="cmg-fams cgx-rk">${R.ls.map((o,i)=>`<div class="cgx-rr"><span class="cgx-pos">${i+1}</span>${cgFoto(o.c,o.d,'cgx-itf')}<span class="cgx-itn"><b>${esc(cgTit(cgNome(o.d))||o.c)}</b><i class="cgx-bar"><i style="width:${Math.max(3,Math.round((+o.q||0)/mx*100))}%"></i></i>${CGH.cper==='hoje'?`<small>${o.ja?cgN(o.ja)+' já saíram':'ainda não saiu'}</small>`:''}</span><span class="cgx-itq"><b>${cgN(o.q)}</b><small>${esc(String(o.un||'sc').toLowerCase())}</small></span></div>`).join('')}</div>`:'<p class="cgx-vz">Nenhuma carga agendada neste período.</p>'}`;
  return `<div class="cmg">${topo}${pat}${lst}${cgFolha(Pt)}</div>`; }
try{ Object.assign(window.Painel,{cgTopo,cgResumo,cgHoje,cgCargas,cgFoto,cgTit}); }catch(e){}
document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act^="cgh-"]'); if(!b) return; const a=b.dataset.act;
  if(a==='cgh-per'){ CGH.per=b.dataset.v; render(); } if(a==='cgh-cper'){ CGH.cper=b.dataset.v; render(); }
  if(a==='cgh-cam'){ const v=b.dataset.v||''; if(v&&!CGH.cam) try{ history.pushState({cgx:1},''); }catch(e){} if(!v&&CGH.cam&&history.state&&history.state.cgx){ CGH.cam=''; history.back(); return; } CGH.cam=v; render(); } });
window.addEventListener('popstate',()=>{ if(CGH.cam){ CGH.cam=''; render(); } });
/* ícones e nomes da barra de baixo só para ele (a analista continua igual) */
{ const _mt2=mTabs; mTabs=function(m){ const r=_mt2.apply(this,arguments); try{ if(m&&(m.id||m)==='comercial'){ const on=cgOn()&&S.acs&&!S.acs.dono;
  if(VIEWS.comgest){ VIEWS.comgest.ic='cgCasa'; VIEWS.comcarg&&(VIEWS.comcarg.ic='cgCam'); VIEWS.commeses&&(VIEWS.commeses.ic='cgHist'); }
  if(VIEWS.comprev){ VIEWS.comprev.ic=on?'calendario':'grafico'; } } }catch(e){} return r; }; }
{ const st=document.createElement('style'); st.textContent=`
body.cmg-on #mob-brand .mob-mod,body.cmg-on #tp-tema{display:none!important}
.cgx-top{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;padding:2px 2px 0}.cgx-top small{font-size:15px;color:#8A9099}.cgx-top h1{margin:2px 0 0;font-size:27px;line-height:1.15;font-weight:600;letter-spacing:-.015em;color:var(--cg-ink)}
.cgx-hr{display:flex;flex-direction:column;align-items:flex-end}.cgx-hr b{font-size:26px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--cg-ink)}.cgx-hr small{font-size:13px;font-weight:600;white-space:nowrap}.cgx-hr small.ok{color:#2E8B62}.cgx-hr small.w{color:#B3373A}
.cgx-nums{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.cgx-nums>*{display:flex;flex-direction:column;gap:2px;text-align:left;background:#fff;border:1px solid var(--cg-ln);border-radius:18px;padding:14px;font:inherit;color:inherit;cursor:pointer;box-shadow:0 6px 18px rgba(44,45,51,.05)}
.cgx-nums b{font-size:32px;line-height:1.05;font-weight:700;letter-spacing:-.02em;color:var(--cg-ink);font-variant-numeric:tabular-nums}.cgx-nums span{font-size:14px;color:var(--cg-mu);font-weight:500;line-height:1.25}.cgx-nums .ok{background:#E9F5EE;border-color:#CFE8DA}.cgx-nums .ok b,.cgx-nums .ok span{color:#21704D}
.cmg-fx{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:#FFF4DA;border:1px solid #F3DDA5;border-radius:18px;padding:12px 16px;font:inherit;color:#7A5200;cursor:pointer;min-height:68px}.cmg-fx.ok{background:#E9F5EE;border-color:#CFE8DA;color:#21704D;cursor:default}
.cmg-fxi{flex:0 0 40px;height:40px;border-radius:12px;display:grid;place-items:center;background:rgba(255,255,255,.7);font-size:20px;font-weight:700}.cmg-fxt{flex:1;display:flex;flex-direction:column}.cmg-fxt b{font-size:18px}.cmg-fxt small{font-size:15px}.cmg-fxa{font-size:17px;font-weight:700;white-space:nowrap}
.cmg-volta{align-self:flex-start;border:0;background:transparent;font:inherit;font-size:18px;font-weight:600;color:var(--cg-ink);padding:8px 4px;cursor:pointer}
.cgx-h{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:6px 2px -4px}.cgx-h h2{margin:0;font-size:20px;font-weight:600;letter-spacing:-.01em;color:var(--cg-ink)}.cgx-h small{font-size:14px;color:#8A9099}
.cmg{min-width:0;max-width:min(720px,100%)!important;box-sizing:border-box}
.cgx-car{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;min-width:0;width:100%;margin:0;padding:4px 2px 10px;scroll-padding:0 2px;scrollbar-width:none;-webkit-overflow-scrolling:touch}.cgx-car::-webkit-scrollbar{display:none}
.cgx-cam{flex:0 0 82%;max-width:360px;scroll-snap-align:start;display:flex;flex-direction:column;gap:4px;text-align:left;background:#fff;border:1px solid var(--cg-ln);border-radius:20px;padding:16px 18px;font:inherit;color:inherit;cursor:pointer;box-shadow:0 10px 26px rgba(44,45,51,.07)}
.cgx-cam.larg{flex:none;max-width:none;width:100%}.cgx-cam.dem{border-color:#EBC3C4}.cgx-ch{display:flex;justify-content:space-between;align-items:center;gap:8px}.cgx-ch small{font-size:14px;color:#8A9099}.cgx-ch em{font-style:normal;font-size:13.5px;font-weight:700;color:#B3373A;background:#FBEAEA;border-radius:99px;padding:3px 10px}.cgx-ch em.ok{color:#21704D;background:#E9F5EE}
.cgx-cli{font-size:20px;font-weight:600;line-height:1.25;letter-spacing:-.01em;margin-top:2px}.cgx-mot{font-size:15px;color:var(--cg-mu);margin-bottom:8px}
.cgx-tl{display:flex;align-items:center;padding:0 22px}.cgx-tl span{flex:0 0 28px;height:28px;border-radius:50%;border:2px solid #C9CED4;display:grid;place-items:center;font-size:15px;font-weight:700;color:#fff;background:#fff}.cgx-tl span.on{background:var(--ok-ink,#3F7D5C);border-color:var(--ok-ink,#3F7D5C)}.cgx-tl i{flex:1;height:3px;background:#DDE1E5}.cgx-tl i.on{background:var(--ok-ink,#3F7D5C)}
.cgx-tll{display:flex;justify-content:space-between;margin-top:4px}.cgx-tll small{width:80px;text-align:center;font-size:13.5px;color:#8A9099}.cgx-tll small:first-child{text-align:left}.cgx-tll small:last-child{text-align:right}.cgx-tll small.on{color:#21704D;font-weight:600}
.cgx-lst{display:flex;flex-direction:column;gap:12px}
.cgx-seg{display:inline-grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;background:var(--sunken,#ECE6D8);border-radius:14px;padding:4px}.cgx-seg button{min-height:44px;padding:0 16px;border:0;border-radius:11px;background:transparent;font:inherit;font-size:16px;font-weight:600;color:#4A4F57;cursor:pointer}.cgx-seg button[aria-pressed="true"]{background:#fff;color:var(--teal-strong,#143F54);box-shadow:0 2px 8px rgba(44,45,51,.12)}
.cgx-gd{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}@media (min-width:700px){.cgx-gd{grid-template-columns:repeat(3,minmax(0,1fr))}}
.cgx-gc{position:relative;display:flex;flex-direction:column;gap:4px;background:#fff;border:1px solid var(--cg-ln);border-radius:20px;padding:10px 12px 14px;box-shadow:0 6px 18px rgba(44,45,51,.05)}
.cgx-gf{display:grid;place-items:center;height:128px;border-radius:14px;background:#F5F6F8;overflow:hidden;margin-bottom:4px}.cgx-gf img{width:88%;height:88%;object-fit:contain}.cgx-sem{font-size:30px;font-weight:700;color:#7A818B;background:linear-gradient(150deg,#F3F4F6,#E6E8EC)}
.cgx-gp{position:absolute;top:16px;left:18px;font-size:14px;font-weight:700;color:#fff;background:#143F54;border-radius:99px;padding:2px 10px}
.cgx-gn{font-size:15.5px;font-weight:600;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.5em}.cgx-gq{font-size:15px;color:var(--cg-mu)}.cgx-gq b{font-size:24px;font-weight:700;color:var(--cg-ink);font-variant-numeric:tabular-nums}
.cgx-mais{min-height:56px;border-radius:16px;border:1.5px solid #D3D7DC;background:#fff;font:inherit;font-size:17px;font-weight:600;color:var(--ink,#1A1A1A);cursor:pointer}
.cgx-vz{margin:0;padding:18px;background:#fff;border:1px dashed #D3D7DC;border-radius:18px;color:var(--cg-mu);font-size:16px;text-align:center}.cgx-sub{margin:-6px 2px 0;font-size:14.5px;color:#8A9099}
.cgx-rk{padding:4px 0}.cgx-rr{display:flex;align-items:center;gap:12px;padding:10px 16px}.cgx-rr+.cgx-rr{border-top:1px solid #EEF0F2}.cgx-pos{flex:0 0 22px;font-size:15px;font-weight:700;color:#8A9099;text-align:center}
.cgx-itf{flex:0 0 56px;height:56px;border-radius:14px;background:#F5F6F8;display:grid;place-items:center;overflow:hidden}.cgx-itf img{width:52px;height:52px;object-fit:contain}.cgx-itf.cgx-sem{font-size:18px}
.cgx-itn{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}.cgx-itn b{font-size:16.5px;font-weight:600;line-height:1.25}.cgx-itn small{font-size:13.5px;color:#8A9099}
.cgx-itq{flex:none;display:flex;flex-direction:column;align-items:flex-end}.cgx-itq b{font-size:22px;font-weight:700;color:var(--cg-ink);font-variant-numeric:tabular-nums}.cgx-itq small{font-size:13px;color:#8A9099;white-space:nowrap}
.cgx-bar{display:block;height:7px;border-radius:99px;background:#EDEFF2;overflow:hidden}.cgx-bar i{display:block;height:100%;border-radius:99px;background:#1B5C7A}
.cgx-sh{position:fixed;inset:0;z-index:3000;display:flex;flex-direction:column;justify-content:flex-end}.cgx-shb{position:absolute;inset:0;border:0;background:rgba(20,22,26,.42);cursor:pointer}
.cgx-shc{position:relative;max-height:86vh;overflow:auto;background:#fff;border-radius:26px 26px 0 0;padding:10px 18px calc(22px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:12px;box-shadow:0 -14px 40px rgba(0,0,0,.18);animation:cgxSobe .22s ease-out;max-width:760px;width:100%;margin:0 auto}
@keyframes cgxSobe{from{transform:translateY(40px);opacity:.4}to{transform:none;opacity:1}}@media (prefers-reduced-motion:reduce){.cgx-shc{animation:none}}
.cgx-gr{width:44px;height:5px;border-radius:99px;background:#D3D7DC;align-self:center}.cgx-shh{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}.cgx-shh h2{margin:2px 0;font-size:22px;font-weight:600;color:var(--cg-ink)}.cgx-shh small{font-size:14.5px;color:#8A9099}
.cgx-x{flex:none;min-height:44px;padding:0 16px;border-radius:12px;border:1.5px solid #D3D7DC;background:#fff;font:inherit;font-size:16px;font-weight:600;color:var(--ink,#1A1A1A);cursor:pointer}
.cgx-its{display:flex;flex-direction:column}.cgx-it{display:flex;align-items:center;gap:12px;padding:10px 0}.cgx-it+.cgx-it{border-top:1px solid #EEF0F2}
.cmg-gr{background:#fff;border:1px solid var(--cg-ln);border-radius:22px;padding:18px 16px 12px;box-shadow:0 14px 34px rgba(44,45,51,.07)}.cmg-grb{position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:8px;align-items:end}
.cmg-grc{display:grid;grid-template-rows:26px 150px 24px;align-items:end;justify-items:center;border:0;background:transparent;font:inherit;color:inherit;cursor:pointer;padding:0}.cmg-grc b{font-size:15px;font-weight:700;color:var(--cg-ink)}.cmg-grc span{display:flex;align-items:flex-end;justify-content:center;width:100%;height:150px}.cmg-grc span i{display:block;width:70%;max-width:44px;border-radius:10px 10px 4px 4px;background:#9AA0A8}
.cmg-grc.ok span i{background:#2E8B62}.cmg-grc.warn span i{background:#B3373A}.cmg-grc.info span i{background:#3A6EA5}.cmg-grc small{font-size:15px;color:var(--cg-mu);font-weight:600}
.cmg-grb>u{position:absolute;left:0;right:0;border-top:2px dashed #8A9099;pointer-events:none}.cmg-grl{margin:8px 0 0;font-size:14px;color:#8A9099;display:flex;align-items:center;gap:8px}.cmg-grl u{display:inline-block;width:22px;border-top:2px dashed #8A9099}
@media (prefers-color-scheme:dark){.cgx-nums>*,.cgx-cam,.cgx-gc,.cgx-mais,.cgx-vz,.cgx-shc,.cmg-gr,.cgx-x{background:var(--surface,#1E2427)}.cgx-gf,.cgx-itf{background:#2A3236}.cgx-seg{background:#2A3236}.cgx-seg button[aria-pressed="true"]{background:#1E2427;color:#EEF1F2}.cgx-tl span{background:transparent}.cgx-bar{background:#333C41}.cgx-bar i{background:#CBD3D6}.cmg-fx{background:#3A2F14;color:#F2C46B;border-color:#5A4720}}`; document.head.appendChild(st); }
/* visual premium (29/12 13h21): por cima dos estilos de cima */
{ const st=document.createElement('style'); st.id='cgx-premium'; st.textContent=`
body.cgx-full header.top{display:none!important}
body.cgx-full,body.cgx-full .app,body.cgx-full main,body.cgx-full .content{background:var(--ground,#F5F1E8)!important}.cgx-car{background:transparent!important;padding:8px 6px 30px!important;margin:-8px -6px -22px!important;width:calc(100% + 12px)!important}
.cgx-hero{position:relative;color:#fff;background:radial-gradient(120% 90% at 100% 0%,#2C7396 0%,rgba(44,115,150,0) 62%),linear-gradient(165deg,#1B5C7A 0%,#164A63 50%,#0F3446 100%);border-radius:30px;padding:18px 20px 22px;display:flex;flex-direction:column;gap:4px;overflow:hidden;box-shadow:0 24px 48px rgba(20,63,84,.28)}
.cgx-hero::after{content:'';position:absolute;right:-60px;top:-60px;width:200px;height:200px;border-radius:50%;border:1px solid rgba(255,255,255,.07);pointer-events:none}
.cgx-hb{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}
.cgx-logo{height:30px;width:auto;display:block}.cgx-mk{display:inline-flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;letter-spacing:.32em;color:rgba(255,255,255,.82)}.cgx-mk i{width:9px;height:9px;border-radius:3px;background:#E3343A;transform:rotate(45deg)}
.cgx-hero .cgx-hr{flex-direction:row;align-items:center;gap:12px}.cgx-hero .cgx-hr b{font-size:17px;font-weight:600;color:rgba(255,255,255,.9)}
.cgx-q{display:inline-flex}.cgx-av{width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.1);color:#fff;font:inherit;font-size:14px;font-weight:700;letter-spacing:.04em;cursor:pointer}
.cgx-dia{font-size:15px;color:rgba(255,255,255,.62)}.cgx-hero h1{margin:0;font-size:30px;line-height:1.15;font-weight:600;letter-spacing:-.02em;color:#fff}
.cgx-live{align-self:flex-start;display:inline-flex;align-items:center;gap:8px;margin-top:10px;font-size:13.5px;font-weight:600;border-radius:99px;padding:6px 12px 6px 10px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12)}
.cgx-live i{width:8px;height:8px;border-radius:50%;background:#4ADE80;box-shadow:0 0 0 4px rgba(74,222,128,.18)}.cgx-live.ok{color:#C9F5D9}.cgx-live.w{color:#FFC9C9}.cgx-live.w i{background:#F87171;box-shadow:0 0 0 4px rgba(248,113,113,.2)}
@media (prefers-reduced-motion:no-preference){.cgx-live.ok i{animation:cgxPulso 2.4s ease-in-out infinite}}@keyframes cgxPulso{50%{box-shadow:0 0 0 7px rgba(74,222,128,0)}}
.cgx-hero .cgx-nums{margin-top:18px;gap:8px}.cgx-hero .cgx-nums>*{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1);box-shadow:none;border-radius:18px;padding:14px 12px;color:#fff;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.cgx-hero .cgx-nums b{color:#fff;font-size:30px;font-weight:600}.cgx-hero .cgx-nums span{color:rgba(255,255,255,.62);font-size:13.5px}
@media (max-width:700px){body.cgx-full .content{padding-top:0!important}.cgx-hero{margin:0 calc(50% - 50vw);border-radius:0 0 32px 32px;padding:calc(16px + env(safe-area-inset-top)) 20px 26px}}
body.cgx-full .cmg{gap:18px}
.cmg-fx{border-radius:22px;background:#fff;border:1px solid #EDE3C9;color:var(--ink,#1A1A1A);box-shadow:0 10px 28px rgba(44,45,51,.07)}.cmg-fx .cmg-fxi{background:#FFF1CF;color:#8A5A00}.cmg-fx .cmg-fxt small{color:#8A5A00;font-weight:600}.cmg-fx .cmg-fxa{color:var(--ink,#1A1A1A)}
.cmg-fx.ok .cmg-fxi{background:#E3F4EA;color:#21704D}.cmg-fx.ok{border-color:#D3EBDD}.cmg-fx.ok .cmg-fxt small{color:#21704D}
.cgx-h{margin:10px 4px -6px}.cgx-h h2{font-size:21px;font-weight:600;letter-spacing:-.015em;white-space:nowrap}.cgx-h .cgx-seg button{padding:0 14px;min-height:40px;font-size:15px}
.cgx-cam{border:0;border-radius:24px;padding:18px 20px;box-shadow:0 1px 2px rgba(28,29,33,.04),0 12px 30px rgba(28,29,33,.07)}.cgx-cam.dem{box-shadow:inset 0 0 0 1.5px #F0C9CA,0 12px 30px rgba(28,29,33,.07)}
.cgx-cli{font-size:20px;font-weight:600;letter-spacing:-.015em}.cgx-mot{color:#7A808A}
.cgx-tl span{flex-basis:24px;height:24px;border-width:1.5px;font-size:13px}.cgx-tl i{height:2px}.cgx-tll small{font-size:13px}
.cgx-seg{background:var(--sunken,#ECE6D8);border-radius:16px}.cgx-seg button{border-radius:12px;min-height:42px}
.cgx-gc{border:0;border-radius:24px;padding:10px 10px 16px;box-shadow:0 1px 2px rgba(28,29,33,.04),0 12px 30px rgba(28,29,33,.07);gap:6px}
.cgx-gf{border-radius:18px;background:radial-gradient(90% 80% at 50% 30%,#FFFFFF 0%,#EEF0F3 100%);height:132px}.cgx-gf img{width:80%;height:80%;filter:drop-shadow(0 10px 12px rgba(28,29,33,.16))}
.cgx-gp{top:18px;left:18px;background:rgba(20,63,84,.82);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);font-size:13px;padding:3px 10px}
.cgx-gn{padding:0 6px;font-size:15.5px;font-weight:600;color:var(--ink,#1A1A1A)}.cgx-gq{padding:0 6px}.cgx-gq b{font-size:25px;font-weight:600;letter-spacing:-.02em}
.cgx-mais,.cgx-x{border-radius:18px;border:0;background:#fff;box-shadow:0 1px 2px rgba(28,29,33,.05),0 8px 20px rgba(28,29,33,.06)}
.cmg-fams,.cmg-gr,.cmg-vez{border:0;border-radius:24px;box-shadow:0 1px 2px rgba(28,29,33,.04),0 12px 30px rgba(28,29,33,.07)}
.cgx-vz{border:0;background:#fff;border-radius:22px;box-shadow:0 1px 2px rgba(28,29,33,.04)}
.cmg-vez.ag{border-radius:28px}
.cgx-shc{border-radius:30px 30px 0 0}
body.cmg-on .bottomnav{left:14px!important;right:14px!important;bottom:calc(12px + env(safe-area-inset-bottom))!important;border-radius:24px!important;border:1px solid rgba(255,255,255,.6)!important;background:rgba(255,255,255,.82)!important;-webkit-backdrop-filter:saturate(1.6) blur(18px);backdrop-filter:saturate(1.6) blur(18px);box-shadow:0 14px 34px rgba(28,29,33,.18)!important;padding:6px!important;gap:4px}
body.cmg-on .bottomnav button{border-radius:18px!important;min-height:58px;color:#6B717B!important;background:transparent!important;font-weight:600}
body.cmg-on .bottomnav button[aria-current="page"]{background:var(--teal-strong,#143F54)!important;color:#fff!important}
body.cmg-on .content{padding-bottom:120px!important}
@media (prefers-color-scheme:dark){body.cgx-full .content{background:transparent}.cmg-fx{background:var(--surface,#1E2427);border-color:#3A3420;color:#EEF1F2}.cmg-fx .cmg-fxa{color:#EEF1F2}.cgx-gf{background:#2A3236}.cgx-gn{color:#EEF1F2}.cgx-mais,.cgx-x,.cgx-vz{background:var(--surface,#1E2427)}
  body.cmg-on .bottomnav{background:rgba(30,36,39,.86)!important;border-color:rgba(255,255,255,.08)!important}body.cmg-on .bottomnav button[aria-current="page"]{background:#EEF1F2!important;color:#1C1D21!important}}`; document.head.appendChild(st); }
/* Previsão do gestor (29/12 14h07) */
{ const st=document.createElement('style'); st.id='cgx-prev'; st.textContent=`
.cgp-mn{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:14px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:4px}
.cgp-mn b{font-size:18px;font-weight:600;color:#fff}.cgp-mn button{width:48px;height:44px;border:0;border-radius:12px;background:rgba(255,255,255,.1);color:#fff;font:inherit;font-size:24px;line-height:1;cursor:pointer}.cgp-mn button:disabled{opacity:.3;cursor:default}
.cgx-hero .cgp-mn+.cgx-nums{margin-top:12px}.cgx-hero .cgx-nums>div{display:flex;flex-direction:column;gap:2px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1);border-radius:18px;padding:14px 12px}
.cgx-hero .cgx-nums>div b{font-size:26px}
.cgp-ap{background:#fff;border-radius:24px;padding:18px;display:flex;flex-direction:column;gap:14px;box-shadow:0 1px 2px rgba(20,63,84,.05),0 12px 30px rgba(20,63,84,.10);border:1px solid #EDE3C9}
.cgp-apt{display:flex;gap:12px;align-items:center}.cgp-apt .cmg-fxi{background:#FFF1CF;color:#8A5A00}.cgp-apt b{display:block;font-size:19px;color:var(--ink,#1A1A1A)}.cgp-apt small{font-size:15px;color:var(--muted,#6B6558)}
.cgp-ap .cmg-bts{grid-template-columns:3fr 2fr}.cgp-ap .cmg-bt.ok{background:var(--teal-strong,#143F54);box-shadow:0 8px 20px rgba(20,63,84,.3)}
.cmg-fx.cgp-w{background:#FDF0EF;border-color:#F1CFCB}.cmg-fx.cgp-w .cmg-fxi{background:#fff;color:var(--crit-ink,#A2453D)}.cmg-fx.cgp-w .cmg-fxt small{color:var(--crit-ink,#A2453D)}
.cgp-ts{display:flex;flex-direction:column;gap:10px}
.cgp-t{display:flex;align-items:center;gap:14px;width:100%;text-align:left;background:#fff;border:0;border-radius:22px;padding:14px 14px 14px 12px;font:inherit;color:inherit;cursor:pointer;box-shadow:0 1px 2px rgba(20,63,84,.04),0 10px 26px rgba(20,63,84,.07)}
.cgp-tm{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}.cgp-th{display:flex;justify-content:space-between;align-items:baseline;gap:10px}.cgp-th b{font-size:18px;font-weight:600;color:var(--ink,#1A1A1A)}.cgp-th strong{font-size:22px;font-weight:700;color:var(--teal-strong,#143F54);white-space:nowrap;font-variant-numeric:tabular-nums}
.cgp-tc{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.cgp-tc em{font-style:normal;font-size:13.5px;font-weight:700;border-radius:99px;padding:3px 9px;background:var(--sunken,#ECE6D8);color:var(--muted,#6B6558)}.cgp-tc em.up{background:var(--ok-tint,#E2EEE6);color:var(--ok-ink,#3F7D5C)}.cgp-tc em.dn{background:var(--crit-tint,#F4E1DE);color:var(--crit-ink,#A2453D)}.cgp-tc em.aj{background:var(--warn-tint,#F5ECD6);color:var(--warn-ink,#8A6326)}.cgp-tc small{font-size:13.5px;color:var(--faint,#8A9099)}
.cgp-bs{display:flex;flex-direction:column;gap:4px}.cgp-bs i{display:block;height:7px;border-radius:99px}.cgp-bs i.r{background:#C9D3D9}.cgp-bs i.p{background:var(--teal,#1B5C7A)}
.cgp-ch{flex:none;font-size:26px;color:var(--faint,#B3AB99)}
.cgp-lg{margin:-4px 4px 0;font-size:14px;color:var(--muted,#6B6558);display:flex;align-items:center;gap:8px;flex-wrap:wrap}.cgp-lg i{display:inline-block;width:18px;height:7px;border-radius:99px}.cgp-lg i.r{background:#C9D3D9}.cgp-lg i.p{background:var(--teal,#1B5C7A);margin-left:8px}
.cgp-it .cgx-itn small.cgp-mot{color:var(--warn-ink,#8A6326);font-weight:600}
@media (prefers-color-scheme:dark){.cgp-ap,.cgp-t{background:var(--surface,#1E2427);border-color:#3A3420}.cgp-bs i.r,.cgp-lg i.r{background:#3A464D}}`; document.head.appendChild(st); }
/* Previsão do gestor: sugestão × previsto e o mês corrente (29/12 14h24) */
{ const st=document.createElement('style'); st.id='cgx-prev2'; st.textContent=`
.cgp-avz{margin:0;padding:10px 14px;border-radius:14px;background:var(--warn-tint,#F5ECD6);color:var(--warn-ink,#8A6326);font-size:15px}
.cgp-ex{background:#fff;border-radius:22px;box-shadow:0 1px 2px rgba(20,63,84,.04),0 10px 26px rgba(20,63,84,.07);padding:4px 16px}
.cgp-ex summary{list-style:none;display:flex;align-items:center;gap:12px;min-height:64px;cursor:pointer}.cgp-ex summary::-webkit-details-marker{display:none}
.cgp-exi{flex:0 0 36px;height:36px;border-radius:50%;display:grid;place-items:center;background:var(--teal-tint,#E3ECF0);color:var(--teal-strong,#143F54);font-weight:800;font-size:18px}
.cgp-ex summary b{display:block;font-size:17px;color:var(--ink,#1A1A1A)}.cgp-ex summary small{font-size:14.5px;color:var(--muted,#6B6558)}
.cgp-ex p{margin:0 0 12px;font-size:16px;line-height:1.5;color:var(--ink,#1A1A1A)}.cgp-ex[open] summary{border-bottom:1px solid var(--line,#E5DFD0);margin-bottom:12px}
.cgp-mes{display:flex;flex-direction:column;gap:8px;width:100%;text-align:left;background:#fff;border:0;border-radius:22px;padding:16px 18px;font:inherit;color:inherit;cursor:pointer;box-shadow:0 1px 2px rgba(20,63,84,.04),0 10px 26px rgba(20,63,84,.07)}
.cgp-mt{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap}.cgp-mt b{font-size:40px;font-weight:700;letter-spacing:-.02em;color:var(--teal-strong,#143F54)}.cgp-mt span{font-size:15.5px;color:var(--muted,#6B6558)}
.cgp-pg{position:relative;display:block;height:12px;border-radius:99px;background:var(--sunken,#ECE6D8)}.cgp-pg i{position:absolute;left:0;top:0;bottom:0;border-radius:99px;background:var(--teal,#1B5C7A)}.cgp-pg u{position:absolute;top:-4px;bottom:-4px;width:3px;margin-left:-1px;border-radius:2px;background:var(--ink,#1A1A1A)}
.cgp-mes.ok .cgp-pg i{background:var(--ok-ink,#3F7D5C)}.cgp-mes.warn .cgp-pg i{background:var(--crit,#C0665D)}
.cgp-pgl{display:flex;justify-content:space-between;gap:8px;font-size:14.5px;color:var(--muted,#6B6558)}.cgp-pgl span:first-child{font-weight:700;color:var(--ink,#1A1A1A)}.cgp-mes.ok .cgp-pgl span:first-child{color:var(--ok-ink,#3F7D5C)}.cgp-mes.warn .cgp-pgl span:first-child{color:var(--crit-ink,#A2453D)}
.cgp-ate{font-size:14px;color:var(--faint,#8A9099)}.cgp-mes.vel .cgp-ate{color:var(--warn-ink,#8A6326);font-weight:600}.cgp-mes.vel .cgp-mt b{color:var(--faint,#8A9099)}
.cgp-tc em.vz,.cgp-lb.vz{background:#F1E9E8;color:var(--crit-ink,#A2453D)}
.cgp-lb{align-self:flex-start;font-style:normal;font-size:13px;font-weight:700;border-radius:99px;padding:2px 9px;margin-top:2px;background:var(--sunken,#ECE6D8);color:var(--muted,#6B6558)}.cgp-lb.aj{background:var(--warn-tint,#F5ECD6);color:var(--warn-ink,#8A6326)}.cgp-lb.ok{background:var(--ok-tint,#E2EEE6);color:var(--ok-ink,#3F7D5C)}
.cm5-bz{font-weight:600;color:var(--crit-ink,#A2453D);font-size:13px}.cm5-ths{display:block;font-weight:500;font-size:11px;text-transform:none;letter-spacing:0;opacity:.8}
@media (prefers-color-scheme:dark){.cgp-ex,.cgp-mes{background:var(--surface,#1E2427)}}`; document.head.appendChild(st); }
{ const st=document.createElement('style'); st.textContent=`.cmg-fx.cgp-f{background:var(--teal-wash,#EEF4F6);border-color:var(--teal-tint,#E3ECF0);cursor:default}.cmg-fx.cgp-f .cmg-fxi{background:#fff;color:var(--teal-strong,#143F54)}.cmg-fx.cgp-f .cmg-fxt small{color:var(--muted,#6B6558);font-weight:500}
.cgp-pgt{height:9px}.cgp-t .cgp-pg u{top:-3px;bottom:-3px}`; document.head.appendChild(st); }
