/* Painel Colafix · modulos/rh-lgpd.js (02/12/2026) — Privacidade (LGPD) dentro do RH.
   Pedido: "faça uma revisão completa e ajuste tudo" (LGPD).
   1) Prazo de guarda: apaga sozinho, uma vez por dia, quando alguém do RH (ou a dona) abre o RH:
      - ficha do candidato que NÃO virou admissão: depois de "fichaNaoUsadaDias" (180) dias, com as fotos e o convite;
      - ficha do candidato que JÁ virou admissão (os dados foram para o cadastro): depois de "fichaUsadaDias" (90) dias;
      - convite (link da ficha/entrevista) vencido e não usado: depois de "convDias" (30) dias do vencimento;
      - envio de atestado pelo link já registrado ou recusado (o atestado fica no cadastro da pessoa): depois de "atestDias" (90) dias;
      - registro de quem abriu dados do RH (rhlog): depois de "logDias" (365) dias (só a dona apaga).
      Os prazos ficam em rh/dados/lgpd e o RH pode mudar na tela Privacidade (LGPD).
   2) Registro de acesso: RHLgpd.viu(P,{tipo,alvo,alvoNome,tela}) grava em rhlog quem abriu a ficha de um funcionário,
      a ficha de um candidato ou o arquivo de um atestado (no máximo 1 vez a cada 10 min por pessoa e assunto). Só a dona lê.
   3) Pedido do titular: busca por CPF em funcionários, terceirizados, fichas de candidatos e atestados enviados pelo link,
      mostra onde a pessoa aparece e baixa um arquivo com os dados (para entregar à pessoa). Também fica no registro. */
(function(){
  const PAD={fichaNaoUsadaDias:180,fichaUsadaDias:90,convDias:30,atestDias:90,logDias:365};
  const C={funcs:'rh/dados/funcionarios',terc:'rh/dados/terceiros',fcand:'rh/dados/fichascand',fcarq:'rh/dados/fichascandarq',conv:'rh/dados/convites'};
  const L={cfg:null,lido:false,sub:false,limpando:false,ultTent:0,visto:{},cpf:'',res:null,busc:false,log:null,logSub:false,salv:false,msg:''};
  const dig=s=>String(s||'').replace(/\D/g,'');
  const fCPF=c=>{ c=dig(c); return c.length===11?c.slice(0,3)+'.'+c.slice(3,6)+'.'+c.slice(6,9)+'-'+c.slice(9):c; };
  const dias=n=>Date.now()-n*864e5;
  const ms=iso=>{ const t=new Date(iso||0).getTime(); return isNaN(t)?0:t; };
  const cfg=()=>Object.assign({},PAD,(L.cfg&&L.cfg.prazos)||{});
  const brDH=iso=>{ try{ const d=new Date(iso); return d.toLocaleDateString('pt-BR')+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); }catch(e){ return ''; } };
  function assina(P){ if(L.sub||!P.db()) return; L.sub=true;
    P.inscrever('rh-lgpd',()=>P.db().doc('rh/dados/lgpd'),g=>{ L.cfg=g&&g.exists?g.data()||{}:{}; L.lido=true; P.rerender(); }); }
  function assinaLog(P){ if(L.logSub||!P.dono()) return; L.logSub=true;
    P.inscrever('rh-lgpd-log',()=>P.db().collection('rhlog').orderBy('em','desc').limit(300),s=>{ L.log=s.docs.map(d=>Object.assign({_id:d.id},d.data())); P.rerender(); }); }
  const eu=P=>(P.S.uid&&P.S.nomes&&P.S.nomes[P.S.uid])||'';
  /* ---------- 2) registro de acesso ---------- */
  function viu(P,o){ try{ if(!P||!P.db()||!o||!o.alvo||!P.S.uid) return; const k=o.tipo+'|'+o.alvo, ag=Date.now(); if(L.visto[k]&&ag-L.visto[k]<10*60000) return; L.visto[k]=ag;
      P.db().collection('rhlog').add({em:new Date().toISOString(),uid:P.S.uid,nome:eu(P).slice(0,80),tipo:o.tipo,alvo:String(o.alvo).slice(0,80),alvoNome:String(o.alvoNome||'').slice(0,80),tela:String(o.tela||P.S.view||'').slice(0,40)}).catch(e=>console.warn('[LGPD] registro',e&&e.code));
      agenda(P); }catch(e){} }
  /* ---------- 1) prazo de guarda ---------- */
  function agenda(P){ if(L.limpando||Date.now()-L.ultTent<60*60000) return; L.ultTent=Date.now(); assina(P); setTimeout(()=>{ if(!L.lido) return; const u=ms((L.cfg||{}).ultLimpeza); if(Date.now()-u>20*3600000) limpa(P,false); },8000); }
  async function apagaFicha(db,id,comConv){ const sn=await db.collection(C.fcarq).where('c','==',id).limit(40).get(); for(const d of sn.docs) await db.doc(C.fcarq+'/'+d.id).delete();
    await db.doc(C.fcand+'/'+id).delete(); if(comConv){ try{ await db.doc(C.conv+'/'+id).delete(); }catch(e){} } }
  async function limpa(P,manual){ if(L.limpando) return null; const db=P.db(); if(!db) return null; L.limpando=true; const z=cfg(), r={fichas:0,conv:0,atest:0,log:0,erros:0};
    try{
      const fs=await db.collection(C.fcand).limit(1000).get(), fids=new Set(fs.docs.map(d=>d.id));
      for(const d of fs.docs){ const f=d.data(); try{
          if(f.usada&&ms(f.usadaEm||f.em)&&ms(f.usadaEm||f.em)<dias(z.fichaUsadaDias)){ await apagaFicha(db,d.id,false); r.fichas++; }
          else if(!f.usada&&ms(f.em)&&ms(f.em)<dias(z.fichaNaoUsadaDias)){ await apagaFicha(db,d.id,true); r.fichas++; } }catch(e){ r.erros++; } }
      const cs=await db.collection(C.conv).limit(1000).get();
      for(const d of cs.docs){ const v=d.data(); try{ if(!v.usado&&+v.ateMs&&+v.ateMs<dias(z.convDias)&&!fids.has(d.id)){ await db.doc(C.conv+'/'+d.id).delete(); r.conv++; } }catch(e){ r.erros++; } }
      const as=await db.collection('rhatestrec').limit(1000).get();
      for(const d of as.docs){ const a=d.data(); try{ if((a.st==='registrado'||a.st==='recusado')&&ms(a.regEm)&&ms(a.regEm)<dias(z.atestDias)){
            for(let i=0;i<Math.max(1,+a.n||1);i++){ try{ await db.doc('rhatestarq/'+d.id+'-'+i).delete(); }catch(e){} } await db.doc('rhatestrec/'+d.id).delete(); r.atest++; } }catch(e){ r.erros++; } }
      if(P.dono()){ const ls=await db.collection('rhlog').where('em','<',new Date(dias(z.logDias)).toISOString()).limit(500).get(); for(const d of ls.docs){ try{ await db.doc('rhlog/'+d.id).delete(); r.log++; }catch(e){ r.erros++; } } }
      const em=new Date().toISOString(); await db.doc('rh/dados/lgpd').set({ultLimpeza:em,ultRes:Object.assign({em,por:eu(P),manual:!!manual},r)},{merge:true});
      if(manual) P.toast('Limpeza feita: '+r.fichas+' ficha(s), '+r.conv+' convite(s), '+r.atest+' envio(s) de atestado'+(P.dono()?', '+r.log+' registro(s) antigo(s)':'')+'.');
    }catch(e){ console.warn('[LGPD] limpeza',e); if(manual) P.erro?P.erro(e):P.toast('Não consegui fazer a limpeza.'); }
    finally{ L.limpando=false; P.rerender(); } return r; }
  /* ---------- 3) pedido do titular (busca por CPF) ---------- */
  async function busca(P,cpf){ const c=dig(cpf); if(c.length!==11){ L.msg='Digite os 11 números do CPF.'; P.render(); return; } L.msg=''; L.busc=true; L.res=null; P.render(); const db=P.db(), out=[];
    const pega=async(col,nome,filtro)=>{ try{ const s=await db.collection(col).limit(2000).get(); s.docs.forEach(d=>{ const x=d.data(); if(filtro(x)) out.push({fonte:nome,col,id:d.id,dado:x}); }); }catch(e){ out.push({fonte:nome,erro:(e&&e.code)||'erro'}); } };
    await pega(C.funcs,'Funcionários',x=>dig(x.cpf)===c); await pega(C.terc,'Terceirizados',x=>dig(x.cpf)===c);
    await pega(C.fcand,'Fichas de candidato (pelo celular)',x=>dig(x.cpf)===c); await pega('rhatestrec','Atestados enviados pelo link',x=>dig(x.cpf)===c);
    L.res={cpf:c,xs:out}; L.busc=false; const nm=(out.find(o=>o.dado&&o.dado.nome)||{dado:{}}).dado.nome||'';
    viu(P,{tipo:'cpf',alvo:fCPF(c),alvoNome:nm,tela:'rhlgpd'}); P.render(); }
  function exporta(P){ const R=L.res; if(!R) return; const limpa=o=>{ const x={}; Object.keys(o||{}).forEach(k=>{ const v=o[k]; if(typeof v==='string'&&v.length>2000) x[k]='(arquivo guardado no painel, '+Math.round(v.length*0.75/1024)+' KB)'; else x[k]=v; }); return x; };
    const doc={titular:{cpf:fCPF(R.cpf)},geradoEm:new Date().toISOString(),geradoPor:eu(P),empresa:'Colafix',onde:R.xs.filter(o=>o.dado).map(o=>({fonte:o.fonte,dados:limpa(o.dado)})),
      observacao:'Dados encontrados no Painel Colafix (RH). Arquivos de documentos (fotos/PDF) estão indicados pelo tamanho; podem ser entregues à parte.'};
    const b=new Blob([JSON.stringify(doc,null,2)],{type:'application/json'}), a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download='dados-titular-'+R.cpf.slice(0,3)+'xxx.json'; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },500);
    viu(P,{tipo:'export',alvo:fCPF(R.cpf),alvoNome:((R.xs.find(o=>o.dado&&o.dado.nome)||{dado:{}}).dado.nome)||'',tela:'rhlgpd'}); P.toast('Arquivo baixado. Entregue só ao próprio titular.'); }
  /* ---------- tela ---------- */
  function render(ctx){ const P=ctx.P, esc=ctx.esc||P.esc, topo=ctx.topo||((t,s)=>`<div class="head"><div><h1>${t}</h1><div class="sub">${s}</div></div></div>`); assina(P); assinaLog(P); agenda(P);
    if(!L.lido) return topo('Privacidade (LGPD)','Carregando…','','RH · PRIVACIDADE');
    const z=cfg(), u=(L.cfg||{}).ultRes, pode=!(P.soVer&&P.soVer())||P.viewOk('rhfunc');
    const inp=(k,t,s)=>`<label class="lg-f"><span>${t}</span><span class="lg-n"><input type="number" min="7" max="3650" step="1" id="lg-${k}" value="${esc(z[k])}"${pode?'':' disabled'}> dias</span><small>${s}</small></label>`;
    const R=L.res, achou=R?R.xs.filter(o=>o.dado):[];
    const resH=R?(achou.length?`<ul class="lg-res">${achou.map(o=>`<li><b>${esc(o.fonte)}</b><span>${esc(o.dado.nome||'(sem nome)')}${o.dado.status?' · '+esc(o.dado.status):''}${o.dado.st?' · '+esc(o.dado.st):''}${o.dado.em?' · desde '+esc(String(o.dado.em).slice(0,10).split('-').reverse().join('/')):''}</span></li>`).join('')}</ul>
        <div class="lg-ac"><button type="button" class="btn" data-act="lg-exp">Baixar os dados desta pessoa (arquivo)</button></div>
        <p class="lg-d">Para <b>corrigir</b>, abra o cadastro no RH. Para <b>apagar</b>: ficha de candidato e atestado pelo link podem ser apagados no RH; o cadastro de funcionário e os documentos trabalhistas têm prazo legal de guarda, então converse com o jurídico/contador antes de apagar.</p>`
        :`<p class="lg-d">Nada encontrado com o CPF ${esc(fCPF(R.cpf))} no RH do painel.</p>`)+(R.xs.some(o=>o.erro)?`<p class="lg-w">Não consegui olhar: ${esc(R.xs.filter(o=>o.erro).map(o=>o.fonte).join(', '))}.</p>`:''):'';
    const logH=P.dono()?`<section class="card lg-c"><h2>Quem abriu dados do RH</h2><p class="lg-d">Cada vez que alguém abre a ficha de um funcionário, a ficha de um candidato, o arquivo de um atestado ou busca um CPF aqui, fica registrado. Só você (a dona) vê esta lista.</p>
        ${L.log?(L.log.length?`<div class="lg-tw"><table class="lg-t"><thead><tr><th>Quando</th><th>Quem</th><th>O quê</th><th>De quem</th></tr></thead><tbody>${L.log.slice(0,200).map(x=>`<tr><td>${esc(brDH(x.em))}</td><td>${esc(x.nome||x.uid)}</td><td>${esc({func:'Ficha do funcionário',ficha:'Ficha do candidato',atest:'Arquivo de atestado',cpf:'Busca por CPF',export:'Baixou os dados'}[x.tipo]||x.tipo)}</td><td>${esc(x.alvoNome||x.alvo)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="lg-d">Nenhum acesso registrado ainda.</p>'):'<p class="lg-d">Carregando…</p>'}</section>`:'';
    return topo('Privacidade (LGPD)','Prazo de guarda dos dados pessoais, pedido de um titular e registro de quem abriu dados do RH.','','RH · PRIVACIDADE')+`
      <section class="card lg-c"><h2>Prazo de guarda</h2><p class="lg-d">O painel apaga sozinho, uma vez por dia, o que passou do prazo. Documentos trabalhistas do cadastro (contratos, atestados registrados, fichas de EPI) <b>não</b> entram aqui: eles têm prazo legal.</p>
        <div class="lg-g">${inp('fichaNaoUsadaDias','Ficha de candidato não contratado','Ficha que chegou pelo celular e não virou admissão (com as fotos dos documentos).')}${inp('fichaUsadaDias','Ficha de candidato já admitido','Cópia da ficha depois que os dados foram para o cadastro.')}${inp('convDias','Link vencido e não usado','Depois do vencimento do link da ficha ou da entrevista.')}${inp('atestDias','Envio de atestado pelo link','Depois de registrado ou recusado (o atestado fica no cadastro da pessoa).')}${P.dono()?inp('logDias','Registro de quem abriu dados','Lista de acessos (só a dona vê).'):''}</div>
        <div class="lg-ac">${pode?`<button type="button" class="btn sec" data-act="lg-salv">Salvar prazos</button><button type="button" class="btn" data-act="lg-limpa"${L.limpando?' disabled':''}>${L.limpando?'Limpando…':'Limpar agora'}</button>`:''}</div>
        <p class="lg-d">${u?'Última limpeza: '+esc(brDH(u.em))+(u.por?' ('+esc(u.por)+')':'')+' · '+(u.fichas||0)+' ficha(s), '+(u.conv||0)+' link(s), '+(u.atest||0)+' atestado(s) pelo link'+(u.log?', '+u.log+' registro(s)':'')+(u.erros?' · '+u.erros+' com erro':''):'Ainda não houve limpeza.'}</p></section>
      <section class="card lg-c"><h2>Pedido de um titular</h2><p class="lg-d">A pessoa tem direito de saber quais dados a empresa tem dela, pedir correção e, quando a lei permite, pedir para apagar. Digite o CPF para ver onde ela aparece no RH do painel.</p>
        <div class="lg-ac"><input type="text" id="lg-cpf" class="txt" inputmode="numeric" maxlength="14" placeholder="000.000.000-00" value="${esc(L.cpf)}" aria-label="CPF do titular"><button type="button" class="btn" data-act="lg-busca"${L.busc?' disabled':''}>${L.busc?'Procurando…':'Procurar'}</button></div>
        ${L.msg?`<p class="lg-w" role="alert">${esc(L.msg)}</p>`:''}${resH}</section>
      ${logH}
      <section class="card lg-c"><h2>O que é com a empresa (não é do painel)</h2><ul class="lg-l">
        <li><b>Aviso de privacidade</b> para funcionários, candidatos, motoristas e representantes: que dados, para quê e por quanto tempo.</li>
        <li><b>Encarregado</b> (pessoa responsável pela LGPD) e o registro do que é coletado e com qual base legal.</li>
        <li><b>Vazamento:</b> comunicar a ANPD e as pessoas afetadas em até 3 dias úteis (Resolução CD/ANPD nº 15/2024).</li>
        <li>Validar estes prazos com o jurídico ou o contador.</li></ul></section>`; }
  document.addEventListener('click',async ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act^="lg-"]'); if(!b) return; const P=window.Painel; if(!P) return; const a=b.dataset.act;
    if(a==='lg-salv'){ const z={}; let ruim=''; Object.keys(PAD).forEach(k=>{ const i=document.getElementById('lg-'+k); if(!i) return; const v=Math.round(+i.value); if(!(v>=7&&v<=3650)) ruim='Use de 7 a 3650 dias.'; z[k]=v; });
      if(ruim) return P.toast(ruim); try{ await P.db().doc('rh/dados/lgpd').set({prazos:Object.assign({},cfg(),z),prazosEm:new Date().toISOString(),prazosPor:eu(P)},{merge:true}); P.toast('Prazos salvos.'); }catch(e){ P.erro?P.erro(e):P.toast('Não consegui salvar.'); } return; }
    if(a==='lg-limpa'){ if(!confirm('Apagar agora o que passou do prazo? Isso não tem volta.')) return; await limpa(P,true); return; }
    if(a==='lg-busca'){ const i=document.getElementById('lg-cpf'); L.cpf=i?i.value:''; await busca(P,L.cpf); return; }
    if(a==='lg-exp'){ exporta(P); return; } });
  document.addEventListener('keydown',ev=>{ if(ev.key==='Enter'&&ev.target&&ev.target.id==='lg-cpf'){ ev.preventDefault(); const b=document.querySelector('[data-act="lg-busca"]'); if(b) b.click(); } });
  document.head.insertAdjacentHTML('beforeend',`<style id="lg-css">
  .lg-c h2{font-size:17px;margin:0 0 4px}.lg-d{color:var(--muted);font-size:13.5px;margin:4px 0 10px;max-width:80ch}.lg-w{color:#8f1d19;font-size:13.5px;font-weight:600}
  .lg-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;margin:8px 0}.lg-f{display:flex;flex-direction:column;gap:3px;border:1px solid var(--line);border-radius:12px;padding:10px 12px}.lg-f span:first-child{font-weight:700;font-size:14px}.lg-f small{color:var(--muted);font-size:12px}
  .lg-n input{width:90px;font:inherit;font-size:16px;font-weight:700;padding:4px 8px;border:1px solid var(--line);border-radius:8px;margin-right:4px}
  .lg-ac{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0}.lg-ac .txt{max-width:220px}
  .lg-res{list-style:none;padding:0;margin:8px 0;display:flex;flex-direction:column;gap:6px}.lg-res li{display:flex;flex-direction:column;border:1px solid var(--line);border-radius:10px;padding:8px 12px}.lg-res li span{color:var(--muted);font-size:13px}
  .lg-tw{overflow:auto;max-height:420px}.lg-t{width:100%;border-collapse:collapse;font-size:13px}.lg-t th{text-align:left;background:color-mix(in srgb,var(--line) 50%,transparent);padding:6px 8px;position:sticky;top:0}.lg-t td{padding:6px 8px;border-bottom:1px solid var(--line)}
  .lg-l{margin:6px 0 0;padding-left:18px;font-size:13.5px;display:flex;flex-direction:column;gap:4px}</style>`);
  window.RHLgpd={render,viu,limpa,_L:L};
})();
