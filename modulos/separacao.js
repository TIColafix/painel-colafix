/* Separação de picados (10/12/2026). Pedidos da Iasmyn: "implementar um tablet para a separação onde o faturamento fature e já peça
   para a separação deixar separada"; "essa pessoa que ficar com o tablet vai separar só os picados sacos soltos e caixas";
   "tem que se conectar com o que o faturamento tem, os dois tem que conversar"; "vamos tentar implementar, não vai mudar nada no faturamento".
   - Nada muda no Diário de bordo: quando o faturamento marca Faturado (como já faz), a carga entra sozinha na fila do tablet.
   - Picados = o que não fecha palete: sacos soltos (resto da divisão pelo palete) e itens sem palete (caixas, fardos). Os paletes
     fechados continuam com a empilhadeira e aparecem só como informação.
   - Tela `bdsep` (módulo `separa`) e cargo pronto "Tablet da separação" (`separacao`), que abre direto nela.
   - Conversa por carga: o tablet fala com o faturamento; no computador de quem grava o diário aparece um aviso no canto da tela
     (qualquer tela) com a mensagem, e o botão abre a janela da carga para responder. Prontos e faltas também viram mensagem.
   - Sai da fila quando o diário marca Carregado ou Finalizado (ou o caminhão desiste).
   - Dados: bordosep/<id do diário> {ent, dia, num, mot, placa, cli, st: pedida|separando|falta|pronta, quem, ok{cod:true},
     msgs[{de:'fat'|'sep', sis, txt, em, por}], lidoFat, lidoSep, iniEm, okEm, parcial}.
   Prefixo `sp`. */
(function(){ const P=window.Painel; if(!P) return;
  const esc=P.esc, S=P.S, hoje=()=>P.hojeStr();
  const SP={D:{},sel:null,draft:'',draftF:'',quem:(()=>{ try{ return localStorage.getItem('spQuem')||''; }catch(e){ return ''; } })(),nomeNovo:'',lido:false,jan:null,janId:null,vistos:null,aviso:{}};
  window.__sep=SP;
  SP.api={};
  const BS=()=>P.bordoSep;
  const n=x=>Number(x||0).toLocaleString('pt-BR',{maximumFractionDigits:2});
  const UN={SC:['saco','sacos','sc'],CX:['caixa','caixas','cx'],FD:['fardo','fardos','fd'],UN:['unidade','unidades','un'],BD:['balde','baldes','bd'],GL:['galão','galões','gl']};
  const unDe=u=>UN[String(u||'').toUpperCase()]||[String(u||'').toLowerCase(),String(u||'').toLowerCase(),String(u||'').toLowerCase()];
  const hm=x=>{ try{ return BS().hm(x); }catch(e){ return ''; } };
  const addD=(d,k)=>{ const t=new Date(d+'T12:00:00'); t.setDate(t.getDate()+k); return P.hojeStr(t); };
  const nomeEu=()=>{ try{ return BS().eu()||''; }catch(e){ return ''; } };

  /* ---------- dados ---------- */
  let ini=false;
  function iniciar(){ const b=BS(); if(!b||!P.db()) return; b.iniciar(); if(ini) return; ini=true; lerCad();
    b.ouvir('sepean',()=>P.db().doc('config/sepEan'),d=>{ SP.ean=(d&&d.exists&&d.data().map)||{}; });
    b.ouvir('sep',()=>P.db().collection('bordosep').where('dia','>=',addD(hoje(),-7)).limit(300),s=>{ const D={}; s.docs.forEach(d=>{ D[d.id]=Object.assign({_id:d.id},d.data()); }); SP.D=D; SP.lido=true; novidades(); P.rerender(); avisoFat(); janAtualiza(); });
    setInterval(()=>{ try{ avisoFat(); }catch(e){} },2500); }
  const etOk=e=>{ const et=e.et||{}; return !!et.fat&&!et.carr&&!et.fim&&!e.des&&!e.removido; };
  /* itens da carga juntos por código: paletes fechados (empilhadeira) e o resto solto (tablet) */
  function picados(e){ let cg=null; try{ cg=BS().cargaDe(e); }catch(er){} if(!cg||typeof cg.it!=='function') return null; let ls=[]; try{ ls=cg.it()||[]; }catch(er){}
    const m={}; ls.forEach(i=>{ const c=String(i.c||i.d||'').toUpperCase(); if(!c||!(+i.q>0)) return; const o=m[c]||(m[c]={c:i.c||i.d,d:i.d||'',un:String(i.un||'').toUpperCase(),q:0,emp:i.emp||''}); o.q+=+i.q; });
    const its=Object.values(m); if(!its.length) return {num:cg.num||'',its:[],pal:0,semPal:0};
    let pal=0; its.forEach(i=>{ i.pp=ppDe(i.c); let z=null; try{ z=i.pp>0?BS().palSc(i.q,i.pp,i.un):null; }catch(er){} i.f=z?z.f:0; i.s=z?z.r:i.q; i.semCad=!z&&i.un==='SC'; pal+=i.f; });
    /* 10/12 ("deixar a ordem de itens assim como está [no Mapa de carga do sistema], os AC um atrás do outro"): por código, família junta (AC, IP, RF…) */
    its.sort((a,b)=>String(a.c).localeCompare(String(b.c),'pt-BR',{numeric:true,sensitivity:'base'}));
    return {num:cg.num||'',its,pal,pic:its.filter(i=>i.s>0)}; }
  /* sacos por palete: o mesmo cadastro dos Agendamentos (config/agendamentos.pp, cadastro de itens, palete do produto ou da linha).
     O tablet não tem a Produção, então lê o cadastro uma vez. */
  function lerCad(){ if(SP.cadLido) return; SP.cadLido=true;
    P.db().doc('config/agendamentos').get().then(g=>{ SP.ppAg=(g.exists&&g.data().pp)||{}; P.rerender(); }).catch(()=>{});
    if(!(S.itens||[]).length) P.db().collection('itens').limit(1000).get().then(q=>{ SP.itens=q.docs.map(d=>Object.assign({_id:d.id},d.data())); P.rerender(); }).catch(()=>{}); }
  function ppDe(cod){ const c=String(cod||'').toUpperCase(); const a=+(SP.ppAg||{})[c]; if(a>0) return a;
    const its=(S.itens||[]).length?S.itens:(SP.itens||[]), it=its.find(i=>String(i.codigo||i._id).toUpperCase()===c); if(it&&+it.palete>0) return +it.palete;
    const cf=S.cfg||{}, pp=cf.paleteProd||{}; if(+pp[c]>0) return +pp[c]; const pl=cf.paletes||{}, l=((it&&it.linhas)||[]).find(x=>+pl[x]>0); return l?+pl[l]:0; }
  const docDe=e=>SP.D[e._id]||null;
  const stDe=e=>{ const d=docDe(e); return d&&d.st||'pedida'; };
  const naoLidas=(d,quem)=>{ if(!d) return 0; const l=quem==='sep'?d.lidoSep:d.lidoFat; return (d.msgs||[]).filter(m=>m.de!==quem&&(!l||String(m.em)>String(l))).length; };
  function lista(){ const b=BS(); if(!b) return {fila:[],prontas:[],sem:[]}; const fila=[], prontas=[], sem=[];
    b.vivos(b.B.ent||[]).filter(etOk).forEach(e=>{ const pk=picados(e); if(!pk||!pk.its.length){ sem.push(e); return; } if(!pk.pic.length) return; const o={e,pk,d:docDe(e),st:stDe(e)}; (o.st==='pronta'?prontas:fila).push(o); });
    const pe={falta:0,separando:1,pedida:2};
    fila.sort((a,b)=>(pe[a.st]-pe[b.st])||((!!b.e.prio)-(!!a.e.prio))||String(a.e.et.fat).localeCompare(String(b.e.et.fat)));
    return {fila,prontas,sem}; }
  const picTxt=its=>{ const t={}; (its||[]).forEach(i=>{ if(i.s>0) t[i.un]=(t[i.un]||0)+i.s; }); const k=Object.keys(t); return k.length?k.map(u=>n(t[u])+' '+unDe(u)[2]).join(' · '):'nenhum'; };
  const numDe=o=>String(o.pk.num||o.e.carga||'').replace(/^0+(?=\d)/,'')||('Nº '+o.e.ord);

  /* grava lendo o que já está na tela (o diário tem um tablet só; a conversa usa o último estado ouvido) */
  async function grava(o,fn){ const e=o.e, base=Object.assign({ent:e._id,dia:hoje(),num:numDe(o),mot:e.mot||'',placa:e.placa||'',cli:e.cli||'',st:'pedida',ok:{},msgs:[]},SP.D[e._id]||{}); delete base._id;
    const up=fn(JSON.parse(JSON.stringify(base)))||base; SP.D[e._id]=Object.assign({_id:e._id},up); P.render(); janAtualiza(); avisoFat();
    try{ await P.db().collection('bordosep').doc(e._id).set(up,{merge:true}); }catch(er){ P.erro(er); } }
  const msg=(de,txt,sis)=>({de,txt:String(txt).slice(0,300),em:new Date().toISOString(),por:nomeEu(),sis:!!sis});
  const achar=id=>{ const L=lista(), o=L.fila.concat(L.prontas).find(o=>o.e._id===id); if(o) return o;
    /* 10/12 ("se já está finalizado por que aparece na fila?"): carregado ou finalizado não está mais na fila */
    /* coluna do diário: caminhão ainda não faturado (ou já carregado) também abre, para conferir o que vai para a separação */
    const b=BS(), e=b&&(b.B.ent||[]).find(x=>x._id===id); if(!e) return null; const pk=picados(e); if(!pk) return null; const et=e.et||{}, d=docDe(e); return {e,pk:Object.assign({pic:[]},pk),d,st:et.carr||et.fim?(d&&d.st==='pronta'?'pronta':'saiu'):et.fat?stDe(e):'antes'}; };

  /* ---------- som no tablet quando chega carga ou mensagem ---------- */
  /* 10/12 ("falta som na hora do novo material para separar, tem que ser alto"): alarme forte (3 toques duplos, onda quadrada com compressor)
     quando entra carga nova; 2 bipes quando o faturamento escreve; repete o alarme a cada 60 s enquanto houver carga nova sem ninguém começar.
     O navegador só libera som depois de um toque na tela: o botão do som mostra quando está bloqueado. */
  let ac=null, cp=null;
  const somOk=()=>{ try{ ac=ac||new (window.AudioContext||window.webkitAudioContext)(); if(ac.state==='suspended') ac.resume(); if(!cp){ cp=ac.createDynamicsCompressor(); cp.threshold.value=-10; cp.ratio.value=4; cp.connect(ac.destination); } return ac.state==='running'; }catch(e){ return false; } };
  const tom=(f,t0,d,vol,tipo)=>{ const o=ac.createOscillator(), g=ac.createGain(); o.type=tipo||'square'; o.frequency.value=f; g.gain.setValueAtTime(0,ac.currentTime+t0); g.gain.linearRampToValueAtTime(vol,ac.currentTime+t0+.01); g.gain.setValueAtTime(vol,ac.currentTime+t0+d-.03); g.gain.linearRampToValueAtTime(0,ac.currentTime+t0+d); o.connect(g); g.connect(cp); o.start(ac.currentTime+t0); o.stop(ac.currentTime+t0+d+.02); };
  const alarme=()=>{ try{ somOk(); if(!ac) return; for(let k=0;k<3;k++){ tom(880,k*.6,.22,1); tom(1320,k*.6+.25,.25,1); } if(navigator.vibrate) navigator.vibrate([300,150,300,150,300]); SP.ultAlarme=Date.now(); }catch(e){} };
  const bipMsg=()=>{ try{ somOk(); if(!ac) return; tom(1046,0,.15,.7,'sine'); tom(1046,.25,.15,.7,'sine'); }catch(e){} };
  ['pointerdown','touchstart','keydown'].forEach(ev=>document.addEventListener(ev,()=>{ if(S.view==='bdsep'){ const ant=ac&&ac.state; somOk(); if(ant!=='running'&&ac&&ac.state==='running'){ const b=document.querySelector('.psep-som'); if(b){ b.classList.remove('off'); b.textContent='🔊 Som ligado'; } } } },{passive:true}));
  function novidades(){ if(S.view!=='bdsep') return; const L=lista(), ids=new Set(L.fila.map(o=>o.e._id)), msgs={}; L.fila.concat(L.prontas).forEach(o=>{ msgs[o.e._id]=((o.d&&o.d.msgs)||[]).filter(m=>m.de==='fat').length; });
    if(SP.vIds){ const nova=[...ids].some(id=>!SP.vIds.has(id)); const msgNova=Object.keys(msgs).some(id=>msgs[id]>(SP.vMsgs[id]||0)); if(nova) alarme(); else if(msgNova) bipMsg(); }
    SP.vIds=ids; SP.vMsgs=msgs;
    const espera=L.fila.some(o=>o.st==='pedida'); if(espera&&Date.now()-(SP.ultAlarme||0)>60000&&SP.vIdsDesde&&Date.now()-SP.vIdsDesde>60000) alarme(); if(!SP.vIdsDesde) SP.vIdsDesde=Date.now(); }
  setInterval(()=>{ try{ novidades(); }catch(e){} },3000);
  /* tempo: espera (faturado → começou) e separação (começou → pronto) */
  const durTxt=ms=>{ if(!(ms>=0)) return ''; const m=Math.floor(ms/60000); return m<60?m+' min':Math.floor(m/60)+'h'+String(m%60).padStart(2,'0'); };
  const relTxt=ms=>{ if(!(ms>=0)) return '0:00'; const sg=Math.floor(ms/1000), h=Math.floor(sg/3600), m=Math.floor(sg%3600/60), x=sg%60; return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0'); };
  const ms=x=>x?new Date(x).getTime():0;
  setInterval(()=>{ document.querySelectorAll('[data-psep-desde]').forEach(e=>{ const t=ms(e.dataset.psepDesde); e.textContent=e.dataset.psepFmt==='min'?durTxt(Date.now()-t):relTxt(Date.now()-t); }); },1000);

  /* ---------- tela do tablet ---------- */
  /* tablet: tela inteira, sem menu lateral, topo e EVA (pedido 10/12: "pode tirar a eva da separação, tem que ficar adequado para um tablet") */
  const solo=()=>{ try{ const A=S.acs||{}; return /[?&]tablet=sep/.test(location.search)||(!A.dono&&(A.doc||{}).perfil==='separacao'); }catch(e){ return false; } };
  const marcaSolo=()=>{ const on=S.view==='bdsep'; document.body.classList.toggle('psep-on',on); document.body.classList.toggle('psep-solo',on&&solo()); };
  setInterval(()=>{ try{ if(S.view!=='bdsep'&&(document.body.classList.contains('psep-on')||document.body.classList.contains('psep-solo'))) marcaSolo(); }catch(e){} },400);
  /* 10/12 ("quando se aperta no item separado volta pra cima e tem que ficar rolando para baixo"): guarda a rolagem das colunas e,
     ao marcar um item, leva para o próximo que falta */
  function guardaRolagem(){ const k={}; ['.psep-fila','.psep-det','#sp-msgs'].forEach(q=>{ const e=document.querySelector(q); if(e) k[q]=e.scrollTop; }); k.sel=SP.sel; k.win=window.scrollY; return k; }
  function voltaRolagem(k){ requestAnimationFrame(()=>{ if(k.sel===SP.sel){ ['.psep-fila','.psep-det'].forEach(q=>{ const e=document.querySelector(q); if(e&&k[q]!=null) e.scrollTop=k[q]; }); if(k.win) window.scrollTo(0,k.win); }
      const m=document.getElementById('sp-msgs'); if(m) m.scrollTop=m.scrollHeight;
      if(SP.proxIt){ SP.proxIt=false; const n=document.querySelector('.psep-it:not(.on)'); if(n&&n.scrollIntoView) n.scrollIntoView({block:'nearest',behavior:'smooth'}); else { const bt=document.querySelector('.psep-acts'); if(bt&&bt.scrollIntoView) bt.scrollIntoView({block:'nearest',behavior:'smooth'}); } } }); }
  function vSep(){ const rol=S.view==='bdsep'?guardaRolagem():null; if(rol) voltaRolagem(rol); return vSep0(); }
  function vSep0(){ iniciar(); try{ marcaSolo(); }catch(e){} const b=BS(); if(!b) return '<section class="card"><div class="empty">O Diário de bordo não carregou.</div></section>';
    const L=lista(), todos=L.fila.concat(L.prontas); let o=SP.sel?todos.find(x=>x.e._id===SP.sel):null; if(SP.sel&&!o) SP.sel=null;
    if(o&&naoLidas(o.d,'sep')) setTimeout(()=>grava(o,x=>Object.assign(x,{lidoSep:new Date().toISOString()})),50);
    const k={fila:L.fila.filter(x=>x.st==='pedida'||x.st==='falta').length,sep:L.fila.filter(x=>x.st==='separando').length,ok:L.prontas.length};
    const durs=Object.values(SP.D).filter(d=>d.dia===hoje()&&d.iniEm&&d.okEm).map(d=>ms(d.okEm)-ms(d.iniEm)).filter(x=>x>0), media=durs.length?durs.reduce((a,b)=>a+b,0)/durs.length:null;
    const card=x=>{ const sep=x.st==='separando', fa=x.st==='falta', pr=x.st==='pronta', ok=x.pk.pic.filter(i=>(x.d&&x.d.ok||{})[String(i.c).toUpperCase()]).length, nl=naoLidas(x.d,'sep');
      const tag=pr?['PRONTO','ok']:fa?['FALTA ITEM','fa']:sep?['SEPARANDO','se']:x.e.prio?['URGENTE','ur']:['NOVA','no'];
      return `<button type="button" class="psep-q${SP.sel===x.e._id?' on':''}${x.e.prio&&!sep&&!pr?' urg':''}" data-act="sp-sel" data-v="${esc(x.e._id)}">
        <span class="psep-q1"><b>${esc(numDe(x))}</b><i class="psep-tag ${tag[1]}">${tag[0]}</i></span>
        <span class="psep-q2">${esc(x.e.mot||'')} · ${esc(x.e.cli||'')}</span>
        <b class="psep-q3">${esc(picTxt(x.pk.pic))}</b>
        <span class="psep-bar"><i style="width:${x.pk.pic.length?Math.round(ok/x.pk.pic.length*100):0}%"></i></span>
        <span class="psep-q4">${pr?'pronto'+(x.d&&x.d.okEm?' às '+hm(x.d.okEm):'')+(x.d&&x.d.iniEm&&x.d.okEm?' · separou em '+durTxt(ms(x.d.okEm)-ms(x.d.iniEm)):''):sep||fa?esc((x.d&&x.d.quem)||'')+' · '+ok+' de '+x.pk.pic.length+` · há <b data-psep-desde="${esc((x.d&&x.d.iniEm)||'')}" data-psep-fmt="min">${durTxt(Date.now()-ms(x.d&&x.d.iniEm))}</b>`:`esperando há <b data-psep-desde="${esc(x.e.et.fat)}" data-psep-fmt="min">${durTxt(Date.now()-ms(x.e.et.fat))}</b>`}</span>
        ${nl?`<em class="psep-nl">${nl}</em>`:''}</button>`; };
    const fila=`<div class="psep-fila"><h3>Fila · urgentes primeiro</h3>${L.fila.length?L.fila.map(card).join(''):'<div class="psep-vz">Nada para separar agora. Quando o faturamento marcar <b>Faturado</b> no diário, a carga aparece aqui.</div>'}
      ${L.prontas.length?`<h3>Prontos · esperando carregar</h3>${L.prontas.map(card).join('')}`:''}
      ${L.sem.length?`<p class="psep-sem">${L.sem.length} carga${L.sem.length>1?'s':''} faturada${L.sem.length>1?'s':''} ainda sem itens no painel: ${L.sem.map(e=>esc(e.mot||'Nº '+e.ord)).join(', ')}.</p>`:''}</div>`;
    return `<div class="psep-wrap">
      <div class="psep-top"><img class="psep-logo" src="icons/logo-colafix-escuro.png" alt="Colafix"><div class="psep-tt"><b>Separação de picados</b><span>sacos soltos, caixas e fardos · as cargas chegam quando o faturamento marca Faturado</span></div>
        <div class="psep-ks"><div><span>Na fila</span><b>${k.fila}</b></div><div><span>Separando</span><b>${k.sep}</b></div><div><span>Prontos</span><b class="v">${k.ok}</b></div><div><span>Tempo médio</span><b>${media!=null?durTxt(media):'—'}</b></div></div>
        ${window.__spCont?`<button type="button" class="psep-cnt-b${window.__spCont.pendente()||window.__spCont.sel.length?' pend':''}" data-act="cnt-abrir">${esc(window.__spCont.rotulo())}</button>`:''}
        <button type="button" class="psep-som${ac&&ac.state==='running'?'':' off'}" data-act="sp-som">${ac&&ac.state==='running'?'🔊 Som ligado':'🔇 Toque para ligar o som'}</button>
        ${solo()?`<b class="psep-hr" id="psep-hr">${esc(hm(new Date().toISOString()))}</b><button type="button" class="psep-cheia" data-act="sp-cheia" aria-label="Tela cheia" title="Tela cheia"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>${SP.sairArm?`<button type="button" class="psep-sair on" data-act="sair-conta">Toque de novo para sair</button>`:`<button type="button" class="psep-sair" data-act="sp-sair" aria-label="Sair" title="Sair"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10"/></svg>Sair</button>`}`:''}</div>
      ${SP.tela==='cont'&&window.__spCont?window.__spCont.view():`<div class="psep-cols">${fila}<div class="psep-det">${o?detalhe(o):`<div class="psep-vz2"><b>Toque numa carga da fila</b><span>para ver os picados que precisam ser separados.</span></div>`}</div>
      <aside class="psep-conv"><div class="psep-ch"><b>Conversa com o faturamento</b><span>${o?'Carga '+esc(numDe(o))+' · '+esc(o.e.mot||''):'escolha uma carga'}</span></div>
        <div class="psep-msgs" id="sp-msgs">${o?msgsH(o,'sep'):'<span class="psep-cvz">Escolha uma carga para ver a conversa dela.</span>'}</div>
        ${o?`<div class="psep-cf"><div class="psep-rap">${rapSep(o).map(t=>`<button type="button" data-act="sp-rap" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>
          <div class="psep-in"><input id="sp-txt" type="text" placeholder="Escrever para o faturamento…" aria-label="Mensagem para o faturamento" value="${esc(SP.draft)}"><button type="button" class="psep-env" data-act="sp-env">Enviar</button></div></div>`:''}</aside></div>`}</div>`; }
  function detalhe(o){ const d=o.d||{}, ok=d.ok||{}, st=o.st, sep=st==='separando', its=o.pk.pic, feitos=its.filter(i=>ok[String(i.c).toUpperCase()]).length, todos=feitos===its.length;
    const nomes=(()=>{ let a=[]; try{ a=JSON.parse(localStorage.getItem('spNomes')||'[]'); }catch(e){} const c=(BS().B.cfg||{}).sepNomes; if(Array.isArray(c)) a=c.concat(a); return [...new Set(a.filter(Boolean))].slice(0,8); })();
    const quem=d.quem||SP.quem;
    const tag=st==='pronta'?['Pronto · esperando carregar','#1f6b4b']:st==='falta'?['Falta item · esperando o faturamento','#8e332c']:sep?['Separando · '+(d.quem||''),'#1f5f99']:o.e.prio?['Urgente','#a8483f']:['Nova','#7a4b00'];
    const linha=i=>{ const C=String(i.c).toUpperCase(), on=!!ok[C], u=unDe(i.un);
      return `<button type="button" class="psep-it${on?' on':''}" data-act="sp-ok" data-v="${esc(C)}" aria-pressed="${on}"${sep?'':' disabled'}>
        <span class="psep-ck">${on?'✓':''}</span>
        <span class="psep-id"><b>${esc(i.c)} <small>${esc(i.d)}</small></b><span>${i.pp>0?'na carga: '+n(i.q)+' '+u[2]+(i.f?' · '+i.f+' palete'+(i.f>1?'s':'')+' fechado'+(i.f>1?'s':'')+(i.f>1?' vão':' vai')+' pela empilhadeira':''):i.semCad?'sem palete cadastrado: confira a quantidade':'item sem palete: separar tudo'}</span></span>
        <span class="psep-qt">${modo()==='contar'&&sep?`<small class="psep-cnt">${n(Math.min((d.cont||{})[C]||0,i.s))} de</small>`:''}<b>${n(i.s)}</b><span>${i.s===1?u[0]:u[1]}</span></span></button>`; };
    const fech=o.pk.its.filter(i=>i.f>0);
    return `<div class="psep-dh"><div><span class="psep-dt" style="color:${tag[1]}">${esc(tag[0])}</span><h2>Carga ${esc(numDe(o))}</h2><p>${esc(o.e.cli||'')} · ${esc(o.e.mot||'')} (${esc(o.e.placa||'')}) · faturada às ${esc(hm(o.e.et.fat))}</p>${(()=>{ const sa=P.sepAntes?P.sepAntes(numDe(o)):null; return sa?`<p class="psep-ant">✓ Esta carga já foi separada antes (${esc(String(sa.em).slice(8,10)+'/'+String(sa.em).slice(5,7))} ${esc(hm(sa.em))}${sa.por?' · '+esc(sa.por):''}). Confira e leve para o caminhão.</p>`:''; })()}</div>
        <div class="psep-dk"><div class="psep-sep"><span>Separar</span><b>${esc(picTxt(its))}</b></div>
        <div class="psep-tm${sep?' on':''}"><span>${sep?'Separando há':st==='pronta'?'Separou em':st==='falta'?'Separando há':'Esperando há'}</span><b ${st==='pronta'?'':`data-psep-desde="${esc(sep||st==='falta'?d.iniEm||'':o.e.et.fat)}"`}>${st==='pronta'?durTxt(ms(d.okEm)-ms(d.iniEm)):relTxt(Date.now()-ms(sep||st==='falta'?d.iniEm:o.e.et.fat))}</b></div></div></div>
      ${st==='pedida'?`<div class="psep-quem"><span>Quem separa</span>${nomes.map(x=>`<button type="button" class="${quem===x?'on':''}" data-act="sp-quem" data-v="${esc(x)}" aria-pressed="${quem===x}">${esc(x)}</button>`).join('')}<input id="sp-nome" type="text" placeholder="Outro nome" aria-label="Outro nome" value="${esc(SP.nomeNovo)}"></div>`:''}
      <div class="psep-pr"><div><b>${sep||st==='falta'||st==='pronta'?feitos+' de '+its.length+' itens separados':its.length+' ite'+(its.length>1?'ns':'m')+' para separar'}</b><span>${sep?'toque no item quando ele estiver separado':''}</span></div><i><i style="width:${its.length?Math.round(feitos/its.length*100):0}%"></i></i></div>
      ${sep?barraBipe(o):''}
      <div class="psep-its">${its.map(linha).join('')}</div>
      ${fech.length?`<p class="psep-fech">Só paletes fechados (empilhadeira): ${fech.map(i=>esc(i.c)+' '+i.f+' pal.').join(' · ')}</p>`:''}
      <div class="psep-acts">${st==='pedida'?`<button type="button" class="psep-b1${quem?'':' off'}" data-act="sp-comecar">${quem?'Começar a separar':'Escolha quem separa'}</button>`
        :sep?`<button type="button" class="psep-b2" data-act="sp-falta">Falta item</button><button type="button" class="psep-b1 ok${todos?'':' off'}" data-act="sp-pronto">${todos?'Picados prontos · avisar o faturamento':'Marque todos os itens ('+feitos+' de '+its.length+')'}</button>`
        :st==='falta'?`<div class="psep-av">Avisado. Espere a resposta do faturamento na conversa ao lado.</div><button type="button" class="psep-b1" data-act="sp-voltar">Voltar a separar</button>`
        :`<div class="psep-av ok">Pronto${d.parcial?' sem '+esc(d.parcial):''}. Sai da lista quando o diário marcar Carregado.</div>`}</div>`; }
  const rapSep=o=>{ const st=o.st; if(st==='separando'){ const ok=(o.d&&o.d.ok)||{}, f=o.pk.pic.filter(i=>!ok[String(i.c).toUpperCase()]).length; return [f?(f>1?'Faltam '+f+' itens':'Falta 1 item')+', já termino':'Já termino','Falta etiqueta','Preciso de ajuda aqui']; } if(st==='pedida') return ['Vi, já vou separar']; return ['Ok']; };
  const rapFat=o=>{ const st=o.st; if(st==='falta') return ['Pode carregar sem','Vou ver com a produção','Aguarde, vou trocar o item']; if(st==='pedida'||st==='separando') return ['Caminhão esperando, pode adiantar?','Previsão?']; return ['Obrigada!']; };
  function msgsH(o,lado){ const ms=(o.d&&o.d.msgs)||[]; if(!ms.length) return `<span class="psep-cvz">Sem mensagens ainda.</span>`;
    return ms.map(m=>{ const cls=m.sis?'sis':m.de===lado?'eu':'ele', quem=m.sis?'Painel':m.de==='fat'?'Faturamento'+(m.por?' · '+m.por:''):'Separação'+(m.por?' · '+m.por:'');
      return `<div class="psep-m ${cls}"><span>${esc(quem)} · ${esc(hm(m.em))}</span>${esc(m.txt)}</div>`; }).join(''); }

  /* ---------- faturamento: aviso no canto e janela da carga (o diário não muda) ---------- */
  const ehFat=()=>{ try{ return P.viewOk('bordo')&&BS().pode()&&(!P.ehFatCargo||P.ehFatCargo()); }catch(e){ return false; } }; /* 11/12: só o cargo Faturamento (e a administradora) */
  function avisoFat(){ let el=document.getElementById('sp-aviso'); if(!ehFat()||S.view==='bdsep'){ if(el) el.remove(); return; }
    const L=lista(), xs=L.fila.concat(L.prontas).filter(o=>naoLidas(o.d,'fat')).slice(0,4);
    if(!xs.length){ if(el) el.remove(); return; }
    if(!el){ el=document.createElement('div'); el.id='sp-aviso'; el.setAttribute('role','status'); document.body.appendChild(el); }
    const h=`<b class="psep-avt">Separação de picados</b>${xs.map(o=>{ const ms=o.d.msgs||[], m=ms[ms.length-1]||{}; return `<button type="button" data-act="sp-fabre" data-v="${esc(o.e._id)}" class="psep-avi ${o.st}"><span><b>Carga ${esc(numDe(o))}</b> · ${esc(o.e.mot||'')}<em>${naoLidas(o.d,'fat')}</em></span><span class="t">${esc(m.txt||'')}</span></button>`; }).join('')}`; if(el._h!==h){ el._h=h; el.innerHTML=h; } }
  function janCorpo(o){ const d=o.d||{}, ok=d.ok||{}, st=o.st, its=o.pk.pic, feitos=its.filter(i=>ok[String(i.c).toUpperCase()]).length;
    const T={saiu:[(o.e.et||{}).fim?'Finalizado · já saiu':'Carregado · saiu da fila da separação','an'],antes:['Ainda não faturado · vai para o tablet quando marcar Faturado','an'],pedida:['Na fila do tablet','pe'],separando:['Separando · '+(d.quem||''),'se'],falta:['Falta item','fa'],pronta:['Picados prontos'+(d.parcial?' (sem '+d.parcial+')':''),'ok']}[st];
    const fat=st!=='antes'&&st!=='saiu', tot=o.pk.its||[];
    return `<div class="psep-jr"><span class="psep-js ${T[1]}">${esc(T[0])}</span><span class="psep-jk"><span>Empilhadeira</span><b>${o.pk.pal?o.pk.pal+' pal. fechado'+(o.pk.pal>1?'s':''):'nenhum'}</b></span><span class="psep-jk p"><span>Picados</span><b>${esc(picTxt(its))}</b></span></div>
      <table class="psep-jt"><thead><tr><th class="l">Item</th><th>Na carga</th><th>Paletes fechados<small>empilhadeira</small></th><th class="p">Separação<small>picados</small></th></tr></thead><tbody>
      ${tot.map(i=>{ const C=String(i.c).toUpperCase(), u=unDe(i.un)[2], on=ok[C]&&i.s>0; return `<tr class="${on?'on':''}${i.s>0?'':' so'}"><td class="l"><b>${esc(i.c)}</b> ${esc(i.d)}${i.semCad?'<em>sem palete cadastrado</em>':''}</td><td>${n(i.q)} ${esc(u)}</td><td>${i.f?i.f:'—'}</td><td class="p">${i.s>0?n(i.s)+' '+esc(u)+(on?' ✓':''):'—'}</td></tr>`; }).join('')}</tbody></table>
      ${its.length?(fat?`<p class="psep-jp">${feitos} de ${its.length} itens separados${d.iniEm?' · esperou '+durTxt(ms(d.iniEm)-ms((o.e.et||{}).fat))+(d.okEm?' · separou em '+durTxt(ms(d.okEm)-ms(d.iniEm)):' · separando há '+durTxt(Date.now()-ms(d.iniEm))):(o.e.et||{}).fat?' · esperando há '+durTxt(Date.now()-ms(o.e.et.fat)):''}</p>`:''):'<p class="psep-jp">Só paletes fechados: nada vai para a separação.</p>'}
      ${fat&&its.length?`<div class="psep-msgs j" id="sp-jmsgs">${msgsH(o,'fat')}</div>
      <div class="psep-rap">${rapFat(o).map(t=>`<button type="button" data-act="sp-frap" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>
      <div class="psep-in"><input id="sp-ftxt" type="text" placeholder="Escrever para a separação…" aria-label="Mensagem para a separação" value="${esc(SP.draftF)}"><button type="button" class="psep-env" data-act="sp-fenv">Enviar</button></div>`:st==='saiu'?((o.d&&(o.d.msgs||[]).length)?`<div class="psep-msgs j" id="sp-jmsgs">${msgsH(o,'fat')}</div>`:''):its.length?'<p class="psep-jp mut">A conversa com a separação abre quando o caminhão for faturado.</p>':''}`; }
  function janAbre(id){ const o=achar(id); if(!o||!P.ui) return; if(SP.jan) try{ SP.jan.fechar(); }catch(e){}
    SP.janId=id; SP.jan=P.ui.janela({id:'sp-jan',tit:'Separação · carga '+numDe(o)+' · '+(o.e.mot||''),sub:(o.e.cli||'')+((o.e.et||{}).fat?' · faturada às '+hm(o.e.et.fat):' · ainda não faturado'),larga:true,corpo:janCorpo(o),foco:false,aoFechar:()=>{ SP.jan=null; SP.janId=null; }});
    if(o.st!=='antes'&&o.st!=='saiu'&&naoLidas(o.d,'fat')) grava(o,x=>Object.assign(x,{lidoFat:new Date().toISOString()})); rolar(); }
  function janAtualiza(){ if(!SP.jan||!SP.janId) return; const o=achar(SP.janId), b=SP.jan.el&&SP.jan.el.querySelector('.pc-jb'); if(!o||!b) return;
    const foco=document.activeElement&&document.activeElement.id==='sp-ftxt'; b.innerHTML=janCorpo(o); if(foco){ const i=document.getElementById('sp-ftxt'); if(i){ i.focus(); i.setSelectionRange(i.value.length,i.value.length); } }
    if(o.st!=='antes'&&o.st!=='saiu'&&naoLidas(o.d,'fat')&&document.visibilityState!=='hidden') grava(o,x=>Object.assign(x,{lidoFat:new Date().toISOString()})); rolar(); }
  const rolar=()=>setTimeout(()=>{ ['sp-msgs','sp-jmsgs'].forEach(id=>{ const m=document.getElementById(id); if(m) m.scrollTop=m.scrollHeight; }); },20);

  /* ---------- ações ---------- */
  const fala=(o,de,txt,ext)=>grava(o,x=>{ x.msgs=(x.msgs||[]).concat([msg(de,txt,false)]); if(de==='sep') x.lidoSep=new Date().toISOString(); else x.lidoFat=new Date().toISOString(); return ext?ext(x)||x:x; });
  const sis=(o,de,txt,ext)=>grava(o,x=>{ x.msgs=(x.msgs||[]).concat([msg(de,txt,true)]); return ext(x)||x; });
  document.addEventListener('input',ev=>{ const t=ev.target; if(!t||!t.id) return; if(t.id==='sp-txt') SP.draft=t.value; if(t.id==='sp-ftxt') SP.draftF=t.value; if(t.id==='sp-nome'){ SP.nomeNovo=t.value; SP.quem=t.value.trim(); document.querySelectorAll('.psep-quem button').forEach(b=>b.classList.remove('on')); const c=document.querySelector('[data-act="sp-comecar"]'); if(c){ c.classList.toggle('off',!SP.quem); c.textContent=SP.quem?'Começar a separar':'Escolha quem separa'; } } });
  document.addEventListener('keydown',ev=>{ if(ev.key!=='Enter') return; const t=ev.target; if(t&&t.id==='sp-txt'){ ev.preventDefault(); acao('sp-env'); } if(t&&t.id==='sp-ftxt'){ ev.preventDefault(); acao('sp-fenv'); } });
  document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act^="sp-"]'); if(!b) return; ev.preventDefault(); acao(b.dataset.act,b.dataset.v); });
  function acao(a,v){ const o=SP.sel?achar(SP.sel):null, of=SP.janId?achar(SP.janId):null;
    if(a==='sp-sair'){ SP.sairArm=true; P.render(); clearTimeout(SP._sairT); SP._sairT=setTimeout(()=>{ SP.sairArm=false; P.render(); },4000); return; }
    if(a==='sp-modo'){ try{ localStorage.setItem('spModo',v); }catch(e){} P.render(); return; }
    if(a==='sp-apr'){ aprende(v); return; }
    if(a==='sp-cam'){ camera(); return; }
    if(a==='sp-som'){ somOk(); alarme(); setTimeout(()=>P.render(),300); return; }
    if(a==='sp-cheia'){ try{ const d=document; if(d.fullscreenElement) d.exitFullscreen(); else d.documentElement.requestFullscreen(); }catch(e){} return; }
    if(a==='sp-sel'){ SP.sel=SP.sel===v?null:v; SP.draft=''; P.render(); rolar(); return; }
    if(a==='sp-fabre'){ SP.draftF=''; janAbre(v); return; }
    if(a==='sp-quem'){ SP.quem=v; SP.nomeNovo=''; try{ localStorage.setItem('spQuem',v); }catch(e){} P.render(); return; }
    if(a==='sp-comecar'&&o){ const q=(SP.quem||'').trim(); if(!q){ P.toast('Escolha quem vai separar.'); return; }
      try{ localStorage.setItem('spQuem',q); const l=JSON.parse(localStorage.getItem('spNomes')||'[]').filter(x=>x!==q); l.unshift(q); localStorage.setItem('spNomes',JSON.stringify(l.slice(0,8))); }catch(e){}
      SP.nomeNovo=''; sis(o,'sep',q+' começou a separar',x=>Object.assign(x,{st:'separando',quem:q,iniEm:new Date().toISOString()})); return; }
    if(a==='sp-ok'&&o&&o.st==='separando'){ SP.proxIt=!(((o.d&&o.d.ok)||{})[v]); grava(o,x=>{ x.ok=x.ok||{}; if(x.ok[v]) delete x.ok[v]; else x.ok[v]=true; return x; }); return; }
    if(a==='sp-pronto'&&o){ const ok=(o.d&&o.d.ok)||{}; if(!o.pk.pic.every(i=>ok[String(i.c).toUpperCase()])){ P.toast('Marque todos os itens antes.'); return; }
      const agora=new Date().toISOString(), dur=x0=>durTxt(ms(agora)-ms(x0)); sis(o,'sep','Picados prontos: pode carregar'+(o.d&&o.d.iniEm?' (separou em '+dur(o.d.iniEm)+')':''),x=>Object.assign(x,{st:'pronta',okEm:agora,parcial:'',sepMin:x.iniEm?Math.round((ms(agora)-ms(x.iniEm))/60000):null,esperaMin:x.iniEm?Math.round((ms(x.iniEm)-ms(o.e.et.fat))/60000):null})); SP.sel=null; return; }
    if(a==='sp-falta'&&o){ const ok=(o.d&&o.d.ok)||{}, f=o.pk.pic.filter(i=>!ok[String(i.c).toUpperCase()]).map(i=>i.c+' ('+n(i.s)+' '+unDe(i.un)[2]+')');
      sis(o,'sep','Falta: '+(f.join(', ')||'item')+'. Como faço?',x=>Object.assign(x,{st:'falta'})); return; }
    if(a==='sp-voltar'&&o){ sis(o,'sep',((o.d&&o.d.quem)||'Separação')+' voltou a separar',x=>Object.assign(x,{st:'separando'})); return; }
    if(a==='sp-rap'&&o){ fala(o,'sep',v); return; }
    if(a==='sp-env'&&o){ const t=SP.draft.trim(); if(!t) return; SP.draft=''; fala(o,'sep',t); return; }
    if(a==='sp-frap'&&of){ if(v==='Pode carregar sem'){ const ok=(of.d&&of.d.ok)||{}, f=of.pk.pic.filter(i=>!ok[String(i.c).toUpperCase()]).map(i=>i.c).join(', ');
        const ag=new Date().toISOString(); fala(of,'fat','Pode carregar sem o que falta.',x=>Object.assign(x,{st:'pronta',parcial:f,okEm:ag,sepMin:x.iniEm?Math.round((ms(ag)-ms(x.iniEm))/60000):null})); return; }
      fala(of,'fat',v); return; }
    if(a==='sp-fenv'&&of){ const t=SP.draftF.trim(); if(!t) return; SP.draftF=''; fala(of,'fat',t); return; } }
  window.__spAcao=acao;

  /* ---------- leitor de código de barras (11/12/2026: "podemos implementar para os sacos soltos? daí marca sozinho?") ----------
     O coletor funciona como teclado (pareado por Bluetooth ou receptor USB): digita o código rápido e dá Enter. A câmera do tablet é a reserva.
     O código do saco é o EAN (igual para o produto todo). O painel aprende: código desconhecido → "este código é de qual item?" → guarda em config/sepEan.
     Modo confirmar: 1 bipe marca o item. Modo contar: cada bipe conta 1 saco e marca ao chegar no total. Produto fora da carga: apita e avisa. */
  const modo=()=>{ try{ return localStorage.getItem('spModo')||'confirmar'; }catch(e){ return 'confirmar'; } };
  const bipOk=()=>{ try{ somOk(); if(ac) tom(1568,0,.09,.8,'sine'); }catch(e){} };
  const bipErro=()=>{ try{ somOk(); if(ac){ tom(220,0,.35,1,'square'); tom(180,.4,.35,1,'square'); } if(navigator.vibrate) navigator.vibrate([200,100,200]); }catch(e){} };
  function barraBipe(o){ const m=modo(), ap=SP.aprender&&SP.aprender.id===o.e._id?SP.aprender:null, msg=SP.bipMsg&&SP.bipMsg.id===o.e._id&&Date.now()-SP.bipMsg.t<8000?SP.bipMsg:null;
    if(ap){ const d=o.d||{}, ok=d.ok||{}; const ab=o.pk.pic.filter(i=>!ok[String(i.c).toUpperCase()]);
      return `<div class="psep-bb ap"><b>Código novo: ${esc(ap.ean)}</b><span>De qual item é este saco? Toque no item certo (o painel guarda e da próxima vez já reconhece).</span>
        <div class="psep-apl">${ab.map(i=>`<button type="button" data-act="sp-apr" data-v="${esc(String(i.c).toUpperCase())}"><b>${esc(i.c)}</b> ${esc(i.d)}</button>`).join('')}<button type="button" class="nao" data-act="sp-apr" data-v="">Não é desta carga</button></div></div>`; }
    return `<div class="psep-bb${msg?' '+msg.tipo:''}"><span class="psep-bi" aria-hidden="true">▮▯▮▮▯▮</span><div class="psep-bt"><b>${msg?esc(msg.txt):'Pode bipar o saco'}</b><span>${m==='contar'?'Cada bipe conta 1 saco':'1 bipe confirma o item'} · coletor ou câmera</span></div>
      <div class="psep-bm" role="group" aria-label="Modo do bipe"><button type="button" data-act="sp-modo" data-v="confirmar" aria-pressed="${m==='confirmar'}">Confirmar</button><button type="button" data-act="sp-modo" data-v="contar" aria-pressed="${m==='contar'}">Contar</button></div>
      <button type="button" class="psep-cam" data-act="sp-cam" aria-label="Ler com a câmera">📷</button></div>`; }
  function avisoBip(o,tipo,txt){ SP.bipMsg={id:o.e._id,tipo,txt,t:Date.now()}; }
  function codDe(code){ const c=String(code||'').trim().toUpperCase(); if(!c) return null; const m=SP.ean||{}; if(m[c]) return m[c]; return /^[A-Z]{1,3}\d{3,}$/.test(c)?c:null; }
  function bipou(code){ code=String(code||'').trim(); if(!code||S.view!=='bdsep') return; if(SP.tela==='cont'){ const K=window.__spCont; if(K&&K.bip) K.bip(code); else bipErro(); return; } const o=SP.sel?achar(SP.sel):null;
    if(!o||o.st!=='separando'){ bipErro(); P.toast(o?'Toque em "Começar a separar" antes de bipar.':'Abra uma carga da fila antes de bipar.'); return; }
    const C=codDe(code), it=C&&o.pk.pic.find(i=>String(i.c).toUpperCase()===C);
    if(!C){ SP.aprender={id:o.e._id,ean:code}; bipErro(); P.render(); return; }
    if(!it){ const fora=o.pk.its.find(i=>String(i.c).toUpperCase()===C); bipErro(); avisoBip(o,'erro',fora?C+' vai em palete fechado, não nos picados':'Este saco é '+C+': não é desta carga'); P.render(); return; }
    const okJa=((o.d&&o.d.ok)||{})[C];
    if(modo()==='contar'){ grava(o,x=>{ x.cont=x.cont||{}; x.cont[C]=(x.cont[C]||0)+1; x.ok=x.ok||{}; if(x.cont[C]>=it.s) x.ok[C]=true; return x; });
      const k=(((o.d&&o.d.cont)||{})[C]||0)+1; if(k>it.s){ bipErro(); avisoBip(o,'erro',C+': já passou de '+n(it.s)+' ('+n(k)+' bipes)'); } else { bipOk(); avisoBip(o,'ok',C+': '+n(k)+' de '+n(it.s)+(k===it.s?' ✓ completo':'')); } SP.proxIt=k>=it.s; P.render(); return; }
    if(okJa){ bipOk(); avisoBip(o,'ok',C+' já estava marcado'); P.render(); return; }
    bipOk(); avisoBip(o,'ok',C+' ✓ '+n(it.s)+' '+unDe(it.un)[2]); SP.proxIt=true; grava(o,x=>{ x.ok=x.ok||{}; x.ok[C]=true; return x; }); }
  window.__spBip=bipou;
  async function aprende(cod){ const ap=SP.aprender; SP.aprender=null; if(!ap) return; if(!cod){ bipErro(); const o=achar(ap.id); if(o) avisoBip(o,'erro','Saco de fora desta carga: separe só os itens da lista'); P.render(); return; }
    SP.ean=Object.assign({},SP.ean||{},{[ap.ean]:cod}); try{ await P.db().doc('config/sepEan').set({map:{[ap.ean]:cod},em:new Date().toISOString()},{merge:true}); }catch(e){ P.erro(e); } bipou(ap.ean); }
  /* coletor = teclado rápido + Enter; não deixa o código cair dentro do campo da conversa */
  let kb='', kt=0, kc=0;
  /* na janela (window), antes do leitor geral do painel (07-manutencao-coletor), que corta a rajada do coletor */
  window.addEventListener('keydown',ev=>{ if(S.view!=='bdsep') return; const agora=performance.now();
    if(ev.key==='Enter'){ const rapido=kb.length>=6&&kc>0&&(agora-kt)<120&&kb.length>=4; if(rapido){ ev.preventDefault(); ev.stopPropagation(); const t=ev.target; if(t&&t.tagName==='INPUT'&&t.value.endsWith(kb)){ t.value=t.value.slice(0,-kb.length); t.dispatchEvent(new Event('input',{bubbles:true})); } const c=kb; kb=''; ev.stopImmediatePropagation(); bipou(c); return; } kb=''; return; }
    if(ev.key&&ev.key.length===1){ if(agora-kt>80) { kb=''; kc=0; } kb+=ev.key; kc++; kt=agora; const t=ev.target; if(!(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'))&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey) ev.stopImmediatePropagation(); /* no tablet não há atalhos de teclado: a 1ª letra do código (ex.: A de AC0003) não pode trocar de tela */ } },true);
  /* câmera do tablet (BarcodeDetector do Chrome/Android) */
  async function camera(){ if(!('BarcodeDetector' in window)){ P.toast('Este navegador não lê código pela câmera. Use o coletor.'); return; }
    let st=null; try{ st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}}); }catch(e){ P.toast('Sem acesso à câmera.'); return; }
    const det=new BarcodeDetector({formats:['ean_13','ean_8','code_128','code_39','upc_a','qr_code']});
    const j=P.ui.janela({id:'psep-camj',tit:'Ler código pela câmera',sub:'Aponte para o código de barras do saco',corpo:'<video id="psep-vid" playsinline muted style="width:100%;border-radius:12px;background:#000"></video>',aoFechar:()=>{ st.getTracks().forEach(t=>t.stop()); }});
    const v=document.getElementById('psep-vid'); v.srcObject=st; await v.play().catch(()=>{}); let ult='', ultT=0;
    const loop=async()=>{ if(!v.isConnected) return; try{ const r=await det.detect(v); if(r&&r[0]){ const c=r[0].rawValue; if(c!==ult||Date.now()-ultT>1500){ ult=c; ultT=Date.now(); bipou(c); if(modo()!=='contar'||SP.aprender){ try{ j.fechar(); }catch(e){} return; } } } }catch(e){} setTimeout(loop,250); }; loop(); }
  /* 10/12 ("uma coluna extra do lado da carga onde ele possa apertar e ver quanto de material vai para a separação ... e também abrir a caixa de chat"):
     só no diário do faturamento (bordo.js chama; a TV do pátio não mostra) */
  P.sepCelula=e=>{ try{ iniciar(); if(e.des||e.fora) return '<td class="psep-cc"></td>'; const pk=picados(e); if(!pk||!pk.its.length) return '<td class="psep-cc"><span class="psep-cz">—</span></td>';
    if(!pk.pic.length) return `<td class="psep-cc"><button type="button" class="psep-cb so" data-act="sp-fabre" data-v="${esc(e._id)}" title="Só paletes fechados: nada vai para a separação">só palete</button></td>`;
    const et=e.et||{}, fat=!!et.fat, d=docDe(e), saiu=!!(et.carr||et.fim), st=saiu?(d&&d.st==='pronta'?'pronta':'saiu'):fat?stDe(e):'antes', nl=fat?naoLidas(d,'fat'):0, ok=(d&&d.ok)||{}, feitos=pk.pic.filter(i=>ok[String(i.c).toUpperCase()]).length;
    const L={saiu:et.fim?'finalizado':'carregado',antes:'faturar',pedida:'na fila',separando:feitos+'/'+pk.pic.length,falta:'falta',pronta:d&&d.parcial?'parcial':'pronto'}[st];
    /* 15/12: carga separada antecipadamente (botão "Separar antes" nos Agendamentos) */
    const sa=P.sepAntes?P.sepAntes(pk.num):null; if(sa&&!saiu&&st!=='pronta') return `<td class="psep-cc"><button type="button" class="psep-cb pronta" data-act="sp-fabre" data-v="${esc(e._id)}" title="Separada antecipadamente em ${esc(String(sa.em).slice(8,10)+'/'+String(sa.em).slice(5,7))} ${esc(hm(sa.em))}${sa.por?' por '+esc(sa.por):''}"><b>${esc(picTxt(pk.pic))}</b><small>✓ já separada</small>${nl?`<em>${nl}</em>`:''}</button></td>`;
    return `<td class="psep-cc"><button type="button" class="psep-cb ${st}" data-act="sp-fabre" data-v="${esc(e._id)}" title="Ver o que vai para a separação e conversar com ela"><b>${esc(picTxt(pk.pic))}</b><small>${esc(L)}</small>${nl?`<em>${nl}</em>`:''}</button></td>`; }catch(er){ return '<td class="psep-cc"></td>'; } };
  setInterval(()=>{ const h=document.getElementById('psep-hr'); if(h) h.textContent=hm(new Date().toISOString()); },15000);

  Object.assign(SP.api,{ppDe,unDe,n,hm,nomeEu,addD,hoje,codDe,bipOk,bipErro,iniciar});
  try{ document.head.insertAdjacentHTML('beforeend','<style>.psep-ant{margin:6px 0 0;padding:6px 10px;border-radius:8px;background:#e3f4e9;color:#14532d;font-weight:700}</style>'); }catch(e){}
  P.registrarModulo({ id:'separa', nome:'Separação de picados', ic:'caminhao', telas:{ bdsep:{nome:'Separação de picados',mob:'Separação',render:vSep} }, iniciar });
  P.registrarPerfil('separacao',{ nome:'Tablet da separação (picados)', mods:['separa'], pos:5, desc:'Para o tablet da expedição: recebe as cargas que o faturamento marcou como Faturado no diário de bordo, mostra só os picados (sacos soltos, caixas e fardos), marca item por item e conversa com o faturamento.' });
  /* o faturamento não abre a tela do tablet: o aviso dele precisa das cargas do diário */
  { const t=setInterval(()=>{ try{ const A=S.acs; if(!A||!A.pronto) return; clearInterval(t); if(ehFat()) iniciar(); if(!A.dono&&(A.doc||{}).perfil==='separacao'&&P.viewOk('bdsep')) P.go('bdsep'); }catch(e){ clearInterval(t); } },500); }
  document.addEventListener('click',()=>setTimeout(()=>{ try{ if(ini) avisoFat(); }catch(e){} },350),true);
  window.addEventListener('hashchange',()=>setTimeout(()=>{ try{ if(ini) avisoFat(); }catch(e){} },350));
  document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') try{ avisoFat(); }catch(e){} });

  document.head.insertAdjacentHTML('beforeend',`<style id="sp-css">
  .psep-wrap{display:flex;flex-direction:column;background:#f2f5f7;border-radius:16px;overflow:hidden;height:calc(100vh - 112px);min-height:560px;font-variant-numeric:tabular-nums;color:#1b2b34}
  .psep-top{background:#14344a;color:#fff;display:flex;align-items:center;gap:20px;padding:12px 20px;flex-wrap:wrap}.psep-logo{height:40px;width:auto;flex:none}.psep-tt{display:flex;flex-direction:column;padding-left:18px;border-left:1px solid rgba(255,255,255,.18)}.psep-tt b{font-size:20px}.psep-tt span{font-size:13px;color:#a9c0cd}
  .psep-ks{margin-left:auto;display:flex;gap:8px}.psep-ks div{background:rgba(255,255,255,.09);border-radius:10px;padding:6px 14px;min-width:86px;display:flex;flex-direction:column}.psep-ks span{font-size:11px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:#a9c0cd}.psep-ks b{font-size:22px}.psep-ks b.v{color:#8fd9b3}
  .psep-cols{flex:1;display:grid;grid-template-columns:290px 1fr 330px;min-height:0}.psep-cols>*{min-height:0}
  .psep-fila{background:#e9eef1;border-right:1px solid #d6dee4;padding:14px 12px;display:flex;flex-direction:column;gap:10px;overflow:auto;min-height:0}
  .psep-fila h3{margin:4px 0 0;font-size:12px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:#4f616b}
  .psep-q{position:relative;text-align:left;border:2px solid #fff;border-radius:14px;background:#fff;padding:12px 13px;display:flex;flex-direction:column;gap:5px;cursor:pointer;color:#1b2b34;font:inherit}
  .psep-q.on{border-color:#14344a}.psep-q.urg{border-color:#e2a59f}.psep-q.on.urg{border-color:#14344a}
  .psep-q1{display:flex;justify-content:space-between;align-items:center;gap:8px}.psep-q1 b{font-size:18px;color:#14344a}
  .psep-tag{font-style:normal;font-size:11px;font-weight:800;letter-spacing:.4px;border-radius:6px;padding:3px 8px}.psep-tag.no{background:#fff1d6;color:#7a4b00}.psep-tag.ur{background:#a8483f;color:#fff}.psep-tag.se{background:#e1eef8;color:#1f5f99}.psep-tag.fa{background:#fbe9e7;color:#8e332c}.psep-tag.ok{background:#e3f3ea;color:#1f6b4b}
  .psep-q2{font-size:13px;color:#4f616b}.psep-q3{font-size:19px;color:#5c3900}.psep-q4{font-size:12.5px;color:#6b7c85}
  .psep-bar{display:block;height:6px;border-radius:3px;background:#dde4e8}.psep-bar i{display:block;height:6px;border-radius:3px;background:#2f7a5a}
  .psep-nl{position:absolute;top:-8px;right:-8px;min-width:22px;height:22px;border-radius:11px;background:#a8483f;color:#fff;font-style:normal;font-size:12px;font-weight:800;display:grid;place-items:center;padding:0 6px}
  .psep-vz{border:2px dashed #b9c6ce;border-radius:14px;padding:24px 14px;text-align:center;color:#4f616b;font-size:15px;line-height:1.4}.psep-sem{font-size:12.5px;color:#6b7c85;margin:4px 2px}
  .psep-det{padding:18px 22px;display:flex;flex-direction:column;gap:13px;overflow:auto;min-height:0}
  .psep-vz2{margin:auto;text-align:center;color:#4f616b;display:flex;flex-direction:column;gap:6px}.psep-vz2 b{font-size:19px;color:#14344a}
  .psep-dh{display:flex;justify-content:space-between;align-items:flex-start;gap:16px}.psep-dt{font-size:12px;font-weight:800;letter-spacing:.6px;text-transform:uppercase}.psep-dh h2{margin:2px 0 0;font-size:28px;font-weight:800;color:#14344a}.psep-dh p{margin:3px 0 0;font-size:15px;color:#4f616b}
  .psep-sep{background:#fff6e5;border-radius:12px;padding:8px 16px;text-align:right}.psep-sep span{font-size:12px;font-weight:700;color:#7a4b00}.psep-sep b{display:block;font-size:24px;color:#5c3900;white-space:nowrap}
  .psep-quem{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.psep-quem>span{font-size:14px;font-weight:700;color:#4f616b;margin-right:4px}
  .psep-quem button{min-height:46px;padding:0 18px;border-radius:999px;border:2px solid #c3ced5;background:#fff;color:#14344a;font:inherit;font-size:15px;font-weight:700;cursor:pointer}.psep-quem button.on{background:#14344a;border-color:#14344a;color:#fff}
  .psep-quem input{height:46px;border:2px solid #c3ced5;border-radius:999px;padding:0 16px;font:inherit;font-size:15px;width:170px}
  .psep-pr>div{display:flex;justify-content:space-between;font-size:13.5px;color:#4f616b;margin-bottom:6px}.psep-pr b{color:#14344a}.psep-pr>i{display:block;height:8px;border-radius:4px;background:#dde4e8}.psep-pr>i>i{display:block;height:8px;border-radius:4px;background:#2f7a5a}
  .psep-its{display:flex;flex-direction:column;gap:8px}
  .psep-it{display:grid;grid-template-columns:44px 1fr auto;gap:16px;align-items:center;text-align:left;border:2px solid #e3e9ed;border-radius:14px;background:#fff;padding:10px 18px;min-height:68px;cursor:pointer;color:#1b2b34;font:inherit}
  .psep-it:disabled{cursor:default;color:#1b2b34;opacity:1}.psep-it.on{background:#f1f9f4;border-color:#a9d9bf;min-height:50px;padding:6px 18px}.psep-it.on .psep-qt b{font-size:22px}.psep-it.on .psep-ck{width:32px;height:32px;font-size:18px}.psep-it.on .psep-id>span{display:none}
  .psep-bb{display:flex;flex-wrap:wrap;align-items:center;gap:10px 12px;background:#14344a;color:#fff;border-radius:14px;padding:10px 12px 10px 16px}.psep-bb.ok{background:#1f6b4b}.psep-bb.erro{background:#a8483f}
  .psep-bi{font-size:20px;letter-spacing:-2px;opacity:.8}.psep-bt{flex:1 1 220px;display:flex;flex-direction:column;min-width:0}.psep-bt b{font-size:17px}.psep-bt span{font-size:12.5px;opacity:.8}
  .psep-bm{display:flex;background:rgba(255,255,255,.12);border-radius:10px;padding:3px}.psep-bm button{border:0;background:none;color:#fff;font:inherit;font-size:14px;font-weight:700;padding:9px 12px;border-radius:8px;cursor:pointer;min-height:40px}.psep-bm button[aria-pressed="true"]{background:#fff;color:#14344a}
  .psep-cam{width:48px;height:48px;border-radius:12px;border:0;background:rgba(255,255,255,.14);font-size:22px;cursor:pointer}
  .psep-bb.ap{flex-direction:column;align-items:stretch;background:#fff6e5;color:#5c3900;border:2px solid #e0c98f}.psep-bb.ap>b{font-size:17px}.psep-bb.ap>span{font-size:13.5px}
  .psep-apl{display:flex;flex-direction:column;gap:6px;margin-top:6px}.psep-apl button{text-align:left;min-height:48px;border:2px solid #e0c98f;background:#fff;border-radius:12px;font:inherit;font-size:15px;padding:8px 14px;cursor:pointer;color:#1b2b34}.psep-apl button.nao{border-color:#e2a59f;color:#8e332c;font-weight:700}
  .psep-cnt{display:block;font-size:13px;font-weight:700;color:#1f5f99}
  .psep-dk{display:flex;gap:10px;align-items:stretch}.psep-tm{background:#eef2f5;border-radius:12px;padding:8px 14px;text-align:right;min-width:118px}.psep-tm span{font-size:12px;font-weight:700;color:#4f616b}.psep-tm b{display:block;font-size:24px;color:#14344a;font-variant-numeric:tabular-nums}.psep-tm.on{background:#e1eef8}.psep-tm.on b{color:#1f5f99}
  .psep-som{height:48px;border-radius:12px;border:0;background:rgba(143,217,179,.2);color:#cfeedd;font:inherit;font-size:14px;font-weight:700;padding:0 14px;cursor:pointer;white-space:nowrap}.psep-som.off{background:#a8483f;color:#fff;animation:psepPisca 1.2s infinite}@keyframes psepPisca{50%{opacity:.6}}
  .psep-q4 b{font-weight:700;color:#14344a}
  .psep-ck{width:40px;height:40px;border-radius:10px;border:2px solid #9fb0ba;background:#fff;color:#fff;display:grid;place-items:center;font-size:22px;font-weight:800}.psep-it.on .psep-ck{background:#2f7a5a;border-color:#2f7a5a}.psep-it:disabled .psep-ck{border-style:dashed}
  .psep-id{display:flex;flex-direction:column;gap:2px;min-width:0}.psep-id b{font-size:16px;color:#14344a}.psep-id small{font-weight:500;color:#4f616b;font-size:14.5px}.psep-id>span{font-size:12.5px;color:#6b7c85}
  .psep-qt{text-align:right;display:flex;flex-direction:column;align-items:flex-end}.psep-qt b{font-size:30px;line-height:1;color:#14344a}.psep-it.on .psep-qt b{color:#2f7a5a}.psep-qt span{font-size:13px;font-weight:700;color:#6b7c85;text-transform:uppercase;letter-spacing:.4px}
  .psep-fech{margin:0;font-size:13px;color:#4f616b;background:#eef2f5;border-radius:10px;padding:8px 12px}
  .psep-acts{display:flex;gap:12px;margin-top:auto;padding-top:4px;align-items:stretch}
  .psep-b1{flex:1;min-height:62px;border:0;border-radius:14px;background:#14344a;color:#fff;font:inherit;font-size:19px;font-weight:800;cursor:pointer}.psep-b1.ok{background:#2f7a5a}.psep-b1.off{background:#8a9aa3}
  .psep-b2{min-height:62px;padding:0 24px;border:2px solid #a8483f;border-radius:14px;background:#fff;color:#8e332c;font:inherit;font-size:17px;font-weight:800;cursor:pointer}
  .psep-av{flex:1;display:flex;align-items:center;background:#fbe9e7;color:#8e332c;border-radius:14px;padding:10px 16px;font-size:15px;font-weight:600}.psep-av.ok{background:#e3f3ea;color:#1f6b4b}
  .psep-conv{background:#fff;border-left:1px solid #d6dee4;display:flex;flex-direction:column;min-height:0}
  .psep-ch{padding:14px 16px;border-bottom:1px solid #e3e9ed}.psep-ch b{font-size:16px;color:#14344a;display:block}.psep-ch span{font-size:12.5px;color:#6b7c85}
  .psep-msgs{flex:1;min-height:120px;overflow:auto;padding:12px 14px;display:flex;flex-direction:column;gap:8px}.psep-msgs.j{max-height:260px;border:1px solid #e3e9ed;border-radius:12px;background:#f8fafb;margin:10px 0}
  .psep-cvz{margin:auto;font-size:14px;color:#6b7c85;text-align:center}
  .psep-m{max-width:88%;border-radius:12px;padding:8px 12px;font-size:15px;line-height:1.35;background:#eef2f5;align-self:flex-start}.psep-m span{display:block;font-size:11.5px;font-weight:700;opacity:.75}
  .psep-m.eu{align-self:flex-end;background:#14344a;color:#fff}.psep-m.sis{align-self:center;background:#e9eef1;color:#4f616b;font-size:13.5px}
  .psep-cf{padding:10px 12px;border-top:1px solid #e3e9ed;display:flex;flex-direction:column;gap:8px}
  .psep-rap{display:flex;gap:6px;flex-wrap:wrap}.psep-rap button{min-height:42px;border:1px solid #c3ced5;border-radius:999px;background:#fff;font:inherit;font-size:14px;font-weight:600;color:#14344a;padding:0 14px;cursor:pointer}
  .psep-in{display:flex;gap:8px;margin-top:8px}.psep-in input{flex:1;min-width:0;height:46px;border:1px solid #c3ced5;border-radius:10px;padding:0 12px;font:inherit;font-size:15px}.psep-env{height:46px;border:0;border-radius:10px;background:#14344a;color:#fff;font:inherit;font-weight:700;padding:0 16px;cursor:pointer}
  #sp-aviso{position:fixed;right:18px;bottom:18px;z-index:900;width:330px;background:#fff;border-radius:14px;box-shadow:0 10px 30px rgba(14,32,43,.28);border:1px solid #d6dee4;padding:10px;display:flex;flex-direction:column;gap:6px}
  .psep-avt{font-size:12px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:#4f616b;padding:2px 4px}
  .psep-avi{text-align:left;border:0;border-radius:10px;background:#f2f5f7;padding:8px 10px;cursor:pointer;font:inherit;color:#1b2b34;display:flex;flex-direction:column;gap:2px;box-shadow:inset 4px 0 0 #c99a3a}
  .psep-avi.falta{box-shadow:inset 4px 0 0 #a8483f;background:#fbe9e7}.psep-avi.pronta{box-shadow:inset 4px 0 0 #2f7a5a;background:#eef8f2}
  .psep-avi>span:first-child{display:flex;align-items:center;gap:4px;font-size:13.5px}.psep-avi em{margin-left:auto;font-style:normal;background:#a8483f;color:#fff;border-radius:9px;min-width:18px;height:18px;font-size:11px;font-weight:800;display:grid;place-items:center;padding:0 5px}
  .psep-avi .t{font-size:13px;color:#4f616b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  dialog#sp-jan{max-width:760px}
  .psep-cc{text-align:center;padding:2px 3px!important}.psep-cz{color:#b3bec4}.psep-th{font-size:.85em}
  .psep-cb{position:relative;width:100%;border:0;background:none;border-radius:6px;padding:.2em .2em;cursor:pointer;font:inherit;color:#6b7c85;display:flex;flex-direction:column;align-items:center;line-height:1.15}
  .psep-cb:hover{background:#f1f4f6}.psep-cb b{font-size:.78em;font-weight:600;white-space:normal;line-height:1.1}.psep-cb small{font-size:.64em;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;display:flex;align-items:center;gap:.3em}
  .psep-cb small::before{content:'';width:.6em;height:.6em;border-radius:50%;background:#c3ced5;flex:none}
  .psep-cb.pedida small::before{background:#c99a3a}.psep-cb.separando small::before{background:#3d7fc0}.psep-cb.falta small::before{background:#a8483f}.psep-cb.pronta small::before{background:#2f7a5a}
  .psep-cb.falta small{color:#8e332c}.psep-cb.so{font-size:.7em;color:#9aa7ae}
  .psep-cb em{position:absolute;top:-.2em;right:0;font-style:normal;background:#a8483f;color:#fff;border-radius:9px;min-width:1.5em;height:1.5em;font-size:.66em;font-weight:800;display:grid;place-items:center;padding:0 .3em}
  .psep-js.an{background:#eef2f5;color:#4f616b}
  .psep-jt{width:100%;border-collapse:collapse;margin-top:10px;font-size:13.5px;font-variant-numeric:tabular-nums}.psep-jt th{font-size:11.5px;color:#4f616b;text-transform:uppercase;letter-spacing:.3px;text-align:right;padding:6px;border-bottom:1px solid #d6dee4;vertical-align:bottom}.psep-jt th small{display:block;text-transform:none;letter-spacing:0;font-weight:500}
  .psep-jt td{text-align:right;padding:6px;border-bottom:1px solid #eef2f4}.psep-jt .l{text-align:left}.psep-jt td em{display:block;font-style:normal;font-size:11.5px;color:#9a6400}.psep-jt .p{background:#fff8ea;font-weight:700;color:#5c3900}.psep-jt tr.so .p{color:#9aa7ae;font-weight:400}.psep-jt tr.on .p{background:#e3f3ea;color:#1f6b4b}
  .psep-jp.mut{color:#6b7c85}
  .psep-jr{display:flex;gap:8px;align-items:stretch;flex-wrap:wrap}.psep-js{align-self:center;font-size:13px;font-weight:800;border-radius:999px;padding:5px 12px}.psep-js.pe{background:#fff1d6;color:#7a4b00}.psep-js.se{background:#e1eef8;color:#1f5f99}.psep-js.fa{background:#fbe9e7;color:#8e332c}.psep-js.ok{background:#e3f3ea;color:#1f6b4b}
  .psep-jk{flex:1;min-width:120px;background:#eef2f5;border-radius:10px;padding:6px 10px;font-size:12.5px}.psep-jk span{color:#6b7c85}.psep-jk b{display:block;font-size:15px}.psep-jk.p{background:#fff6e5}.psep-jk.p b{color:#5c3900}
  .psep-jl{list-style:none;margin:10px 0 0;padding:0;font-size:14px}.psep-jl li{display:flex;gap:6px;padding:5px 2px;border-bottom:1px solid #eef2f4}.psep-jl li span{margin-left:auto;font-weight:700}.psep-jl li.on span{color:#2f7a5a}
  .psep-jp{margin:6px 0 0;font-size:13px;color:#4f616b}
  /* tablet em tela inteira: sem menu, sem topo, sem EVA, sem barra de baixo */
  body.psep-solo .side,body.psep-solo header.top,body.psep-solo .bottomnav,body.psep-solo nav.tabs,body.psep-solo .mob-top,body.psep-solo .crumbs,body.psep-on #eva-bt,body.psep-on .eva-bt,body.psep-on [class^="eva-"],body.psep-on [id^="eva-"]{display:none!important}
  body.psep-solo .content{padding:0!important;max-width:none!important}body.psep-solo .main{margin:0!important;padding:0!important}
  html:has(body.psep-solo),body.psep-solo{overflow:hidden}
  body.psep-solo .psep-wrap{height:100vh;height:100dvh;min-height:0;border-radius:0}
  body.psep-solo .psep-top{padding:10px 18px;gap:16px}
  .psep-hr{font-size:26px;font-weight:700}.psep-top{flex-wrap:nowrap!important}.psep-tt{min-width:0}.psep-tt b,.psep-tt span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.psep-ks{flex:none}@media (max-width:1400px){ .psep-tt span{display:none} }.psep-sair{height:48px;border-radius:12px;border:0;background:rgba(255,255,255,.12);color:#fff;font:inherit;font-size:15px;font-weight:700;display:inline-flex;align-items:center;gap:8px;padding:0 16px;cursor:pointer;white-space:nowrap}.psep-sair.on{background:#a8483f}.psep-cheia{width:48px;height:48px;border-radius:12px;border:0;background:rgba(255,255,255,.12);color:#fff;display:grid;place-items:center;cursor:pointer}
  .psep-wrap,.psep-wrap button{-webkit-tap-highlight-color:transparent;touch-action:manipulation;user-select:none}.psep-wrap input{user-select:text}
  .psep-q:active,.psep-it:not(:disabled):active,.psep-b1:active,.psep-b2:active,.psep-rap button:active{transform:scale(.985)}
  /* tablet de pé ou tela menor: fila à esquerda, picados em cima e conversa embaixo */
  @media (max-width:1100px){ .psep-cols{grid-template-columns:250px 1fr;grid-template-rows:minmax(0,1fr) 340px}.psep-conv .psep-msgs{min-height:0}.psep-ch{padding:10px 14px}.psep-fila{grid-row:1 / span 2}.psep-conv{grid-column:2;border-left:0;border-top:1px solid #d6dee4}
    .psep-tt span{display:none}.psep-logo{height:32px}.psep-top{flex-wrap:nowrap;gap:12px}.psep-tt{padding-left:12px}.psep-tt b{font-size:17px;white-space:nowrap}.psep-ks{gap:6px}.psep-ks div{min-width:0}.psep-hr{font-size:22px}.psep-cheia{width:44px;height:44px}.psep-ks div{min-width:74px;padding:5px 10px}.psep-det{padding:14px 16px}.psep-dh h2{font-size:24px}.psep-qt b{font-size:26px} }
  @media (max-width:700px){ .psep-cols{grid-template-columns:1fr;grid-template-rows:auto auto auto}.psep-fila{grid-row:auto;flex-direction:row;overflow-x:auto}.psep-fila h3,.psep-sem{display:none}.psep-q{min-width:220px}.psep-wrap{height:auto}html:has(body.psep-solo),body.psep-solo{overflow:auto}body.psep-solo .psep-wrap{height:auto;min-height:100vh} }
</style>`);
})();
