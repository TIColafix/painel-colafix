/* Visual "premium" do faturamento (13/12/2026). Pedido: "tem alguma sugestão para deixar todo o módulo do faturamento com design mais
   premium?" → imagens de antes/depois da TV (clara e escura) → "tá bom, agora precisamos mudar esses módulos também" (Agendamentos,
   Comercial, Diário de bordo). Escolha seguida: a sugestão dada — TV escura no aparelho da TV do pátio, clara no computador, com troca
   no rodapé da TV (guardada no aparelho).
   Uma camada só de visual, sem mexer na lógica: quando a tela é de um desses módulos, o body ganha `pf` (e a TV `bd-prem`, `bd-esc`).
   Regras: cor só para exceção (atraso vermelho, espera âmbar, finalizado cinza); sem fundo colorido em linha nem em selo (selo vira
   texto com bolinha); botões, chips, cartões e campos com cantos de 6–8 px, borda fina e sem sombra; sem emoji na interface
   (tirados do texto na hora de desenhar, só nessas telas); números com algarismos de largura igual.
   Para voltar ao visual antigo: localStorage pfVisual='0'. Prefixo `pf`. */
(function(){ const P=window.Painel; if(!P) return; const S=P.S;
  const TELAS=new Set(['bordo','bordorel','bordosol','bordotv','agsol','agcal','agendamentos']); /* + todas as telas do Comercial (com*) */
  const ehCom=v=>/^com/.test(String(v||''));
  const desl=()=>{ try{ return localStorage.getItem('pfVisual')==='0'; }catch(e){ return false; } };
  /* TV: escura por padrão no login da TV do pátio (tvbordo) e no link ?tv=bordo; clara no computador. Troca guardada no aparelho. */
  const temaTV=()=>{ try{ const t=localStorage.getItem('pfTemaTV'); if(t==='escuro'||t==='claro') return t; }catch(e){}
    const A=S.acs||{}; return ((A.doc||{}).perfil==='tvbordo'||/[?&]tv=bordo\b/.test(location.search))?'escuro':'claro'; };
  function marca(){ const v=S.view, on=!desl()&&(TELAS.has(v)||ehCom(v)), tv=on&&v==='bordotv'; const b=document.body; if(!b) return;
    b.classList.toggle('pf',on); b.classList.toggle('bd-prem',tv); b.classList.toggle('bd-esc',tv&&temaTV()==='escuro'); }
  /* tira os emojis do texto desenhado (só nas telas do faturamento) */
  /* só emoji de figura (📦 🔎 🔍 🏆 📷 ⏳ ⚠ ⛶ ⏸ ✅ ❌ ⭐); ✓ ✕ ↗ ‹ › ▾ continuam, são sinais do texto */
  const RE=/(?:[\u{1F000}-\u{1FAFF}\u26A0\u23F3\u231B\u26F6\u23F8\u23F9\u23EF\u2705\u274C\u2B50])\uFE0F?\s?/gu;
  function semEmoji(raiz){ if(!raiz) return; const w=document.createTreeWalker(raiz,NodeFilter.SHOW_TEXT,{acceptNode:n=>{ const p=n.parentElement; return p&&!p.closest('input,textarea,select,[data-pf-emoji]')?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT; }}); let n;
    const xs=[]; while((n=w.nextNode())) if(RE.test(n.nodeValue)){ RE.lastIndex=0; xs.push(n); } xs.forEach(t=>{ t.nodeValue=t.nodeValue.replace(RE,''); }); }
  let pend=false; const passa=()=>{ pend=false; marca(); if(document.body.classList.contains('pf')){ semEmoji(document.getElementById('view')); semEmoji(document.querySelector('.bd-tv')); } };
  /* o tema entra antes de a TV medir as células (tvCabe/tvEncolhe), senão a letra muda depois e corta */
  new MutationObserver(()=>{ marca(); if(pend) return; pend=true; requestAnimationFrame(passa); }).observe(document.documentElement,{childList:true,subtree:true,characterData:false});
  /* botão do tema no rodapé da TV */
  const poeBotao=()=>{ const f=document.querySelector('footer.bd-tvf .r'); if(!f||f.querySelector('[data-act="pf-tema"]')||desl()) return; const b=document.createElement('button'); b.type='button'; b.className='bd-tvcong'; b.dataset.act='pf-tema';
    b.textContent=temaTV()==='escuro'?'Tela clara':'Tela escura'; b.title='Trocar o fundo da TV (fica guardado neste aparelho)'; f.insertBefore(b,f.firstChild); };
  new MutationObserver(()=>{ if(S.view==='bordotv') poeBotao(); }).observe(document.documentElement,{childList:true,subtree:true});
  document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act="pf-tema"]'); if(!b) return; ev.preventDefault();
    try{ localStorage.setItem('pfTemaTV',temaTV()==='escuro'?'claro':'escuro'); }catch(e){} marca(); b.textContent=temaTV()==='escuro'?'Tela clara':'Tela escura'; });
  P.visualFat={marca,temaTV};

  document.head.insertAdjacentHTML('beforeend',`<style id="pf-css">
  /* ===== telas do faturamento (claro) ===== */
  body.pf{--pfl:#e2e8ec;--pfk:#163c52;--pfm:#5f707a;--pff:#97a5ad;--pfa:#c62828;--pfw:#a86200;--pfg:#2e7d4f;--pfb:#2b6c8f}
  body.pf #view{font-variant-numeric:tabular-nums}
  body.pf #view .btn,body.pf #view a.btn,body.pf #view .bd-b1,body.pf #view .bd-b2{border-radius:6px!important;box-shadow:none!important}
  body.pf #view .btn.sec{border:1px solid var(--pfl)!important}
  body.pf #view .chip,body.pf #view .pc-chip,body.pf #view .bd-fc,body.pf #view .ag-fdb,body.pf #view .seg,body.pf #view .seg button,body.pf #view .chips button{border-radius:6px!important}
  body.pf #view input.txt,body.pf #view select.txt,body.pf #view input[type=search],body.pf #view .bd-sq,body.pf #view .ag-q,body.pf #view input:not([type=checkbox]):not([type=radio]){border-radius:6px!important}
  body.pf #view section.card,body.pf #view .pc-card,body.pf #view .bd-card,body.pf #view .ag-kpi,body.pf #view .agq-col,body.pf #view .ag-cal,body.pf #view .ag-dp,body.pf #view .cm2-mn,body.pf #view .cm2-tw,body.pf #view .cm4-lin,body.pf #view .bd-cd,body.pf #view .agq-c{border-radius:8px!important;box-shadow:none!important}
  body.pf #view section.card,body.pf #view .pc-card,body.pf #view .bd-card,body.pf #view .ag-kpi,body.pf #view .agq-col,body.pf #view .ag-cal,body.pf #view .ag-dp{border:1px solid var(--pfl)!important}
  body.pf #view .cm2-st,body.pf #view .cm3-hero{border-radius:10px!important}
  body.pf #view .ag-kic{border-radius:6px!important}
  /* cartões de número do topo (div sem classe no diário e no relatório) */
  body.pf #view .bd-kpis>div,body.pf #view .bd-rk4>div{border-radius:8px!important;box-shadow:none!important;border:1px solid var(--pfl)!important}
  /* selos: texto com bolinha, sem fundo */
  body.pf #view span.bd-ag,body.pf #view span.bd-tp,body.pf #view span.bd-pi,body.pf #view span.bd-cdtag,body.pf #view span.agq-s,body.pf #view span.ag-emp,body.pf #view span.cm3-pl{background:transparent!important;border:0!important;border-radius:0!important;padding-left:0!important;padding-right:0!important;font-weight:600!important;display:inline-flex;align-items:center;gap:.35em}
  body.pf #view span.bd-ag::before,body.pf #view span.bd-pi.ok::before,body.pf #view span.agq-s::before,body.pf #view span.ag-emp::before{content:"";width:.5em;height:.5em;border-radius:50%;background:currentColor;flex:none}
  body.pf #view span.bd-tp{color:var(--pfm)!important;font-size:.9em}
  body.pf #view span.bd-cdtag{color:var(--pff)!important;text-transform:uppercase;font-size:.72em;letter-spacing:.05em}
  body.pf #view span.bd-pi{color:var(--pfm)!important}body.pf #view span.bd-pi.ok{color:var(--pfg)!important}
  body.pf #view span.ag-emp.cf{color:#b0322a!important}body.pf #view span.ag-emp.fx{color:var(--pfg)!important}
  /* tabela do diário: sem fundo colorido nas linhas; atraso só no número */
  body.pf #view table.bd-tab tbody td{background:transparent!important}
  body.pf #view table.bd-tab tbody tr:nth-child(even) td{background:#fafbfc!important}
  body.pf #view table.bd-tab tbody tr.fim td{background:#e3f4e9!important}body.pf #view table.bd-tab tbody tr.fim td:first-child{box-shadow:inset 4px 0 0 var(--pfg)}
  body.pf #view table.bd-tab tbody tr.atr td:first-child{box-shadow:inset 4px 0 0 var(--pfa)!important}
  body.pf #view table.bd-tab tbody tr{border-left:0!important}
  body.pf #view table.bd-tab thead th{background:#fff!important;color:var(--pfm)!important;border-bottom:2px solid var(--pfk)!important}
  body.pf #view .bd-ok{background:transparent!important;color:var(--pfm)!important;border:0!important}
  body.pf #view .bd-atr{background:transparent!important;color:var(--pfa)!important;border:1px solid rgba(198,40,40,.35)!important;font-weight:700!important;border-radius:6px!important}
  body.pf #view .bd-esp{background:transparent!important;color:var(--pfw)!important;border:1px solid rgba(168,98,0,.35)!important;border-radius:6px!important}
  body.pf #view .bd-mnb,body.pf #view .bd-px{border-radius:6px!important}
  body.pf #view .bd-mnb.crit{background:transparent!important;color:var(--pfa)!important;border:1px solid rgba(198,40,40,.4)!important}
  body.pf #view .bd-seg2{border-radius:6px!important}
  /* quadro dos agendamentos: coluna branca com faixa de cor em cima */
  body.pf #view section.bd-col{background:#fff!important;border:1px solid var(--pfl)!important;border-top:3px solid #8796a0!important;border-radius:8px!important;box-shadow:none!important}
  body.pf #view section.bd-col.focco{border-top-color:#8a6d3b!important}body.pf #view section.bd-col.avaliacao{border-top-color:#d08a1e!important}
  body.pf #view section.bd-col.liberado{border-top-color:var(--pfg)!important}body.pf #view section.bd-col.carregada{border-top-color:var(--pfb)!important}
  body.pf #view .bd-cdcg{background:#f6f8f9!important;border-radius:6px!important}
  body.pf #view .bd-kp{border-radius:6px!important}
  /* avisos: faixa na lateral, cantos retos */
  body.pf #view .bd-nota,body.pf #view .pc-aviso,body.pf #view .cm2-ad,body.pf #view .banner{border-radius:6px!important;box-shadow:none!important}
  body.pf #view .bd-nota,body.pf #view .pc-aviso.warn{border-left:3px solid var(--pfw)!important}
  body.pf #view .cm2-ad.crit{border-left:3px solid var(--pfa)!important}body.pf #view .pc-aviso.info{border-left:3px solid var(--pfb)!important}
  body.pf #view nav button,body.pf #view .bd-tabs button,body.pf #view button[aria-pressed]:not(.ag-cd){border-radius:6px!important}
  body.pf #view .ag-cd{border-radius:6px!important}body.pf #view .ag-cd.hj{color:var(--pfk)!important}
  body.pf #view .bd-sq,body.pf #view label:has(>.bd-sq){border-radius:6px!important}

  /* ===== TV do diário (bd-prem; bd-esc = escura) ===== */
  body.bd-prem{--pb:#f2f4f6;--pt:#ffffff;--pz:#fafbfc;--pl:#e4e9ed;--px:#16212a;--pm:#5f707a;--pf:#97a5ad;--ph:#0f2a3a;--pa:#c62828;--pw:#a86200;--pg:#2e7d4f;--pk:#163c52}
  body.bd-prem.bd-esc{--pb:#0b151b;--pt:#111f28;--pz:#13232d;--pl:#1f313c;--px:#e6edf1;--pm:#9fb2bd;--pf:#5f7684;--ph:#08121a;--pa:#ff6b6b;--pw:#f2b04a;--pg:#5cc98e;--pk:#4fa3d1}
  body.bd-prem .bd-tv{background:var(--pb)!important;color:var(--px)!important}
  body.bd-prem .bd-tvh{background:var(--ph)!important;box-shadow:none!important;border-bottom:1px solid rgba(255,255,255,.06)}
  body.bd-prem .bd-tvt button{background:transparent!important;color:#9fb4c1!important;border:0!important;border-radius:0!important;border-bottom:3px solid transparent!important;font-weight:600!important}
  body.bd-prem .bd-tvt button[aria-pressed="true"]{color:#fff!important;border-bottom-color:#4fa3d1!important}
  body.bd-prem .bd-tvk span{color:#9fb4c1!important;font-weight:500}body.bd-prem .bd-tvk b{color:#fff!important;font-weight:700}
  body.bd-prem .bd-tvc{font-weight:600!important;letter-spacing:.02em;font-variant-numeric:tabular-nums}
  body.bd-prem .bd-tvfs{background:transparent!important;border:1px solid rgba(255,255,255,.25)!important;border-radius:6px!important;color:#cfdbe2!important}
  body.bd-prem .bd-tvtab{background:var(--pt)!important;border:1px solid var(--pl)!important;border-radius:6px;overflow:hidden;font-variant-numeric:tabular-nums}
  body.bd-prem .bd-tvtab thead th{background:var(--pt)!important;color:var(--pm)!important;font-weight:600!important;border:0!important;border-bottom:2px solid var(--pk)!important;box-shadow:none!important}
  body.bd-prem .bd-tvtab tbody td{border:0!important;border-bottom:1px solid var(--pl)!important;background:transparent!important;color:var(--px)!important}
  body.bd-prem .bd-tvtab tbody tr{background:var(--pt)!important;box-shadow:none!important}
  body.bd-prem .bd-tvtab tbody tr:nth-child(even){background:var(--pz)!important}
  body.bd-prem .bd-tvtab tbody tr td:first-child{border-left:4px solid transparent!important;color:var(--pm)!important}
  body.bd-prem .bd-tvtab tbody tr.al td:first-child{border-left-color:var(--pa)!important}
  /* 14/12 ("os finalizados ficam verdes"): finalizado volta a ser a linha verde (antes do visual novo ficava cinza apagado) */
  body.bd-prem{--pfv:#d4f0de;--pfvi:#1d6b40}body.bd-prem.bd-esc{--pfv:#14382a;--pfvi:#7fdca6}
  body.bd-prem .bd-tvtab tbody tr.fim,body.bd-prem .bd-tvtab tbody tr.fim:nth-child(even){background:var(--pfv)!important}
  body.bd-prem .bd-tvtab tbody tr.fim td:first-child{border-left-color:var(--pg)!important;color:var(--pfvi)!important}
  body.bd-prem .bd-tvtab tbody tr.fim td.tet,body.bd-prem .bd-tvtab tbody tr.fim td.tet *{color:var(--pfvi)!important}
  /* 14/12 16h52 ("os faturados não estão se destacando"): faturado e ainda no pátio = linha azul (finalizado continua verde) */
  body.bd-prem{--pfa:#dceafb;--pfai:#1d4f91;--pfab:#2f6fbf}body.bd-prem.bd-esc{--pfa:#12304f;--pfai:#8cc2ff;--pfab:#4b8fe0}
  body.bd-prem .bd-tvtab tbody tr.fat,body.bd-prem .bd-tvtab tbody tr.fat:nth-child(even){background:var(--pfa)!important}
  body.bd-prem .bd-tvtab tbody tr.fat td:first-child{border-left:6px solid var(--pfab)!important;color:var(--pfai)!important}
  body.bd-prem .bd-tvtab tbody tr.fat td.tet:not(.atr):not(.pend),body.bd-prem .bd-tvtab tbody tr.fat td.tet:not(.atr):not(.pend) *{color:var(--pfai)!important;font-weight:800!important}
  body.pf #view table.bd-tab tbody tr.fat td{background:#e6effb!important}body.pf #view table.bd-tab tbody tr.fat td:first-child{box-shadow:inset 4px 0 0 #2f6fbf}
  /* 14/12 17h01 ("o carrega amanhã também está se misturando com os outros"): quem fica para amanhã (pernoite) = linha cinza (14/12 17h03: "fica cinza"),
     letra apagada e o AMANHÃ num selo cinza escuro; não compete com o azul (faturado) nem com o verde (finalizado) */
  body.bd-prem{--ppn:#dfe3e7;--ppni:#4b565d;--ppnb:#6b7780}body.bd-prem.bd-esc{--ppn:#2a3238;--ppni:#b9c3ca;--ppnb:#7d8a94}
  body.bd-prem .bd-tvtab tbody tr.bd-pn,body.bd-prem .bd-tvtab tbody tr.bd-pn:nth-child(even){background:var(--ppn)!important}
  body.bd-prem .bd-tvtab tbody tr.bd-pn td{opacity:.8}body.bd-prem .bd-tvtab tbody tr.bd-pn td:first-child{opacity:1;border-left:6px solid var(--ppnb)!important;color:var(--ppni)!important}
  body.bd-prem .bd-tvtab tbody tr.bd-pn td.pern{opacity:1;background:transparent!important;overflow:visible!important;text-overflow:clip!important}html body.bd-prem .bd-tvtab tbody tr td.tet.pern>button.bd-tvet{font-size:.74em!important;letter-spacing:0!important}
  body.bd-prem .bd-tvtab tbody tr td.tet.pern>*,html body.bd-prem .bd-tvtab tbody tr td.tet.pern>button.bd-tvet{display:inline-block;background:var(--ppnb)!important;color:#fff!important;border-radius:.4em;padding:.1em .35em;font-size:.78em!important;letter-spacing:0!important;font-weight:800!important;max-width:none!important;width:auto!important;min-width:0!important;overflow:visible!important;white-space:nowrap}body.bd-prem .bd-tvtab td.pern>* *{color:#fff!important}
  body.pf #view table.bd-tab tbody tr.bd-pn td{background:#e6e9ec!important;color:#4b565d}body.pf #view table.bd-tab tbody tr.bd-pn td:first-child{box-shadow:inset 4px 0 0 #6b7780}
  body.bd-prem .bd-tvtab td.tet.atr,body.bd-prem .bd-tvtab td.tet.atr *{color:var(--pa)!important;font-weight:800!important;background:transparent!important}
  body.bd-prem .bd-tvtab td.tet.pend,body.bd-prem .bd-tvtab td.tet.pend *{color:var(--pw)!important;font-weight:700!important;background:transparent!important}
  body.bd-prem .bd-tvtab td.tet button,body.bd-prem .bd-tvtab td.tet .bd-tvet{background:transparent!important;box-shadow:none!important;border:0!important}
  body.bd-prem .bd-tvtab td.mo,body.bd-prem .bd-tvtab td.pl{font-weight:700!important}
  body.bd-prem .bd-tvtab td.ag,body.bd-prem .bd-tvtab td.ag *{color:var(--pm)!important;font-weight:600!important}
  body.bd-prem .bd-tvtab td.ag.agendado b{color:var(--pg)!important}
  body.bd-prem .bd-tvtab td.dem,body.bd-prem .bd-tvtab td.dem *{color:var(--pw)!important;font-style:normal!important}
  body.bd-prem .bd-tvtab td.demsem,body.bd-prem .bd-tvtab td.demsem *{color:var(--pf)!important;font-style:normal!important;font-weight:500!important}
  body.bd-prem .bd-tvtab tr.al td.demsem,body.bd-prem .bd-tvtab tr.al td.demsem *{color:var(--pa)!important;font-weight:600!important}
  body.bd-prem .bd-tvtab .bd-tvcgb{background:transparent!important;border:1px solid var(--pl)!important;border-radius:4px!important;color:var(--px)!important;box-shadow:none!important}
  body.bd-prem .bd-tvtab .bd-tvemp{color:var(--pf)!important}
  body.bd-prem .bd-tvtab .psep-cb{background:transparent!important;border:0!important;color:var(--pm)!important}
  body.bd-prem .bd-tvtab .psep-cb.pedida{color:var(--pw)!important}
  body.bd-prem .bd-tvtab tr.dia td,body.bd-prem .bd-tvtab tr.dia th{background:var(--pb)!important;color:var(--pm)!important}
  body.bd-prem footer.bd-tvf{background:var(--pb)!important;border-top:1px solid var(--pl)!important}
  body.bd-prem footer.bd-tvf button{background:transparent!important;border:1px solid var(--pl)!important;border-radius:6px!important;color:var(--px)!important;font-weight:600!important;box-shadow:none!important}
  body.bd-prem footer.bd-tvf button[aria-pressed="true"]{background:var(--pk)!important;border-color:var(--pk)!important;color:#fff!important}
  body.bd-prem footer.bd-tvf .tvtx,body.bd-prem .bd-tvat{color:var(--pf)!important}
  body.bd-prem .bd-tvb.rola .bd-tvtab thead th{background-color:var(--pt)!important}
  body.bd-prem.bd-esc .bd-rkb,body.bd-prem.bd-esc .bd-tvitb{background:var(--pt)!important;color:var(--px)!important}
  /* 14/12 ("na tela escura os itens das cargas não aparecem"): na TV escura, a janela da carga (e as outras janelas com tabela) tinha
     cabeçalho e linhas pares claros com letra clara, e o código em azul-escuro sobre o fundo escuro */
  body.bd-prem.bd-esc .bd-tvitb table th{background:#0c2230!important;color:#cfe0ea!important;border-color:var(--pl)!important}
  body.bd-prem.bd-esc .bd-tvitb table tr,body.bd-prem.bd-esc .bd-tvitb table tbody tr:nth-child(even){background:transparent!important}
  body.bd-prem.bd-esc .bd-tvitb table td{background:transparent!important;color:var(--px)!important;border-color:var(--pl)!important}
  body.bd-prem.bd-esc .bd-tvitb table tbody tr:nth-child(even) td{background:rgba(255,255,255,.04)!important}
  body.bd-prem.bd-esc .bd-tvitb table td small,body.bd-prem.bd-esc .bd-tvitb table td.ps{color:var(--pm)!important}
  body.bd-prem.bd-esc .bd-tvitb table td.cd,body.bd-prem.bd-esc .bd-tvitb table td.cd *{color:#8fd0f5!important}
  body.bd-prem.bd-esc .bd-rkl{border-color:var(--pl)!important}body.bd-prem.bd-esc .bd-rkt b,body.bd-prem.bd-esc .bd-rkv b{color:var(--px)!important}
  body.bd-prem.bd-esc .bd-rkt span,body.bd-prem.bd-esc .bd-rkv{color:var(--pm)!important}body.bd-prem.bd-esc .bd-rkbar{background:var(--pz)!important}body.bd-prem.bd-esc .bd-rkbar i{background:var(--pk)!important}
  </style>`);
})();
