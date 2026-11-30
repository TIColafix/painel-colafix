/* Material das ordens (30/11/2026) · pedido: "o robô lendo, mas ele só tem que me informar se tem o material para o que eu quero
   apontar, que nem a tela ConsultaOrdem, e se tem mais premix do que a ordem, para eu conferir; visualmente fácil de entender".
   O robô das cargas lê "Ordens por rancho" (sistema Estruturas) e grava ordensfocco/e1 e e9:
     { emp, em, lido, ordens: { <nº>: { r (rancho), tp, dt, c, ds, q, p (pendente), dm:[{c,d,p (pendente),um,a (almox),s (saldo destino),w}] } } }
   Regras (só informa, nunca bloqueia nada):
     - Falta: saldo no almox de destino menor que o que a ordem ainda precisa.
     - Sobra de premix: item de premix (código M… e descrição começando com PREMIX) com saldo maior do que TODAS as ordens abertas
       pedem daquele premix naquele almox (o premix de uma ordem não é "sobra" só porque está guardado para outra).
     - Junto com as outras: tem para esta ordem, mas as ordens abertas somadas pedem mais do que o saldo (só aviso no detalhe).
   Lê os 2 documentos só quando alguém abre a tela ou Conferir apontamentos. */
(function(){ const P=window.Painel; if(!P) return;
  const O={ d:{}, ok:{}, f:'todas', q:'', emp:'1', ab:{}, lig:false };
  const esc=P.esc, N=v=>+v||0;
  const fN=v=>{ v=N(v); const r=Math.abs(v-Math.round(v))<1e-9; return v.toLocaleString('pt-BR',{minimumFractionDigits:0,maximumFractionDigits:r?0:3}); };
  const fD=iso=>iso?iso.slice(8,10)+'/'+iso.slice(5,7):'';
  const hm=iso=>{ try{ return new Date(iso).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}); }catch(e){ return ''; } };
  const ehPremix=d=>/^M/i.test(d.c||'')&&/^PREMIX/i.test(String(d.d||'').trim());
  function liga(){ if(O.lig) return; O.lig=true;
    ['1','9'].forEach(e=>P.inscrever('ordfocco-e'+e,()=>P.db().doc('ordensfocco/e'+e),s=>{ O.d[e]=s&&s.exists?s.data():null; O.ok[e]=true; O._c=null; P.rerender(); }));
    P.inscrever('ordfocco-lista',()=>P.db().doc('ordensfocco/lista'),s=>{ O.lista=s&&s.exists?s.data():null; P.rerender(); }); }

  /* conta tudo uma vez por leitura */
  function calc(emp){ const D=O.d[emp]; if(!D||!D.ordens) return null; if(O._c&&O._c.k===emp+'|'+D.lido) return O._c;
    const tot={};   /* soma do que TODAS as ordens abertas pedem de cada item em cada almox */
    for(const o of Object.values(D.ordens)) for(const d of o.dm||[]){ const k=d.c+'|'+d.a; tot[k]=(tot[k]||0)+N(d.p); }
    const xs=Object.entries(D.ordens).map(([n,o])=>{ const dm=(o.dm||[]).map(d=>{ const k=d.c+'|'+d.a, t=tot[k]||0, pre=ehPremix(d), s=d.s, p=N(d.p);
        const falta=s!=null&&s<p-1e-6, sobra=pre&&s!=null&&s>t+0.005, junto=!falta&&s!=null&&t>s+1e-6;
        return Object.assign({},d,{t,pre,falta,sobra,junto,qf:falta?p-s:0,qs:sobra?s-t:0}); });
      const nf=dm.filter(x=>x.falta).length, ns=dm.filter(x=>x.sobra).length;
      return { n, o, dm, nf, ns, st:nf?'falta':ns?'sobra':'ok' }; });
    xs.sort((a,b)=>(b.o.dt||'').localeCompare(a.o.dt||'')||b.n.localeCompare(a.n));
    O._c={k:emp+'|'+D.lido,xs,D}; return O._c; }
  const resumo=(emp,num)=>{ const c=calc(emp); return c?c.xs.find(x=>x.n===String(num)):null; };
  P.materialOrdem=num=>{ liga(); for(const e of ['1','9']){ const r=resumo(e,num); if(r) return r; } return null; };

  /* selo curto, igual em toda parte */
  function selo(x,grande){ const cl=grande?' g':'';
    if(x.st==='falta') return `<span class="of-st crit${cl}">✕ Falta ${x.nf} ${x.nf>1?'itens':'item'}</span>`;
    if(x.st==='sobra') return `<span class="of-st warn${cl}">! Sobra premix · conferir</span>`;
    return `<span class="of-st ok${cl}">✓ Tem o material</span>`; }
  function frase(x){
    if(x.st==='falta') return 'Não aponte ainda: falta '+x.dm.filter(d=>d.falta).map(d=>d.d.toLowerCase()).join(', ')+' no almoxarifado.';
    if(x.st==='sobra') return 'Tem tudo para apontar, mas tem mais premix guardado do que as ordens abertas pedem. Confira se não sobrou premix de uma ordem que já foi apontada.';
    return 'Pode apontar: o Focco tem todo o material desta ordem no almoxarifado.'; }
  function linhaPainel(n){ try{ const o=(P.S.ordens||[]).find(y=>String(y.num)===String(n)); if(!o) return ''; return `<span class="of-pn">No painel: ${esc(o.linha||'')}${o.produto?' · '+esc(String(o.produto).slice(0,40)):''}</span>`; }catch(e){ return ''; } }

  function detalhe(x){
    const lin=x.dm.slice().sort((a,b)=>(b.falta-a.falta)||(b.sobra-a.sobra)||(b.pre-a.pre)).map(d=>{
      const sit=d.falta?`<b class="of-t crit">✕ Falta ${fN(d.qf)} ${esc(d.um)}</b>`:d.sobra?`<b class="of-t warn">! Sobra ${fN(d.qs)} ${esc(d.um)}</b><small>todas as ordens abertas pedem ${fN(d.t)}</small>`
        :`<b class="of-t ok">✓ Tem</b>${d.junto?`<small>as ordens abertas somadas pedem ${fN(d.t)}: não dá para todas</small>`:d.pre&&d.t>N(d.p)+1e-6?`<small>o resto é de outras ordens (${fN(d.t)} no total)</small>`:''}`;
      return `<tr class="${d.falta?'crit':d.sobra?'warn':''}"><td data-r="Material"><code>${esc(d.c)}</code> ${esc(d.d)}${d.pre?' <span class="of-pm">premix</span>':''}</td>
        <td class="n" data-r="A ordem precisa">${fN(d.p)} <small>${esc(d.um)}</small></td><td class="n" data-r="Tem no almox ${esc(d.a)}">${d.s==null?'—':fN(d.s)} <small>almox ${esc(d.a)}</small></td><td data-r="Situação">${sit}</td></tr>`; }).join('');
    return `<div class="of-det"><p class="of-fr ${x.st}">${esc(frase(x))}</p>
      <table class="of-tb"><thead><tr><th>Material</th><th class="n">A ordem precisa</th><th class="n">Tem no almox</th><th>Situação</th></tr></thead><tbody>${lin||'<tr><td colspan="4">Sem demanda em aberto.</td></tr>'}</tbody></table></div>`; }

  function cartao(x,aberto){ const o=x.o;
    return `<article class="of-c ${x.st}${aberto?' ab':''}" data-b="${esc((x.n+' '+o.r+' '+o.c+' '+o.ds+' '+x.dm.map(d=>d.c+' '+d.d).join(' ')).toLowerCase())}">
      <button class="of-h" data-act="of-ab" data-v="${esc(x.n)}" aria-expanded="${aberto?'true':'false'}">
        <span class="of-n"><b>Ordem ${esc(x.n)}</b><small>${esc(o.tp||'')} · ${fD(o.dt)}${o.r?' · rancho '+esc(o.r):''}</small></span>
        <span class="of-it"><code>${esc(o.c)}</code> ${esc(o.ds)}${linhaPainel(x.n)}</span>
        <span class="of-q"><b>${fN(o.p)}</b><small>pendente de ${fN(o.q)}</small></span>
        ${selo(x)}<span class="of-ch" aria-hidden="true">›</span></button>
      ${aberto?detalhe(x):''}</article>`; }

  function vTela(){ liga();
    const emps=['1','9'].filter(e=>O.d[e]&&O.d[e].ordens), emp=emps.includes(O.emp)?O.emp:(emps[0]||'1'), c=calc(emp);
    const topo=`<div class="head"><div><div class="eyebrow">PRODUÇÃO · FOCCO</div><h1>Material das ordens</h1><div class="sub">Antes de apontar: o Focco tem o material da ordem no almoxarifado? E sobrou premix?</div></div></div>`;
    if(!O.ok['1']&&!O.ok['9']) return topo+'<section class="card"><div class="empty">Carregando…</div></section>';
    if(!c) return topo+P.ui.vazio({tit:'O robô ainda não leu as ordens',txt:'Quando o robô das cargas (versão de 30/11) estiver ligado com a parte "estruturas" no config.json, as ordens abertas do Focco aparecem aqui sozinhas a cada 15 minutos.'});
    const idade=(Date.now()-new Date(c.D.lido).getTime())/60000, velho=idade>45;
    const cont={todas:c.xs.length,falta:c.xs.filter(x=>x.st==='falta').length,sobra:c.xs.filter(x=>x.st==='sobra').length,ok:c.xs.filter(x=>x.st==='ok').length};
    const q=O.q.trim().toLowerCase(), exato=q?c.xs.find(x=>x.n===q||x.o.r===q):null;
    const lista=c.xs.filter(x=>O.f==='todas'||x.st===O.f);
    const chip=(k,t,cl)=>`<button class="of-chip ${cl||''}${O.f===k?' on':''}" data-act="of-f" data-v="${k}"><b>${cont[k]}</b> ${t}</button>`;
    return topo+`<div class="of">
      <div class="of-rb ${velho?'velho':''}"><span class="of-rt"><span class="of-dot"></span> ${velho?'Leitura antiga: ':'Lido do Focco '}${hm(c.D.lido)}${velho?' · confira se o robô está ligado':' · atualiza sozinho a cada 15 min'}</span>
        ${emps.length>1?`<span class="of-emp">${emps.map(e=>`<button class="${e===emp?'on':''}" data-act="of-emp" data-v="${e}">Empresa ${e}${e==='9'?' (Fixcol)':' (Colafix)'}</button>`).join('')}</span>`:''}</div>
      <label class="of-bus"><span class="gx-sr">Procurar ordem</span><input id="of-q" class="txt" placeholder="Bipe ou digite o nº da ordem, o rancho ou o código do item" value="${esc(O.q)}" autocomplete="off" inputmode="search"></label>
      ${exato?`<section class="of-grande ${exato.st}"><div class="of-gh">${selo(exato,true)}<div><b>Ordem ${esc(exato.n)}</b> · <code>${esc(exato.o.c)}</code> ${esc(exato.o.ds)}<small>pendente ${fN(exato.o.p)} · ${fD(exato.o.dt)}${exato.o.r?' · rancho '+esc(exato.o.r):''}</small></div></div>${detalhe(exato)}</section>`:''}
      <div class="of-chips">${chip('todas','ordens abertas')}${chip('falta','com falta de material','crit')}${chip('sobra','com sobra de premix','warn')}${chip('ok','com tudo','ok')}</div>
      <div class="of-l" id="of-l">${lista.length?lista.map(x=>cartao(x,!!O.ab[x.n])).join(''):P.ui.vazio({tit:'Nenhuma ordem aqui',txt:'Troque o filtro acima.'})}</div>
      <div class="of-leg">Como ler: "Tem no almox" é o saldo no almoxarifado de destino, na hora da leitura. "Sobra premix" quer dizer que tem mais premix guardado do que todas as ordens abertas pedem daquele premix. O painel só avisa: não bloqueia nada.</div>
    </div>`; }
  function filtra(){ const q=O.q.trim().toLowerCase(), ws=q.split(/\s+/).filter(Boolean);
    document.querySelectorAll('#of-l .of-c').forEach(a=>{ const b=a.dataset.b||''; a.hidden=ws.length?!ws.every(w=>b.includes(w)):false; }); }

  document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act^="of-"]'); if(!b) return; const a=b.dataset.act, v=b.dataset.v;
    if(a==='of-ab'){ O.ab[v]=!O.ab[v]; P.rerender(); }
    else if(a==='of-f'){ O.f=v; P.rerender(); }
    else if(a==='of-emp'){ O.emp=v; O._c=null; P.rerender(); } });
  let tq=null;
  document.addEventListener('input',ev=>{ if(ev.target.id!=='of-q') return; O.q=ev.target.value; filtra(); clearTimeout(tq); tq=setTimeout(()=>{ const c=calc(O.emp), q=O.q.trim().toLowerCase(); if(c&&c.xs.some(x=>x.n===q||x.o.r===q)||document.querySelector('.of-grande')) { const el=document.getElementById('of-q'), p=el?el.selectionStart:0; P.render(); setTimeout(()=>{ const e2=document.getElementById('of-q'); if(e2){ e2.focus(); try{ e2.setSelectionRange(p,p); }catch(e){} filtra(); } },0); } },300); });
  document.addEventListener('keydown',ev=>{ if(ev.target.id==='of-q'&&ev.key==='Enter'){ ev.preventDefault(); clearTimeout(tq); P.render(); setTimeout(()=>{ const e2=document.getElementById('of-q'); if(e2){ e2.focus(); e2.select(); } filtra(); },0); } });


  /* 30/11 (2): "não acha melhor ser um campo dentro das ordens? pra facilitar o máximo na programação"
     → selo na linha de cada ordem da Programação (coluna Situação) e quadro "Material no Focco" no topo da janela da ordem.
     Tocar no selo abre a lista do material numa janela, sem sair da Programação. */
  function seloLinha(r,n){ const t=r.st==='falta'?'✕ Falta material':r.st==='sobra'?'! Sobra premix':'✓ Material ok';
    return `<button class="of-mini ${r.st}" data-act="of-det" data-v="${esc(n)}" title="${esc(frase(r))}">${t}</button>`; }
  function quadroOrdem(r,n,aberto){ const h=`<div class="of-qoh"><span class="of-qot">MATERIAL NO FOCCO</span>${selo(r)}<small>lido ${hm(r._lido)}</small></div>`;
    return r.st==='ok'&&!aberto?`<details class="of-qo ok"><summary>${h}</summary>${detalhe(r)}</details>`:`<section class="of-qo ${r.st}">${h}${detalhe(r)}</section>`; }
  function marca(r,emp){ if(r){ const D=O.d[emp]; r._lido=D&&D.lido; } return r; }
  P.materialOrdem=num=>{ liga(); for(const e of ['1','9']){ const r=resumo(e,num); if(r) return marca(r,e); } return null; };
  if(P.envolverOrdem) P.envolverOrdem(
    (h,o)=>{ if(!o) return h; liga();
      /* a etiqueta da conferência vem do Focco de agora (não da última importação do arquivo) */
      const d=O.lista&&O.lista.ordens?diff():null;
      if(d){ h=h.replace(/<span class="pill warn" title="Aberta no painel, mas não veio na última importação do sistema">fora do sistema<\/span>/,'').replace(/<span class="pill crit" title="Encerrada no painel, mas ainda aberta no sistema">aberta no sistema<\/span>/,'');
        const tag=d.fora.includes(o)?'<span class="pill warn" title="Aberta no painel, mas não está aberta no Focco (leitura do robô)">fechada no Focco</span>':d.reab.includes(o)?'<span class="pill crit" title="Encerrada no painel, mas aberta no Focco (leitura do robô)">aberta no Focco</span>':'';
        if(tag){ const k='<span class="ofp">', i=h.indexOf(k), j=i<0?-1:h.lastIndexOf('</span>',i); if(j>=0) h=h.slice(0,j)+tag+h.slice(j); } }
      if(o.status!=='aberta') return h; const r=P.materialOrdem(o.num); if(!r) return h;
      const k='<span class="ofp">', i=h.indexOf(k); if(i<0) return h; const j=h.lastIndexOf('</span>',i); if(j<0) return h;
      return h.slice(0,j)+seloLinha(r,String(o.num))+h.slice(j); },
    (h,o)=>{ if(!o) return h; liga(); const r=P.materialOrdem(o.num); if(!r) return h; const k='✕</button></div>', i=h.indexOf(k); if(i<0) return h;
      return h.slice(0,i+k.length)+quadroOrdem(r,String(o.num))+h.slice(i+k.length); });
  document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act="of-det"]'); if(!b) return; ev.stopPropagation(); ev.preventDefault();
    const n=b.dataset.v, r=P.materialOrdem(n); if(!r) return;
    P.ui.janela({tit:'Ordem '+n+' · material no Focco',sub:r.o.c+' '+r.o.ds+' · pendente '+fN(r.o.p),corpo:`<div class="of">${quadroOrdem(r,n,true)}<button class="btn sec" data-act="of-todas" style="justify-self:start">Ver todas as ordens do Focco</button></div>`,larga:true}); },true);
  document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act="of-todas"]'); if(!b) return; try{ document.querySelectorAll('dialog[open]').forEach(d=>d.close()); }catch(e){} O.q=''; P.go('ordfocco'); });


  /* 30/11 (3): "quero substituir a importação o máximo possível". O robô lê a lista "Ordens abertas" (ConsultaOrdem, todas as
     ordens abertas, quantidade = pendente) → ordensfocco/lista; a "Ordens por rancho" (e1) completa com a quantidade total e o rancho.
     O painel monta o MESMO texto do CSV "Ordens_liberadas" e usa a conferência que já existe (novas → A programar, fora do sistema,
     encerradas no painel e abertas no sistema, pendente). Gravar continua no botão "Importar e conferir" (o robô só avisa). */
  const podeImp=()=>{ try{ return !P.soVer()&&P.viewOk('programacao'); }catch(e){ return false; } };
  function textoRobo(){ const L=O.lista; if(!L||!L.ordens) return '';
    const e1=(O.d['1']&&O.d['1'].ordens)||{}, tem=new Set((P.S.ordens||[]).map(o=>String(o.num)));
    const lin=['Ordem\tCód. Item\tDescrição\tDt. Inicio\tQtde.\tQtde. Pendente\tRancho'];
    for(const x of L.ordens){ const r=e1[x.n], dt=x.dt?x.dt.slice(8,10)+'/'+x.dt.slice(5,7)+'/'+x.dt.slice(0,4):'';
      /* total: da "Ordens por rancho"; sem ela, ordem nova entra com o pendente e a que já está no painel fica como está */
      const tot=r&&r.q!=null?r.q:(tem.has(String(x.n))?'':x.q);
      const br=v=>v===''||v==null?'':String(v).replace('.',',');
      lin.push([x.n,x.c,String(x.d||'').replace(/\t/g,' '),dt,br(tot),br(x.q),(r&&r.r)||''].join('\t')); }
    return lin.join('\n'); }
  function diff(){ const L=O.lista; if(!L||!L.ordens) return null; const os0=P.S.ordens||[]; if(O._df&&O._df.L===L&&O._df.os===os0&&O._df.n===os0.length&&Date.now()-O._df.t<1500) return O._df.r; const r=diff0(L); O._df={L,os:os0,n:os0.length,t:Date.now(),r}; return r; }
  function diff0(L){ const set=new Set(L.ordens.map(x=>String(x.n)));
    const os=P.S.ordens||[], tem=new Set(os.map(o=>String(o.num))), ens=new Set(os.filter(o=>o.ensaca).map(o=>String(o.ensaca)));
    const novas=L.ordens.filter(x=>!tem.has(String(x.n))&&!ens.has(String(x.n)));
    const fora=os.filter(o=>o.status==='aberta'&&!set.has(String(o.num))&&(o.criadaEm||'')<=L.lido);
    const abN=new Set(os.filter(o=>o.status==='aberta').map(o=>String(o.num)));
    const reab=os.filter(o=>(o.status==='encerrada'||o.status==='cancelada')&&set.has(String(o.num))&&!abN.has(String(o.num))&&(!o.fimEm||o.fimEm<L.lido));
    return {novas,fora,reab,n:L.ordens.length,lido:L.lido}; }
  function usaRobo(){ const t=textoRobo(); if(!t){ P.toast('O robô ainda não leu a lista de ordens abertas.'); return; } const pv=P.importarTexto(t,'Robô do Focco · lido '+hm(O.lista.lido));
    setTimeout(()=>{ const s=document.querySelector('[aria-label="Importar ordens"]'); if(s) s.scrollIntoView({block:'start',behavior:'smooth'}); },60); return pv; }
  P.ordensRobo={texto:textoRobo,diff,usar:usaRobo};
  if(P.envolver){
    /* 30/11 (4): "um diz uma coisa e outro outra" → com a leitura do robô, a faixa da conferência é UMA só, no mesmo layout de antes
       (.divbar), comparando com o Focco de agora; a da "última importação" do arquivo só aparece quando o robô não leu. */
    P.envolver('divPainel',h=>{ liga(); if(!podeImp()) return h; const d=diff(); if(!d) return h;
      const min=(Date.now()-new Date(d.lido).getTime())/60000, velho=min>45, idade=min<1?'agora':min<60?'há '+Math.round(min)+' min':'há '+Math.floor(min/60)+' h';
      const tot=d.novas.length+d.fora.length+d.reab.length, bt=`<button class="lnk" data-act="of-imp-robo">${P.ic('baixar',14,2)} Conferir e trazer</button>`, arq=`<button class="lnk" data-act="o-imp-abrir" title="Importar o arquivo CSV do sistema">Arquivo</button>`;
      const quando=`<span class="divd">(robô, lido ${hm(d.lido)} · ${idade})</span>`;
      if(!tot) return `<div class="divbar ok"><div class="divh"><span class="divic">${P.ic('check',11,3)}</span><span class="num"><span class="divd">Painel igual ao Focco</span> ${quando}${velho?' <span class="divd">· leitura antiga, confira se o robô está ligado</span>':''}</span>${arq}</div></div>`;
      const pt=[d.novas.length?`<b>${d.novas.length}</b> nova${d.novas.length>1?'s':''} no Focco`:'',d.fora.length?`<b>${d.fora.length}</b> aberta${d.fora.length>1?'s':''} aqui e fechada${d.fora.length>1?'s':''} no Focco`:'',d.reab.length?`<b>${d.reab.length}</b> encerrada${d.reab.length>1?'s':''} aqui e aberta${d.reab.length>1?'s':''} no Focco`:''].filter(Boolean).join(' · ');
      const ab=!!O.verDiv, row=(n,a,b,id)=>`<div class="impl num"${id?` data-act="o-div-ir" data-id="${esc(id)}" role="button" tabindex="0" style="cursor:pointer"`:''}><span><b>${esc(n)}</b> · ${esc(a)}</span><span>${b}</span></div>`;
      const lista=ab?`<div class="impgr divlist">
        ${d.novas.length?`<div><b style="color:var(--teal-strong)">${d.novas.length} nova${d.novas.length>1?'s':''} no Focco, ainda não estão no painel</b> <span class="sub" style="font-size:12px">· "Conferir e trazer" coloca em A programar</span>${d.novas.map(x=>row(x.n,x.c+' · '+String(x.d||'').slice(0,40),'pendente '+fN(x.q))).join('')}</div>`:''}
        ${d.fora.length?`<div><b style="color:var(--crit-ink)">${d.fora.length} aberta${d.fora.length>1?'s':''} no painel, fechada${d.fora.length>1?'s':''} no Focco</b> <span class="sub" style="font-size:12px">· clique para abrir e encerrar</span>${d.fora.map(o=>row(o.num,(P.S.ordens&&o.produto?String(o.produto).split(' - ')[0]:'')+' · '+(o.linha||'fila'),'',o._id)).join('')}</div>`:''}
        ${d.reab.length?`<div><b style="color:var(--crit-ink)">${d.reab.length} encerrada${d.reab.length>1?'s':''} no painel, aberta${d.reab.length>1?'s':''} no Focco</b> <span class="sub" style="font-size:12px">· encerre no Focco ou reabra aqui</span>${d.reab.map(o=>row(o.num,String(o.produto||'').split(' - ')[0]+' · '+(o.linha||'fila'),'',o._id)).join('')}</div>`:''}
      </div>`:'';
      return `<div class="divbar ${velho?'velha':''} ${ab?'on':''}"><div class="divh"><span class="divic">!</span><span class="num"><span class="divt">Conferência com o Focco</span> ${quando}: ${pt}${velho?' <span class="divd">· leitura antiga, confira se o robô está ligado</span>':''}</span>${bt}${arq}<button class="lnk" data-act="of-div">${ab?'Fechar':'Ver'}</button></div>${lista}</div>`; });
    P.envolver('impPainel',h=>{ liga(); const L=O.lista; const k='data-act="o-imp-fechar">Fechar</button></div>', i=h.indexOf(k); if(i<0) return h;
      const blo=L&&L.ordens?`<div class="of-impr"><div><b>Sem arquivo: usar a leitura do robô</b><small>Lista de ordens abertas do Focco lida às ${hm(L.lido)} (${L.ordens.length} ordens). Mostra a mesma conferência do CSV; nada é gravado até você tocar em “Importar e conferir”.</small></div><button class="btn" data-act="of-imp-robo">Usar a leitura do robô</button></div>`
        :`<div class="of-impr"><div><b>Robô ainda sem a lista de ordens</b><small>Quando o robô ler a tela "Ordens abertas" (parte "inventario" do config.json), não vai precisar mais do arquivo.</small></div></div>`;
      return h.slice(0,i+k.length)+blo+h.slice(i+k.length); });
  }
  document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act="of-div"]'); if(!b) return; ev.stopPropagation(); O.verDiv=!O.verDiv; P.render(); },true);
  document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act="of-imp-robo"]'); if(!b) return; ev.stopPropagation(); usaRobo(); },true);
  if(P.registrarAviso) P.registrarAviso(()=>{ if(!podeImp()) return []; liga(); const d=diff(); if(!d) return []; const out=[];
    if(d.novas.length) out.push({nivel:'warn',rotulo:'Focco',titulo:d.novas.length+' ordem'+(d.novas.length>1?'s':'')+' nova'+(d.novas.length>1?'s':'')+' no Focco',texto:'Ainda não estão no painel. Na Programação, toque em "Conferir e trazer".',go:'programacao'});
    if(d.fora.length) out.push({nivel:'warn',rotulo:'Focco',titulo:d.fora.length+' ordem'+(d.fora.length>1?'s':'')+' aberta'+(d.fora.length>1?'s':'')+' no painel e fechada'+(d.fora.length>1?'s':'')+' no Focco',texto:'Confira e encerre no painel.',go:'programacao'});
    return out; });

  /* Conferir apontamentos: selo do material ao lado de cada "OP N" */
  function ganchoApconf(){ const S=P.S; if(!S||!S.extViews||!S.extViews.apconf||S.extViews.apconf._of) return; const orig=S.extViews.apconf;
    const nv=function(){ const h=orig.apply(this,arguments); liga(); return String(h).replace(/(<b>OP )(\d+)( · [^<]*<\/b>)/g,(m,a,n)=>{ const r=P.materialOrdem(n); return m+(r?` <button class="of-mini ${r.st}" data-act="of-det" data-v="${n}" title="${esc(frase(r))}">${r.st==='falta'?'✕ Falta material no Focco':r.st==='sobra'?'! Sobra premix':'✓ Material no Focco'}</button>`:''); }); };
    nv._of=true; S.extViews.apconf=nv; }
  setTimeout(ganchoApconf,1500); setTimeout(ganchoApconf,6000);
  document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act="of-ir"]'); if(!b) return; ev.stopPropagation(); O.q=b.dataset.v; O.f='todas'; P.go('ordfocco'); },true);

  const css=document.createElement('style'); css.id='of-css'; css.textContent=`
.of{display:grid;gap:12px}
.of-rb{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13px;color:var(--muted)}.of-dot{display:inline-block;vertical-align:middle;width:9px;height:9px;border-radius:50%;background:var(--ok)}.of-rb.velho{color:var(--pc-warn)}.of-rb.velho .of-dot{background:var(--warn)}
.of-emp{margin-left:auto;display:inline-flex;border:1px solid var(--line,#d9e0e5);border-radius:10px;overflow:hidden}.of-emp button{border:0;background:transparent;padding:6px 12px;font:inherit;cursor:pointer;color:inherit}.of-emp button.on{background:var(--teal-strong);color:#fff}
.of-bus input{width:100%;font-size:18px;padding:14px 16px;border-radius:14px}
.of-chips{display:flex;gap:8px;flex-wrap:wrap}.of-chip{border:1px solid var(--line,#d9e0e5);background:var(--surface);border-radius:999px;padding:8px 14px;font:inherit;font-size:14px;cursor:pointer;color:inherit}.of-chip b{font-size:16px;margin-right:2px}.of-chip.on{border-color:var(--teal-strong);box-shadow:inset 0 0 0 1px var(--teal-strong)}.of-chip.crit b{color:var(--pc-crit)}.of-chip.warn b{color:var(--pc-warn)}.of-chip.ok b{color:var(--pc-ok)}
.of-l{display:grid;gap:8px}
.of-c{background:var(--surface);border-radius:14px;border:1px solid var(--line,#e3e8ec);border-left:6px solid var(--pc-ok);overflow:hidden}.of-c.falta{border-left-color:var(--pc-crit)}.of-c.sobra{border-left-color:var(--warn)}
.of-h{display:grid;grid-template-columns:150px 1fr 120px auto 18px;align-items:center;gap:14px;width:100%;text-align:left;border:0;background:transparent;padding:12px 14px;font:inherit;color:inherit;cursor:pointer}
.of-n b{display:block;font-size:16px}.of-n small,.of-q small,.of-grande small{display:block;color:var(--muted);font-size:12px}.of-it{font-size:14px;line-height:1.3}.of-it code{font-weight:600}.of-pn{display:block;font-size:12px;color:var(--muted);margin-top:2px}
.of-q{text-align:right}.of-q b{font-size:18px}.of-ch{font-size:22px;color:var(--muted);transition:transform .15s}.of-c.ab .of-ch{transform:rotate(90deg)}
.of-st{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:6px 12px;font-size:13px;font-weight:600;white-space:nowrap}.of-st.ok{background:var(--pc-ok-bg);color:var(--pc-ok)}.of-st.crit{background:var(--pc-crit-bg);color:var(--pc-crit)}.of-st.warn{background:var(--pc-warn-bg);color:var(--pc-warn)}.of-st.g{font-size:18px;padding:10px 18px}
.of-det{padding:0 14px 14px}.of-fr{margin:4px 0 10px;padding:10px 12px;border-radius:10px;font-weight:500}.of-fr.ok{background:var(--pc-ok-bg);color:var(--pc-ok)}.of-fr.falta{background:var(--pc-crit-bg);color:var(--pc-crit)}.of-fr.sobra{background:var(--pc-warn-bg);color:var(--pc-warn)}
.of-tb{width:100%;border-collapse:collapse;font-size:14px}.of-tb th{text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted);padding:6px 8px;border-bottom:1px solid var(--line,#e3e8ec)}.of-tb td{padding:8px;border-bottom:1px solid var(--line,#eef1f3);vertical-align:top}.of-tb .n{text-align:right;white-space:nowrap}.of-tb small{color:var(--muted);font-size:11px;display:block}.of-tb tr.crit td{background:var(--pc-crit-bg)}.of-tb tr.warn td{background:var(--pc-warn-bg)}
.of-t.ok{color:var(--pc-ok)}.of-t.crit{color:var(--pc-crit)}.of-t.warn{color:var(--pc-warn)}.of-pm{font-size:11px;border-radius:6px;padding:1px 6px;background:var(--teal-tint,#e3eef2);color:var(--teal-strong)}
.of-grande{background:var(--surface);border-radius:16px;border:2px solid var(--pc-ok);padding:14px}.of-grande.falta{border-color:var(--pc-crit)}.of-grande.sobra{border-color:var(--warn)}.of-gh{display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-bottom:6px;font-size:16px}.of-grande .of-det{padding:0}
.of-leg{font-size:12px;color:var(--muted);margin:4px 2px}
.of-qo{background:var(--surface);border-radius:14px;border:2px solid var(--pc-ok);padding:12px 14px;margin:0 0 12px}.of-qo.falta{border-color:var(--pc-crit)}.of-qo.sobra{border-color:var(--warn)}.of-qo .of-det{padding:0}.obox .of-qo{margin:0 18px 14px}details.of-qo>summary{list-style:none;cursor:pointer}details.of-qo>summary::-webkit-details-marker{display:none}details.of-qo:not([open]) .of-qoh{margin:0}details.of-qo .of-qoh::after{content:'ver material';font-size:12px;color:var(--teal-strong);text-decoration:underline}.of-qoh{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px}.of-qot{font-size:11px;letter-spacing:.06em;color:var(--muted);font-weight:600}.of-qoh small{color:var(--muted);margin-left:auto}
.os .of-rob{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:var(--surface);border:1px solid var(--line,#e3e8ec);border-left:5px solid var(--teal-strong);border-radius:12px;padding:10px 14px;margin:0 0 12px;font-size:14px}.of-rob.ok{border-left-color:var(--pc-ok)}.of-rob .btn{margin-left:auto}.of-dot.w{background:var(--warn)}.of-nv{color:var(--teal-strong)}.of-fr2{color:var(--pc-crit)}.of-okt{color:var(--pc-ok)}
.of-impr{display:flex;gap:14px;align-items:center;flex-wrap:wrap;background:var(--teal-tint,#e3eef2);border-radius:12px;padding:12px 14px;margin:12px 0 4px}.of-impr>div{flex:1 1 300px}.of-impr small{display:block;color:var(--muted);font-size:12px;margin-top:2px}.of-impr .btn{margin-left:auto}
.of-mini{display:block;margin:4px 0 0}
.of-mini{border:0;border-radius:999px;padding:3px 10px;font:inherit;font-size:12px;font-weight:600;cursor:pointer;margin-left:6px}.of-mini.ok{background:var(--pc-ok-bg);color:var(--pc-ok)}.of-mini.falta{background:var(--pc-crit-bg);color:var(--pc-crit)}.of-mini.sobra{background:var(--pc-warn-bg);color:var(--pc-warn)}
@media(max-width:760px){.of-h{grid-template-columns:1fr auto;gap:6px 10px}.of-it{grid-column:1/-1;order:3}.of-q{text-align:left;order:4}.of-st{order:2;justify-self:end}.of-ch{display:none}
 .of-tb thead{display:none}.of-tb tr{display:grid;grid-template-columns:1fr 1fr;gap:2px 10px;border-bottom:1px solid var(--line,#e3e8ec);padding:6px 0}.of-tb td{border:0;padding:2px 4px}.of-tb td:first-child,.of-tb td:last-child{grid-column:1/-1}.of-tb .n{text-align:left}.of-tb td[data-r]:not(:first-child):not(:last-child)::before{content:attr(data-r);display:block;font-size:11px;color:var(--muted)}}`;
  document.head.appendChild(css);

  P.registrarModulo({ id:'ordfocco', nome:'Material das ordens', ic:'check',
    telas:{ ordfocco:{ nome:'Material das ordens', mob:'Material', render:vTela } },
    iniciar:()=>{} });
  window.__ordfocco=O;
})();
