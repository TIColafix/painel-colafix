/* Contagem da área de separação (11/12/2026). Pedido da Iasmyn: "o pessoal da separação também faz essa contagem todos os dias.
   Ele faz uma vez de tudo e depois só do que saiu no dia, como podemos implantar no tablet?" · "só abrem palete, cada material tem
   sua unidade" · "no começo do turno".
   - Contagem inicial (uma vez): conta tudo o que está na área. Vira o saldo.
   - Saídas: o tablet já sabe o que separou. Ao marcar "Picados prontos" a carga grava o que saiu (bordosep.sai).
   - Entradas: botão "Abri palete" (a área só recebe material abrindo palete); sugere os sacos do palete.
   - Contagem do turno: lista só o que teve saída ou palete aberto desde a última contagem do item. A pessoa digita sem ver o
     esperado (contagem cega); depois o tablet compara e pede o motivo de cada diferença.
   - Contagem completa: todo o saldo, sugerida quando a última completa passou de 7 dias (pega erro em item parado).
   - Unidade: a do cadastro do item (ou a da carga), cada material com a sua.
   Dados: sepestoque/saldo {it:{COD:{d,un,q,em}}, em, completaEm}; sepcont/<id> {dia,em,tipo,quem,linhas[{c,d,un,esp,cont,dif,mot}]};
   sepmov/<id> {dia,em,c,d,un,q,quem,tipo:'palete'}.
   Tela no tablet (botão "Contagem") e tela `bdsepcont` (Estoque da separação) para o faturamento e a gestão. Prefixo `pcnt`. */
(function(){ const P=window.Painel; if(!P) return; const SP=window.__sep; if(!SP||!SP.api) return;
  const esc=P.esc, S=P.S, A=SP.api, n=A.n, hm=A.hm;
  const C=window.__spCont={tipo:null,val:{},fase:'contar',mot:{},extra:[],busca:'',quem:'',salvando:false,lido:false,saldo:null,hist:[],mov:[],sai:[],janP:null};
  const dia=x=>String(x||'').slice(0,10), agora=()=>new Date().toISOString();
  const db=()=>P.db();
  /* ---------- dados ---------- */
  let ini=false;
  function iniciar(){ if(ini||!db()) return; ini=true;
    db().doc('sepestoque/saldo').onSnapshot(d=>{ C.saldo=(d&&d.exists&&d.data())||{it:{}}; C.lido=true; buscaMov(); P.rerender(); },()=>{ C.lido=true; C.saldo=C.saldo||{it:{}}; });
    db().collection('sepcont').where('dia','>=',A.addD(A.hoje(),-60)).limit(200).onSnapshot(s=>{ C.hist=s.docs.map(d=>Object.assign({_id:d.id},d.data())).sort((a,b)=>String(b.em).localeCompare(String(a.em))); P.rerender(); },()=>{}); }
  /* saídas e paletes desde a contagem mais antiga entre os itens do saldo */
  let movT=0;
  function buscaMov(){ if(Date.now()-movT<1500) return; movT=Date.now(); const its=Object.values((C.saldo||{}).it||{}); const des=its.length?its.map(i=>dia(i.em)).sort()[0]:A.addD(A.hoje(),-7);
    const de=des<A.addD(A.hoje(),-60)?A.addD(A.hoje(),-60):des;
    db().collection('bordosep').where('dia','>=',A.addD(de,-1)).limit(1000).get().then(q=>{ C.sai=q.docs.map(d=>d.data()).filter(x=>x.sai&&x.okEm); P.rerender(); }).catch(()=>{});
    db().collection('sepmov').where('dia','>=',de).limit(1000).get().then(q=>{ C.mov=q.docs.map(d=>Object.assign({_id:d.id},d.data())); P.rerender(); }).catch(()=>{}); }
  /* junta as saídas ouvidas pelo tablet (últimos 7 dias, ao vivo) com as buscadas */
  function saidas(){ const m=new Map(); C.sai.concat(Object.values(SP.D||{}).filter(x=>x.sai&&x.okEm)).forEach(x=>m.set((x.ent||'')+'|'+x.okEm,x)); return [...m.values()]; }
  const catalogo=()=>((S.itens||[]).length?S.itens:(SP.itens||[]));
  function cadDe(c){ const it=catalogo().find(i=>String(i.codigo||i._id).toUpperCase()===c); return it?{d:it.descricao||it.desc||it.nome||'',un:String(it.un||it.unidade||'').toUpperCase()}:null; }
  /* movimento de um item desde a última contagem dele */
  function movDe(c,desde){ let sai=0, ent=0, k=0, info=null;
    saidas().forEach(x=>{ const s=x.sai[c]; if(s&&String(x.okEm)>String(desde||'')){ sai+=+s.q||0; k++; info=info||s; } });
    C.mov.forEach(m=>{ if(m.c===c&&String(m.em)>String(desde||'')){ ent+=+m.q||0; k++; info=info||m; } });
    return {sai,ent,k,info}; }
  function linhas(tipo){ const sal=(C.saldo||{}).it||{}, L=new Map();
    const add=(c,o)=>{ if(!L.has(c)) L.set(c,Object.assign({c},o)); };
    if(tipo==='completa'||tipo==='inicial') Object.keys(sal).forEach(c=>{ const s=sal[c], m=movDe(c,s.em); add(c,{d:s.d,un:s.un,esp:+s.q-m.sai+m.ent,m}); });
    if(tipo==='turno'){ Object.keys(sal).forEach(c=>{ const s=sal[c], m=movDe(c,s.em); if(m.k) add(c,{d:s.d,un:s.un,esp:+s.q-m.sai+m.ent,m}); });
      /* item que saiu e ainda não está no saldo: entra para ser contado pela 1ª vez */
      const novos={}; saidas().forEach(x=>Object.keys(x.sai).forEach(c=>{ if(!sal[c]) novos[c]=x.sai[c]; })); C.mov.forEach(m=>{ if(!sal[m.c]) novos[m.c]=m; });
      Object.keys(novos).forEach(c=>add(c,{d:novos[c].d||'',un:novos[c].un||'',esp:null,novo:true})); }
    C.extra.forEach(c=>{ if(!L.has(c)){ const s=sal[c], cad=cadDe(c)||{}; add(c,s?{d:s.d,un:s.un,esp:+s.q-movDe(c,s.em).sai+movDe(c,s.em).ent}:{d:cad.d||'',un:cad.un||'',esp:null,novo:true}); } });
    return [...L.values()].sort((a,b)=>String(a.c).localeCompare(String(b.c),'pt-BR',{numeric:true,sensitivity:'base'})); }
  const temSaldo=()=>Object.keys(((C.saldo||{}).it)||{}).length>0;
  const contouHoje=()=>C.hist.some(h=>h.dia===A.hoje()&&h.tipo!=='palete');
  const diasCompleta=()=>{ const s=C.saldo||{}, x=s.completaEm||s.iniEm; if(!x) return 999; return Math.floor((Date.now()-new Date(x).getTime())/86400000); };
  const pendente=()=>C.lido&&!contouHoje();
  const unTxt=(u,q)=>{ const x=A.unDe(u); return q===1?x[0]:x[1]; };
  const MOT=['Palete aberto sem registrar','Avaria / saco rasgado','Erro na separação','Contagem anterior errada','Outro'];

  /* ---------- tela de contagem (no tablet) ---------- */
  function view(){ iniciar(); if(!C.lido) return '<div class="pcnt"><div class="pcnt-vz">Carregando o saldo da separação…</div></div>';
    if(!C.tipo) return escolha();
    const L=linhas(C.tipo), conf=C.fase==='conferir', ini=C.tipo==='inicial';
    const dif=l=>{ const v=C.val[l.c]; if(v===''||v==null||l.esp==null) return null; return +v-l.esp; };
    const faltam=L.filter(l=>C.val[l.c]===''||C.val[l.c]==null).length, semMot=conf?L.filter(l=>{ const d=dif(l); return d&&!C.mot[l.c]; }).length:0;
    const tit={inicial:'Contagem inicial · tudo o que está na área',turno:'Contagem do turno · só o que se mexeu',completa:'Contagem completa · todo o saldo'}[C.tipo];
    const linha=l=>{ const v=C.val[l.c]??'', d=dif(l), u=unTxt(l.un,2), mov=l.m&&l.m.k?[l.m.sai?'saiu '+n(l.m.sai):'',l.m.ent?'palete +'+n(l.m.ent):''].filter(Boolean).join(' · '):'';
      return `<div class="pcnt-l${conf&&d?' dif':conf&&d===0?' ok':''}" data-c="${esc(l.c)}">
        <div class="pcnt-id"><b>${esc(l.c)}</b><span>${esc(l.d)}</span>${l.novo?'<em>novo na área</em>':''}${!conf&&mov?`<small>${esc(mov)} desde a última contagem</small>`:''}</div>
        <label class="pcnt-in"><input id="pcnt-${esc(l.c)}" data-pcnt="${esc(l.c)}" type="number" inputmode="numeric" min="0" step="1" value="${esc(v)}" ${conf?'readonly':''} aria-label="Quantidade contada de ${esc(l.c)}"><span>${esc(u)}</span></label>
        ${conf?`<div class="pcnt-cf">${l.esp==null?'<span class="pcnt-pri">1ª contagem</span>':`<span>esperado <b>${n(l.esp)}</b></span><b class="pcnt-d ${d>0?'mais':d<0?'menos':'zero'}">${d===0?'bateu ✓':(d>0?'+':'')+n(d)}</b>`}</div>
          ${d?`<div class="pcnt-mot">${MOT.map(m=>`<button type="button" data-act="cnt-mot" data-c="${esc(l.c)}" data-v="${esc(m)}" aria-pressed="${C.mot[l.c]===m}">${esc(m)}</button>`).join('')}<button type="button" class="rec" data-act="cnt-rec" data-c="${esc(l.c)}">Recontar</button></div>`:''}`:''}</div>`; };
    const res=conf?(()=>{ const ds=L.map(dif).filter(x=>x!=null); return {ok:ds.filter(x=>x===0).length,dif:ds.filter(x=>x).length}; })():null;
    return `<div class="pcnt">
      <div class="pcnt-h"><div><span class="pcnt-k">${conf?'Conferência':'Digite o que contou'}</span><h2>${esc(tit)}</h2>
        <p>${conf?`${res.ok} ${res.ok===1?"bateu":"bateram"} · ${res.dif} com diferença${semMot?' · escolha o motivo de '+semMot:''}`:ini?'Conte cada item da área e digite a quantidade. Isso vira o saldo de partida.':'O esperado só aparece depois de conferir, para a contagem não ser copiada.'}</p></div>
        <button type="button" class="pcnt-x" data-act="cnt-sair">Voltar para a fila</button></div>
      <div class="pcnt-quem"><span>Quem contou</span><input id="pcnt-quem" type="text" value="${esc(C.quem||SP.quem||'')}" placeholder="Nome" aria-label="Quem contou"></div>
      ${L.length?`<div class="pcnt-ls">${L.map(linha).join('')}</div>`:`<div class="pcnt-vz">${C.tipo==='turno'?'Nada saiu nem entrou desde a última contagem.':'Nenhum item ainda. Busque abaixo e acrescente os itens da área.'}</div>`}
      ${conf?'':`<div class="pcnt-add"><input id="pcnt-busca" type="search" placeholder="Acrescentar item: código ou nome" aria-label="Buscar item" value="${esc(C.busca)}"><div class="pcnt-res" id="pcnt-res">${resBusca()}</div></div>`}
      <div class="pcnt-acts">${conf?`<button type="button" class="psep-b2" data-act="cnt-voltar">Corrigir números</button><button type="button" class="psep-b1 ok${semMot||C.salvando?' off':''}" data-act="cnt-salvar">${C.salvando?'Salvando…':semMot?'Escolha o motivo das diferenças':'Salvar contagem'}</button>`
        :`<button type="button" class="psep-b1${faltam||!L.length?' off':''}" data-act="${ini?'cnt-salvar':'cnt-conferir'}">${!L.length?'Nada para contar':faltam?'Faltam '+faltam+' ite'+(faltam>1?'ns':'m'):ini?'Salvar contagem inicial':'Conferir com o esperado'}</button>`}</div></div>`; }
  function resBusca(){ const q=C.busca.trim().toUpperCase(); if(q.length<2) return ''; const ja=new Set(linhas(C.tipo).map(l=>l.c));
    const r=catalogo().filter(i=>{ const c=String(i.codigo||i._id).toUpperCase(); return !ja.has(c)&&(c.includes(q)||String(i.descricao||i.desc||i.nome||'').toUpperCase().includes(q)); }).slice(0,8);
    return r.length?r.map(i=>{ const c=String(i.codigo||i._id).toUpperCase(); return `<button type="button" data-act="cnt-add" data-c="${esc(c)}"><b>${esc(c)}</b> ${esc(i.descricao||i.desc||i.nome||'')}</button>`; }).join(''):'<span class="pcnt-nd">Nada encontrado no cadastro.</span>'; }
  function escolha(){ const t=temSaldo(), dc=diasCompleta(), L=t?linhas('turno'):[];
    const hist=C.hist.slice(0,6).map(h=>{ const df=(h.linhas||[]).filter(l=>l.dif); return `<li><b>${esc(h.dia.split('-').reverse().slice(0,2).join('/'))} ${esc(hm(h.em))}</b> ${esc({inicial:'inicial',turno:'do turno',completa:'completa'}[h.tipo]||h.tipo)} · ${esc(h.quem||'')} · ${(h.linhas||[]).length} itens · ${df.length?`<span class="pcnt-dd">${df.length} com diferença</span>`:'tudo bateu'}</li>`; }).join('');
    return `<div class="pcnt"><div class="pcnt-h"><div><span class="pcnt-k">Começo do turno</span><h2>Contagem da área de separação</h2>
      <p>${t?(contouHoje()?'Hoje já tem contagem salva.':'A contagem de hoje ainda não foi feita.'):'Primeira vez: conte tudo o que está na área uma vez. Depois, só o que se mexeu.'}</p></div><button type="button" class="pcnt-x" data-act="cnt-sair">Voltar para a fila</button></div>
      <div class="pcnt-op">${t?`<button type="button" class="pcnt-o${dc<7?' rec':''}" data-act="cnt-tipo" data-v="turno"><b>Do que se mexeu</b><span>${L.length} ite${L.length===1?'m':'ns'} com saída ou palete aberto desde a última contagem</span>${dc<7?'<em>recomendado hoje</em>':''}</button>
        <button type="button" class="pcnt-o${dc>=7?' rec':''}" data-act="cnt-tipo" data-v="completa"><b>Completa</b><span>todos os ${Object.keys(C.saldo.it).length} itens · última completa ${dc>=999?'nunca':dc===0?'hoje':'há '+dc+' dia'+(dc>1?'s':'')}</span>${dc>=7?'<em>recomendado: 1 vez por semana</em>':''}</button>`
        :`<button type="button" class="pcnt-o rec" data-act="cnt-tipo" data-v="inicial"><b>Contagem inicial</b><span>conta tudo uma vez e vira o saldo de partida</span><em>comece por aqui</em></button>`}
        <button type="button" class="pcnt-o pal" data-act="cnt-palete"><b>Abri palete</b><span>registra o que entrou na área (a contagem fica certa)</span></button></div>
      ${hist?`<h3 class="pcnt-hh">Últimas contagens</h3><ul class="pcnt-hl">${hist}</ul>`:''}</div>`; }

  /* ---------- abrir palete (entrada na área) ---------- */
  function janPalete(){ const lis=()=>{ const q=String(C.pBusca||'').trim().toUpperCase(), sal=(C.saldo||{}).it||{};
      const base=Object.keys(sal).map(c=>({c,d:sal[c].d,un:sal[c].un})); catalogo().forEach(i=>{ const c=String(i.codigo||i._id).toUpperCase(); if(!sal[c]) base.push({c,d:i.descricao||i.desc||i.nome||'',un:String(i.un||i.unidade||'').toUpperCase()}); });
      const r=(q.length?base.filter(x=>x.c.includes(q)||String(x.d).toUpperCase().includes(q)):base.filter(x=>sal[x.c])).slice(0,10);
      return r.map(x=>`<button type="button" class="pcnt-pi${C.pSel&&C.pSel.c===x.c?' on':''}" data-act="cnt-psel" data-c="${esc(x.c)}"><b>${esc(x.c)}</b> ${esc(x.d)}</button>`).join('')||'<span class="pcnt-nd">Busque o item pelo código ou nome.</span>'; };
    const corpo=()=>`<div class="pcnt-pj"><input id="pcnt-pbusca" type="search" placeholder="Código ou nome do item" aria-label="Item do palete" value="${esc(C.pBusca||'')}"><div class="pcnt-pl" id="pcnt-pl">${lis()}</div>
      ${C.pSel?`<div class="pcnt-pq"><span>${esc(C.pSel.c)} · quantos ${esc(unTxt(C.pSel.un,2))} entraram na área?</span><input id="pcnt-pq" type="number" inputmode="numeric" min="1" value="${esc(C.pQ||'')}" aria-label="Quantidade do palete"><button type="button" class="psep-b1 ok" data-act="cnt-pgrava">Registrar palete aberto</button></div>`:''}</div>`;
    C.janP=P.ui.janela({id:'pcnt-pjan',tit:'Abri palete',sub:'O que entrou na área de separação',corpo:corpo(),aoFechar:()=>{ C.janP=null; C.pSel=null; C.pBusca=''; C.pQ=''; }}); C.janPcorpo=corpo; }
  const janPAtu=()=>{ if(!C.janP||!C.janP.el) return; const b=C.janP.el.querySelector('.pc-jb'); if(b) b.innerHTML=C.janPcorpo(); };

  /* ---------- ações ---------- */
  document.addEventListener('input',ev=>{ const t=ev.target; if(!t) return;
    if(t.dataset&&t.dataset.pcnt){ C.val[t.dataset.pcnt]=t.value===''?'':String(Math.max(0,Math.round(+t.value))); atuBotao(); return; }
    if(t.id==='pcnt-quem'){ C.quem=t.value; return; }
    if(t.id==='pcnt-busca'){ C.busca=t.value; const r=document.getElementById('pcnt-res'); if(r) r.innerHTML=resBusca(); return; }
    if(t.id==='pcnt-pbusca'){ C.pBusca=t.value; const l=document.getElementById('pcnt-pl'); if(l) l.innerHTML=(()=>{ const x=C.janPcorpo(); const d=document.createElement('div'); d.innerHTML=x; return d.querySelector('#pcnt-pl').innerHTML; })(); return; }
    if(t.id==='pcnt-pq'){ C.pQ=t.value; } });
  function atuBotao(){ const b=document.querySelector('.pcnt-acts .psep-b1'); if(!b||C.fase==='conferir') return; const L=linhas(C.tipo), f=L.filter(l=>C.val[l.c]===''||C.val[l.c]==null).length;
    b.classList.toggle('off',!!f||!L.length); b.textContent=!L.length?'Nada para contar':f?'Faltam '+f+' ite'+(f>1?'ns':'m'):C.tipo==='inicial'?'Salvar contagem inicial':'Conferir com o esperado'; }
  document.addEventListener('keydown',ev=>{ const t=ev.target; if(ev.key!=='Enter'||!t||!t.dataset||!t.dataset.pcnt) return; ev.preventDefault(); const ins=[...document.querySelectorAll('[data-pcnt]')], i=ins.indexOf(t); if(ins[i+1]) ins[i+1].focus(); else t.blur(); });
  document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act^="cnt-"]'); if(!b) return; ev.preventDefault(); acao(b.dataset.act,b.dataset.v,b.dataset.c); });
  async function acao(a,v,c){
    if(a==='cnt-abrir'){ SP.tela='cont'; C.tipo=null; C.fase='contar'; C.val={}; C.mot={}; C.extra=[]; C.busca=''; buscaMov(); P.render(); window.scrollTo(0,0); return; }
    if(a==='cnt-sair'){ SP.tela=null; C.tipo=null; P.render(); return; }
    if(a==='cnt-tipo'){ C.tipo=v; C.fase='contar'; C.val={}; C.mot={}; C.extra=[]; P.render(); return; }
    if(a==='cnt-add'){ C.extra.push(c); C.busca=''; P.render(); setTimeout(()=>{ const i=document.getElementById('pcnt-'+c); if(i) i.focus(); },60); return; }
    if(a==='cnt-conferir'){ const L=linhas(C.tipo); if(L.some(l=>C.val[l.c]===''||C.val[l.c]==null)){ P.toast('Digite a quantidade de todos os itens.'); return; } C.fase='conferir'; P.render(); window.scrollTo(0,0); return; }
    if(a==='cnt-voltar'){ C.fase='contar'; P.render(); return; }
    if(a==='cnt-mot'){ C.mot[c]=v; P.render(); return; }
    if(a==='cnt-rec'){ C.fase='contar'; delete C.mot[c]; C.val[c]=''; P.render(); setTimeout(()=>{ const i=document.getElementById('pcnt-'+c); if(i) i.focus(); },60); return; }
    if(a==='cnt-salvar'){ await salvar(); return; }
    if(a==='cnt-palete'){ janPalete(); return; }
    if(a==='cnt-psel'){ const sal=(C.saldo||{}).it||{}; const cad=sal[c]||cadDe(c)||{}; C.pSel={c,d:cad.d||'',un:cad.un||''}; const pp=A.ppDe(c); C.pQ=pp>0?String(pp):''; janPAtu(); setTimeout(()=>{ const i=document.getElementById('pcnt-pq'); if(i) i.focus(); },50); return; }
    if(a==='cnt-pgrava'){ const q=Math.round(+C.pQ||0); if(!C.pSel||!(q>0)){ P.toast('Escolha o item e a quantidade.'); return; }
      const m={dia:A.hoje(),em:agora(),c:C.pSel.c,d:C.pSel.d,un:C.pSel.un,q,quem:(C.quem||SP.quem||A.nomeEu()||'').trim(),tipo:'palete'};
      try{ const r=await db().collection('sepmov').add(m); C.mov.push(Object.assign({_id:r&&r.id},m)); }catch(e){ P.erro(e); return; }
      P.toast('Palete aberto registrado: '+m.c+' +'+n(q)+' '+unTxt(m.un,q)); try{ C.janP.fechar(); }catch(e){} P.render(); return; } }
  async function salvar(){ if(C.salvando) return; const L=linhas(C.tipo), quem=(C.quem||SP.quem||'').trim();
    if(!quem){ P.toast('Escreva quem contou.'); const i=document.getElementById('pcnt-quem'); if(i) i.focus(); return; }
    if(L.some(l=>C.val[l.c]===''||C.val[l.c]==null)){ P.toast('Digite a quantidade de todos os itens.'); return; }
    const em=agora(), ls=L.map(l=>{ const cont=+C.val[l.c], esp=l.esp==null?null:l.esp, dif=esp==null?null:cont-esp; return {c:l.c,d:l.d||'',un:l.un||'',esp,cont,dif,mot:dif?C.mot[l.c]||'':''}; });
    if(ls.some(l=>l.dif&&!l.mot)){ P.toast('Escolha o motivo das diferenças.'); return; }
    C.salvando=true; P.render();
    const it={}; ls.forEach(l=>{ it[l.c]={d:l.d,un:l.un,q:l.cont,em}; });
    const up={it,em}; if(C.tipo==='completa'||C.tipo==='inicial') up.completaEm=em; if(C.tipo==='inicial'&&!(C.saldo||{}).iniEm) up.iniEm=em;
    try{ await db().collection('sepcont').add({dia:A.hoje(),em,tipo:C.tipo,quem,linhas:ls});
      await db().doc('sepestoque/saldo').set(up,{merge:true});
      C.saldo=Object.assign({},C.saldo||{},up,{it:Object.assign({},(C.saldo||{}).it||{},it)});
      const df=ls.filter(l=>l.dif).length; P.toast('Contagem salva'+(df?' · '+df+' com diferença':' · tudo bateu')); SP.tela=null; C.tipo=null; C.val={}; C.mot={}; C.extra=[]; }
    catch(e){ P.erro(e); }
    C.salvando=false; P.render(); }
  /* coletor durante a contagem: cada bipe soma 1 no item (atalho para contar sacos) */
  C.bip=code=>{ const cod=SP.api.codDe(code); if(!cod||C.fase==='conferir'){ SP.api.bipErro(); return; } if(!linhas(C.tipo).some(l=>l.c===cod)) C.extra.push(cod);
    C.val[cod]=String((+C.val[cod]||0)+1); SP.api.bipOk(); P.render(); setTimeout(()=>{ const i=document.getElementById('pcnt-'+cod); if(i&&i.scrollIntoView) i.scrollIntoView({block:'nearest'}); },40); };
  C.view=view; C.pendente=pendente;
  /* mantém o foco do número que está sendo digitado quando o tablet redesenha (a fila muda sozinha) */
  let foco=null;
  document.addEventListener('focusin',ev=>{ const t=ev.target; if(t&&t.id&&/^pcnt-/.test(t.id)) foco=t.id; });
  document.addEventListener('pointerdown',ev=>{ const t=ev.target; if(!(t&&t.id&&/^pcnt-/.test(t.id))) foco=null; },true);
  new MutationObserver(()=>{ if(!foco||SP.tela!=='cont') return; const a=document.activeElement; if(a&&a.id===foco) return; if(a&&a!==document.body) return; const i=document.getElementById(foco); if(i){ i.focus(); try{ const l=i.value.length; if(i.type!=='number') i.setSelectionRange(l,l); }catch(e){} } }).observe(document.body,{childList:true,subtree:true});

  /* ---------- tela do faturamento / gestão: Estoque da separação ---------- */
  function vEst(){ iniciar(); try{ SP.api.iniciar(); }catch(e){} if(!C.lido) return '<section class="card"><div class="empty">Carregando…</div></section>';
    const sal=(C.saldo||{}).it||{}, cs=Object.keys(sal).sort((a,b)=>a.localeCompare(b,'pt-BR',{numeric:true}));
    const rows=cs.map(c=>{ const s=sal[c], m=movDe(c,s.em), esp=+s.q-m.sai+m.ent; return `<tr><td class="l"><b>${esc(c)}</b> ${esc(s.d)}</td><td>${n(s.q)} ${esc(unTxt(s.un,s.q))}</td><td>${esc(dia(s.em).split('-').reverse().join('/'))} ${esc(hm(s.em))}</td><td>${m.sai?'−'+n(m.sai):'—'}</td><td>${m.ent?'+'+n(m.ent):'—'}</td><td><b>${n(esp)}</b></td></tr>`; }).join('');
    const hist=C.hist.slice(0,30).map(h=>{ const df=(h.linhas||[]).filter(l=>l.dif);
      return `<details class="pcnt-hd"><summary><b>${esc(dia(h.em).split('-').reverse().join('/'))} ${esc(hm(h.em))}</b> · ${esc({inicial:'Inicial',turno:'Do turno',completa:'Completa'}[h.tipo]||h.tipo)} · ${esc(h.quem||'')} · ${(h.linhas||[]).length} itens · ${df.length?`<span class="pcnt-dd">${df.length} com diferença</span>`:'<span class="pcnt-okk">tudo bateu</span>'}</summary>
        <table class="pcnt-t"><thead><tr><th class="l">Item</th><th>Esperado</th><th>Contado</th><th>Diferença</th><th class="l">Motivo</th></tr></thead><tbody>${(h.linhas||[]).map(l=>`<tr class="${l.dif?'dif':''}"><td class="l"><b>${esc(l.c)}</b> ${esc(l.d)}</td><td>${l.esp==null?'—':n(l.esp)}</td><td>${n(l.cont)} ${esc(unTxt(l.un,l.cont))}</td><td>${l.dif==null?'1ª':l.dif?(l.dif>0?'+':'')+n(l.dif):'✓'}</td><td class="l">${esc(l.mot||'')}</td></tr>`).join('')}</tbody></table></details>`; }).join('');
    const movs=C.mov.slice().sort((a,b)=>String(b.em).localeCompare(String(a.em))).slice(0,15).map(m=>`<li>${esc(dia(m.em).split('-').reverse().slice(0,2).join('/'))} ${esc(hm(m.em))} · <b>${esc(m.c)}</b> +${n(m.q)} ${esc(unTxt(m.un,m.q))} · ${esc(m.quem||'')}</li>`).join('');
    return `<section class="card pcnt-est"><div class="pcnt-eh"><div><h2>Estoque da área de separação</h2><p>Saldo da última contagem de cada item, menos o que a separação entregou, mais os paletes abertos. ${pendente()?'<b class="pcnt-dd">Contagem de hoje ainda não feita.</b>':'<span class="pcnt-okk">Contagem de hoje feita.</span>'}</p></div></div>
      ${cs.length?`<table class="pcnt-t"><thead><tr><th class="l">Item</th><th>Contado</th><th>Quando</th><th>Saiu depois</th><th>Palete aberto</th><th>Esperado agora</th></tr></thead><tbody>${rows}</tbody></table>`:'<div class="empty">A separação ainda não fez a contagem inicial no tablet.</div>'}
      <h3>Contagens</h3>${hist||'<div class="empty">Nenhuma contagem ainda.</div>'}
      ${movs?`<h3>Paletes abertos</h3><ul class="pcnt-hl">${movs}</ul>`:''}</section>`; }
  P.registrarModulo({ id:'sepcont', nome:'Estoque da separação', ic:'caixa', telas:{ bdsepcont:{nome:'Estoque da separação',mob:'Estoque sep.',render:vEst} }, iniciar });

  document.head.insertAdjacentHTML('beforeend',`<style id="pcnt-css">
  .pcnt{flex:1;overflow:auto;padding:18px 24px;display:flex;flex-direction:column;gap:14px;min-height:0}
  .pcnt-h{display:flex;justify-content:space-between;align-items:flex-start;gap:16px}.pcnt-k{font-size:12px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:#1f5f99}.pcnt-h h2{margin:2px 0 0;font-size:26px;font-weight:800;color:#14344a}.pcnt-h p{margin:4px 0 0;font-size:15px;color:#4f616b}
  .pcnt-x{min-height:48px;padding:0 18px;border-radius:12px;border:2px solid #c3ced5;background:#fff;color:#14344a;font:inherit;font-size:15px;font-weight:700;cursor:pointer;white-space:nowrap}
  .pcnt-op{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}
  .pcnt-o{position:relative;text-align:left;border:2px solid #dbe3e8;border-radius:16px;background:#fff;padding:18px 18px 16px;display:flex;flex-direction:column;gap:6px;cursor:pointer;font:inherit;color:#1b2b34;min-height:118px}
  .pcnt-o b{font-size:20px;color:#14344a}.pcnt-o span{font-size:14px;color:#4f616b}.pcnt-o em{font-style:normal;font-size:12px;font-weight:800;color:#1f6b4b;text-transform:uppercase;letter-spacing:.4px;margin-top:auto}
  .pcnt-o.rec{border-color:#2f7a5a;background:#f1f9f4}.pcnt-o.pal{border-style:dashed}.pcnt-o.pal b{color:#7a4b00}
  .pcnt-hh{margin:8px 0 0;font-size:12px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:#4f616b}.pcnt-hl{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px;font-size:14px;color:#4f616b}.pcnt-hl li{background:#fff;border-radius:10px;padding:9px 14px}.pcnt-hl b{color:#14344a}
  .pcnt-dd{color:#a8483f;font-weight:700}.pcnt-okk{color:#1f6b4b;font-weight:700}
  .pcnt-quem{display:flex;align-items:center;gap:10px}.pcnt-quem span{font-size:14px;font-weight:700;color:#4f616b}.pcnt-quem input{height:46px;border:2px solid #c3ced5;border-radius:999px;padding:0 16px;font:inherit;font-size:15px;width:220px}
  .pcnt-ls{display:flex;flex-direction:column;gap:8px}
  .pcnt-l{display:grid;grid-template-columns:1fr 190px;gap:8px 16px;align-items:center;background:#fff;border:2px solid #e3e9ed;border-radius:14px;padding:10px 16px}
  .pcnt-l.ok{border-color:#a9d9bf;background:#f1f9f4}.pcnt-l.dif{border-color:#e2a59f;background:#fdf3f2}
  .pcnt-id{display:flex;flex-direction:column;gap:2px;min-width:0}.pcnt-id b{font-size:17px;color:#14344a}.pcnt-id span{font-size:14px;color:#4f616b}.pcnt-id small{font-size:12.5px;color:#1f5f99;font-weight:700}.pcnt-id em{font-style:normal;font-size:11px;font-weight:800;color:#7a4b00;text-transform:uppercase}
  .pcnt-in{display:flex;align-items:center;gap:8px;justify-self:end}.pcnt-in input{width:110px;height:54px;border:2px solid #9fb0ba;border-radius:12px;font:inherit;font-size:24px;font-weight:800;text-align:center;color:#14344a}.pcnt-in input[readonly]{border-color:transparent;background:transparent}.pcnt-in span{font-size:14px;color:#4f616b;width:62px}
  .pcnt-cf{grid-column:1/-1;display:flex;justify-content:flex-end;align-items:center;gap:14px;font-size:14px;color:#4f616b}.pcnt-cf b{color:#14344a}.pcnt-d{font-size:20px}.pcnt-d.mais{color:#1f5f99}.pcnt-d.menos{color:#a8483f}.pcnt-d.zero{color:#1f6b4b}.pcnt-pri{font-weight:700;color:#7a4b00}
  .pcnt-mot{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px}.pcnt-mot button{min-height:42px;padding:0 14px;border-radius:999px;border:2px solid #e2a59f;background:#fff;color:#8e332c;font:inherit;font-size:14px;font-weight:700;cursor:pointer}.pcnt-mot button[aria-pressed="true"]{background:#8e332c;border-color:#8e332c;color:#fff}.pcnt-mot .rec{border-color:#9fb0ba;color:#14344a;margin-left:auto}
  .pcnt-add input,.pcnt-pj input[type=search]{width:100%;height:48px;border:2px solid #c3ced5;border-radius:12px;padding:0 14px;font:inherit;font-size:15px;box-sizing:border-box}
  .pcnt-res,.pcnt-pl{display:flex;flex-direction:column;gap:6px;margin-top:8px}.pcnt-res button,.pcnt-pi{text-align:left;min-height:46px;border:2px solid #dbe3e8;background:#fff;border-radius:12px;font:inherit;font-size:15px;padding:8px 14px;cursor:pointer;color:#1b2b34}.pcnt-pi.on{border-color:#14344a;background:#eef2f5}.pcnt-nd{font-size:13.5px;color:#6b7c85}
  .pcnt-pq{display:flex;flex-direction:column;gap:8px;margin-top:12px}.pcnt-pq span{font-size:15px;font-weight:700;color:#14344a}.pcnt-pq input{height:54px;border:2px solid #9fb0ba;border-radius:12px;font:inherit;font-size:24px;font-weight:800;text-align:center}
  .pcnt-acts{display:flex;gap:10px;justify-content:flex-end;padding-bottom:6px}.pcnt-vz{border:2px dashed #b9c6ce;border-radius:14px;padding:24px;text-align:center;color:#4f616b;font-size:15px}
  .psep-cnt-b{height:48px;border-radius:12px;border:0;background:rgba(255,255,255,.14);color:#fff;font:inherit;font-size:14px;font-weight:700;padding:0 14px;cursor:pointer;white-space:nowrap}.psep-cnt-b.pend{background:#e0a000;color:#14344a;animation:psepPisca 1.4s infinite}
  .pcnt-est h2{margin:0}.pcnt-est h3{margin:18px 0 8px;font-size:13px;text-transform:uppercase;letter-spacing:.5px;color:#4f616b}
  .pcnt-t{width:100%;border-collapse:collapse;font-size:13.5px;font-variant-numeric:tabular-nums}.pcnt-t th,.pcnt-t td{padding:7px 10px;border-bottom:1px solid #e3e9ed;text-align:right}.pcnt-t .l{text-align:left}.pcnt-t th{font-size:11.5px;text-transform:uppercase;color:#4f616b}.pcnt-t tr.dif td{background:#fdf3f2}
  .pcnt-hd{background:#fff;border:1px solid #e3e9ed;border-radius:10px;padding:8px 12px;margin-bottom:6px}.pcnt-hd summary{cursor:pointer;font-size:14px}
  @media (max-width:820px){ .pcnt-l{grid-template-columns:1fr} .pcnt-in{justify-self:start} }
  </style>`);
})();
