/* Tela dividida para trabalhar (13/12/2026). Pedido: "tem como no meu login eu conseguir dividir a tela do diário com a dos ranchos?"
   Diferente da "tela dividida" das TVs (tvsplit, js/08), que só mostra telas reduzidas: aqui as duas metades funcionam de verdade
   (marcar, filtrar, abrir janelas), cada uma com o painel inteiro dentro (iframe com ?emb=1&v=<tela>, mesmo login, sem menu nem topo).
   Padrão: Diário de bordo (Expedição) + Ranchos; cada lado troca para qualquer tela do menu da pessoa. Divisor arrastável,
   lado a lado ou em cima/embaixo, tudo guardado no aparelho (localStorage pfDiv). Botão "Dividir tela" no topo, só para a administradora
   (o "meu login" do pedido). Gasta o dobro de leitura do banco enquanto aberta (são dois painéis). Prefixo `dv`. */
(function(){ const P=window.Painel; if(!P) return; const S=P.S, esc=P.esc;
  const EMB=/[?&]emb=1\b/.test(location.search)&&window.self!==window.top;
  /* ---------- dentro da metade: sem menu e sem topo, abre direto na tela pedida ---------- */
  if(EMB){ const v=(location.search.match(/[?&]v=([a-z0-9_-]+)/i)||[])[1]||'';
    document.documentElement.classList.add('dv-emb'); if(/[?&](tv|tela)=/.test(location.search)) document.documentElement.classList.add('dv-embtv');
    document.head.insertAdjacentHTML('beforeend',`<style id="dv-emb-css">html.dv-emb nav.side,html.dv-emb header.top,html.dv-emb nav.bottomnav,html.dv-emb .tp-pop,html.dv-emb #apr-bar{display:none!important}
      html.dv-emb .main{margin-left:0!important;padding-left:0!important;width:100%!important}html.dv-emb .app{grid-template-columns:1fr!important;padding-left:0!important}
      html.dv-emb:not(.dv-embtv) #view{padding-top:14px!important}</style>`);
    if(v){ let n=0; const t=setInterval(()=>{ n++; try{ if(S.acs&&S.acs.pronto&&S.user){ clearInterval(t); if(P.viewOk(v)) P.go(v); } }catch(e){} if(n>150) clearInterval(t); },200); }
    return; }
  /* ---------- a tela dividida ---------- */
  const st=(()=>{ let o={}; try{ o=JSON.parse(localStorage.getItem('pfDiv')||'{}')||{}; }catch(e){} return {a:o.a||'bordo',b:o.b||'ranchos',r:+o.r>15&&+o.r<85?+o.r:50,vert:!!o.vert}; })();
  const guarda=()=>{ try{ localStorage.setItem('pfDiv',JSON.stringify(st)); }catch(e){} };
  const pode=()=>{ try{ return P.dono(); }catch(e){ return false; } };
  /* telas que a pessoa tem no menu (lidas do próprio menu lateral) */
  function telas(){ const m=new Map(); document.querySelectorAll('#navlist [data-go]').forEach(b=>{ const v=b.dataset.go, n=(b.innerText||b.getAttribute('aria-label')||v).replace(/\s+/g,' ').trim(); if(v&&v!=='divide'&&!m.has(v)&&P.viewOk(v)) m.set(v,n); });
    [['bordo','Diário de bordo'],['ranchos','Ranchos']].forEach(([v,n])=>{ if(!m.has(v)&&P.viewOk(v)) m.set(v,n); }); return [...m.entries()]; }
  /* 13/12 ("e consigo fazer isso com as tvs?" → "só no meu"): as TVs também entram, cada uma pelo mesmo link que já abre ela sozinha
     (?tv=bordo, ?tv=motoristas, ?tv=comercial; as da fábrica por ?tela=<k>, js/26). Na metade, a TV é desenhada na largura de uma TV
     (mín. 1280px) e reduzida para caber, como na tela dividida da fábrica, para não espremer as colunas. */
  const TVS=[['tv:bordo','TV do diário'],['tv:motoristas','TV dos motoristas'],['tv:comercial','TV Comercial'],['tela:monitor','TV dos ranchos (monitor do almoxarifado)'],
    ['tela:tvfab','TV Produção do dia'],['tela:ritmo','TV Previsto × Realizado'],['tela:manut','TV Manutenção'],['tela:silos','TV Silos'],['tela:cal','TV Calendário da semana']];
  const ehTV=v=>/^(tv|tela):/.test(v||'');
  const qs=v=>{ const m=/^(tv|tela):(.+)$/.exec(v||''); return m?m[1]+'='+encodeURIComponent(m[2]):'v='+encodeURIComponent(v); };
  const src=v=>'./?emb=1&'+qs(v);
  const nomeDe=v=>{ const t=TVS.find(x=>x[0]===v)||telas().find(x=>x[0]===v); return t?t[1]:v; };
  function lado(k){ const v=st[k], ts=telas(); return `<section class="dv-p" data-k="${k}"><header class="dv-ph"><select data-dv="${k}" aria-label="Tela do lado ${k==='a'?'1':'2'}">${ts.some(([x])=>x===v)||TVS.some(([x])=>x===v)?'':`<option value="${esc(v)}" selected>${esc(v)}</option>`}
        <optgroup label="Telas do painel">${ts.map(([x,n])=>`<option value="${esc(x)}" ${x===v?'selected':''}>${esc(n)}</option>`).join('')}</optgroup>
        <optgroup label="Telas de TV">${TVS.map(([x,n])=>`<option value="${esc(x)}" ${x===v?'selected':''}>${esc(n)}</option>`).join('')}</optgroup></select>
      <button type="button" class="dv-b" data-act="dv-so" data-v="${k}" title="Abrir só esta tela">Abrir só esta</button></header>
      <div class="dv-fr${ehTV(v)?' tv':''}"><iframe class="dv-if" id="dv-if-${k}" src="${src(v)}" title="${esc(nomeDe(v))}"></iframe></div></section>`; }
  /* TV na metade: desenhada com largura de TV e reduzida. O tamanho vai numa <style> fora do #view para o morph não apagar. */
  function escala(){ let css=''; ['a','b'].forEach(k=>{ if(!ehTV(st[k])) return; const f=document.querySelector(`.dv-p[data-k="${k}"] .dv-fr`); if(!f) return;
      const w=f.clientWidth, h=f.clientHeight; if(!w||!h) return; const W=Math.max(1280,w), q=w/W;
      css+=`#dv-if-${k}{position:absolute;left:0;top:0;width:${W}px;height:${Math.round(h/q)}px;transform:scale(${q.toFixed(4)});transform-origin:0 0}`; });
    let el=document.getElementById('dv-esc-css'); if(!el){ el=document.createElement('style'); el.id='dv-esc-css'; document.head.appendChild(el); } if(el.textContent!==css) el.textContent=css; }
  addEventListener('resize',()=>{ if(S.view==='divide') escala(); });
  /* modo TV: tela cheia, sem menu e sem os controles (voltam ao mexer o mouse); Esc ou "Sair da TV" volta */
  function tvLiga(on){ document.body.classList.toggle('dv-tvm',on); try{ if(on&&!document.fullscreenElement&&document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(()=>{}); if(!on&&document.fullscreenElement) document.exitFullscreen().catch(()=>{}); }catch(e){} setTimeout(escala,60); setTimeout(escala,400); }
  document.addEventListener('fullscreenchange',()=>{ if(!document.fullscreenElement&&document.body.classList.contains('dv-tvm')) tvLiga(false); });
  document.addEventListener('keydown',ev=>{ if(ev.key==='Escape'&&document.body.classList.contains('dv-tvm')) tvLiga(false); });
  let mexT=0; document.addEventListener('pointermove',()=>{ if(!document.body.classList.contains('dv-tvm')) return; document.body.classList.add('dv-mexeu'); clearTimeout(mexT); mexT=setTimeout(()=>document.body.classList.remove('dv-mexeu'),2500); });
  setInterval(()=>{ if(S.view!=='divide'&&document.body.classList.contains('dv-tvm')) tvLiga(false); },1000);
  function render(){ requestAnimationFrame(escala); if(!pode()) return '<section class="card"><div class="empty">A tela dividida está liberada só para a administradora.</div></section>';
    /* o painel redesenha sozinho com frequência: a tela 'divide' usa o morph do núcleo (MORPH_VIEWS, js/01), então o HTML igual não mexe nas metades */
    return `<div class="dv-wrap${st.vert?' vert':''}" style="--dv:${st.r}%">
      <div class="dv-top"><b>Tela dividida</b><span class="dv-dica">Cada lado funciona como o painel normal. Arraste o meio para mudar o tamanho.</span>
        <button type="button" class="dv-b" data-act="dv-vert">${st.vert?'Lado a lado':'Em cima e embaixo'}</button><button type="button" class="dv-b" data-act="dv-troca">Trocar os lados</button><button type="button" class="dv-b dv-tvb" data-act="dv-tv">Modo TV</button><button type="button" class="dv-b" data-act="dv-sair">Fechar</button></div>
      <div class="dv-cols">${lado('a')}<div class="dv-gut" role="separator" aria-label="Mudar o tamanho" tabindex="0"></div>${lado('b')}</div>
      <button type="button" class="dv-tvx" data-act="dv-tvx">✕ Sair da TV</button></div>`; }
  document.addEventListener('change',ev=>{ const s=ev.target; if(!s||!s.dataset||!s.dataset.dv) return; st[s.dataset.dv]=s.value; guarda(); P.render(); });
  document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act^="dv-"]'); if(!b) return; ev.preventDefault(); const a=b.dataset.act;
    if(a==='dv-abrir'){ P.go('divide'); return; }
    if(a==='dv-sair'){ history.length>1?history.back():P.go('bordo'); setTimeout(()=>{ if(S.view==='divide') P.go('bordo'); },300); return; }
    if(a==='dv-troca'){ [st.a,st.b]=[st.b,st.a]; guarda(); P.render(); return; }
    if(a==='dv-vert'){ st.vert=!st.vert; guarda(); P.render(); return; }
    if(a==='dv-tv'){ tvLiga(true); return; }
    if(a==='dv-tvx'){ tvLiga(false); return; }
    if(a==='dv-so'){ const v=st[b.dataset.v]; if(ehTV(v)){ window.open(location.pathname+'?'+qs(v),'_blank','noopener'); return; } tvLiga(false); P.go(v); return; } });
  /* arrastar o meio */
  document.addEventListener('pointerdown',ev=>{ const g=ev.target.closest&&ev.target.closest('.dv-gut'); if(!g) return; ev.preventDefault(); const w=g.closest('.dv-cols'), R=w.getBoundingClientRect(); document.body.classList.add('dv-arr');
    const mv=e=>{ const r=st.vert?(e.clientY-R.top)/R.height:(e.clientX-R.left)/R.width; st.r=Math.max(18,Math.min(82,Math.round(r*100))); const ww=document.querySelector('.dv-wrap'); if(ww) ww.style.setProperty('--dv',st.r+'%'); escala(); };
    /* ao soltar, redesenha com o tamanho novo (o morph só troca o style) */
    const up=()=>{ document.removeEventListener('pointermove',mv); document.removeEventListener('pointerup',up); document.body.classList.remove('dv-arr'); guarda(); P.render(); };
    document.addEventListener('pointermove',mv); document.addEventListener('pointerup',up); });
  /* botão no topo, só para a administradora */
  new MutationObserver(()=>{ const r=document.querySelector('header.top .top-r'); if(!r) return; const tem=r.querySelector('[data-act="dv-abrir"]');
    if(pode()&&!tem){ const b=document.createElement('button'); b.type='button'; b.className='tvbtn dv-tb'; b.dataset.act='dv-abrir'; b.title='Duas telas do painel lado a lado, funcionando (ex.: Diário de bordo e Ranchos)'; b.textContent='DIVIDIR TELA'; r.insertBefore(b,r.firstChild); }
    else if(!pode()&&tem) tem.remove(); }).observe(document.documentElement,{childList:true,subtree:true});
  P.registrarModulo({ id:'divide', nome:'Tela dividida', ic:'grid', telas:{ divide:{ nome:'Tela dividida', mob:'Dividida', render, menu:false } } });
  document.head.insertAdjacentHTML('beforeend',`<style id="dv-css">
  .dv-wrap{display:flex;flex-direction:column;height:calc(100vh - 96px);min-height:480px;margin:-8px 0 0}
  .dv-top{display:flex;align-items:center;gap:10px;padding:0 0 10px;flex-wrap:wrap}.dv-top b{font-size:17px;color:#163c52}.dv-dica{flex:1;color:#6b7c85;font-size:13px;min-width:200px}
  .dv-b{height:34px;padding:0 12px;border:1px solid #d6dee3;background:#fff;border-radius:6px;font:inherit;font-size:13.5px;font-weight:600;color:#163c52;cursor:pointer;white-space:nowrap}
  .dv-cols{flex:1;display:grid;grid-template-columns:var(--dv) 8px 1fr;min-height:0}.dv-wrap.vert .dv-cols{grid-template-columns:1fr;grid-template-rows:var(--dv) 8px 1fr}
  .dv-p{display:flex;flex-direction:column;min-width:0;min-height:0;border:1px solid #e2e8ec;border-radius:8px;overflow:hidden;background:#f2f4f6}
  .dv-ph{display:flex;gap:8px;align-items:center;padding:6px 8px;background:#fff;border-bottom:1px solid #e2e8ec}.dv-ph select{flex:1;min-width:0;height:32px;border:1px solid #d6dee3;border-radius:6px;font:inherit;font-size:13.5px;font-weight:600;color:#163c52;padding:0 8px;background:#fff}
  .dv-if{flex:1;width:100%;border:0;background:#f2f4f6}
  .dv-gut{cursor:col-resize;display:grid;place-items:center}.dv-gut::after{content:"";width:3px;height:40px;border-radius:2px;background:#c3ced5}.dv-wrap.vert .dv-gut{cursor:row-resize}.dv-wrap.vert .dv-gut::after{width:40px;height:3px}
  body.dv-arr .dv-if{pointer-events:none}body.dv-arr{user-select:none}
  .tvbtn.dv-tb{margin-right:6px}
  .dv-fr{flex:1;position:relative;overflow:hidden;min-height:0;display:flex}.dv-fr.tv{background:#0e1a22}
  .dv-tvb{background:#163c52;color:#fff;border-color:#163c52}
  .dv-tvx{display:none}
  body.dv-tvm nav.side,body.dv-tvm header.top,body.dv-tvm nav.bottomnav{display:none!important}
  body.dv-tvm .dv-wrap{position:fixed;inset:0;z-index:60;height:100vh;margin:0;background:#0e1a22;padding:4px}
  body.dv-tvm .dv-top,body.dv-tvm .dv-ph{display:none}
  body.dv-tvm.dv-mexeu .dv-ph{display:flex}
  body.dv-tvm .dv-p{border:0;border-radius:0}
  body.dv-tvm .dv-cols{grid-template-columns:var(--dv) 4px 1fr}body.dv-tvm .dv-wrap.vert .dv-cols{grid-template-columns:1fr;grid-template-rows:var(--dv) 4px 1fr}
  body.dv-tvm .dv-gut::after{background:#2b3c47}
  body.dv-tvm.dv-mexeu .dv-tvx{display:block;position:fixed;right:14px;bottom:14px;z-index:61;height:40px;padding:0 16px;border:0;border-radius:6px;background:rgba(255,255,255,.92);color:#163c52;font:inherit;font-weight:700;cursor:pointer}
  @media (max-width:900px){ .dv-cols{grid-template-columns:1fr!important;grid-template-rows:1fr 8px 1fr} .dv-gut{cursor:row-resize} }
  </style>`);
})();
