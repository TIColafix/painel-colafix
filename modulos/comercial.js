/* Comercial · Previsão de venda (01/12/2026). Pedido: "um login / módulo específico para o comercial … trazer o módulo previsão de
   venda e criar uma sugestão para o próximo mês baseada nos meses anteriores e até nos anos anteriores; a analista comercial vê e o
   gestor comercial aprova"; depois de aprovada "vai para a analista comercial colocar no sistema"; por item com totais por família;
   o histórico dos anos anteriores sai do Focco (importar).
   Cargos prontos: "Analista comercial" (perfil comercial) e "Gestor comercial" (perfil comgestor, aprova). A administradora faz tudo.
   Dados:
     comercial/hist            { l:{cód:{'AAAA-MM':qtd}}, d:{cód:descrição}, imp:[{em,por,arq,itens,meses}] }  vendas por mês vindas do Focco
     comercial/prev-AAAA-MM    { cp, st:'rascunho'|'enviada'|'devolvida'|'aprovada'|'lancada', itens:{cód:{s (sugestão), v (previsão), o (obs)}},
                                 hist:[{em,por,t}], enviada, aprovada, devolvida{mot}, lancada }
   Vendido de cada mês: o histórico importado; sem ele, o NFS do Extrato que o painel já tem (pcpbase/vendas.mensal[cód][mês][1]).
   Sugestão (explicada na tela): média dos 3 últimos meses fechados × índice do mês (como o mês-alvo vendeu, nos anos anteriores, em
   relação aos mesmos 3 meses antes dele; entre 0,5 e 2). Sem venda recente e com o mesmo mês do ano passado: a média desse mês nos anos.
   Lê só ao abrir a tela: pcpbase/itens, prev e vendas (3 documentos) + comercial/hist + comercial/prev-<mês>. Regra geral do banco. */
(function(){ const P=window.Painel; if(!P) return;
  const esc=P.esc, N=v=>+v||0, MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'], MESL=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  const O={ b:{}, ok:{}, hist:null, histOk:false, prev:{}, cp:'', q:'', fam:'', so:'', ab:{}, lig:false, ed:{}, imp:null, aba:'prev' };
  const fN=v=>Math.round(N(v)).toLocaleString('pt-BR'), fT=v=>(N(v)/1000).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1});
  const mC=m=>MES[+m.slice(5,7)-1]+'/'+m.slice(2,4), mL=m=>MESL[+m.slice(5,7)-1]+' de '+m.slice(0,4);
  const addM=(m,k)=>{ let y=+m.slice(0,4), mo=+m.slice(5,7)-1+k; y+=Math.floor(mo/12); mo=((mo%12)+12)%12; return y+'-'+String(mo+1).padStart(2,'0'); };
  const hojeM=()=>P.hojeStr().slice(0,7), eu=()=>{ try{ return P.nomeDe(P.S.uid)||(P.S.user&&P.S.user.nome)||''; }catch(e){ return ''; } };
  const perfil=()=>{ try{ const A=P.S.acs; return A&&A.doc?A.doc.perfil||'':''; }catch(e){ return ''; } };
  const gestor=()=>P.dono()||perfil()==='comgestor', analista=()=>P.dono()||perfil()==='comercial'||perfil()==='comgestor';
  const kgDe=d=>{ const m=String(d||'').match(/(\d+(?:[.,]\d+)?)\s*(?:X\s*\d+(?:[.,]\d+)?\s*)?KG\b/i); return m?+m[1].replace(',','.'):0; };
  try{ P.registrarPerfil('comercial',{nome:'Analista comercial',mods:['comercial'],pos:6,desc:'Monta a previsão de venda do mês (com a sugestão pelo histórico), manda para o gestor comercial aprovar e, aprovada, lança no Focco.'});
       P.registrarPerfil('comgestor',{nome:'Gestor comercial',mods:['comercial'],pos:7,desc:'Vê a previsão de venda que a analista montou, ajusta se precisar e aprova (ou devolve com o motivo).'}); }catch(e){}

  function liga(){ if(O.lig) return; O.lig=true;
    /* a base do Focco é a mesma da Análise PCP (pcpbase: meta, itens, perfil, vendas, prev), lida uma vez só */
    if(P.anl){ P.anl.assinar(); O.b=P.anl.base(); } else ['itens','prev','vendas'].forEach(k=>P.inscrever('com-'+k,()=>P.db().doc('pcpbase/'+k),s=>{ O.b[k]=s&&s.exists?s.data():null; O.ok[k]=true; O._c=null; P.rerender(); }));
    P.inscrever('com-hist',()=>P.db().doc('comercial/hist'),s=>{ O.hist=s&&s.exists?s.data():null; O.histOk=true; O._c=null; P.rerender(); }); }
  const ligaPrev=cp=>{ if(O.prev[cp]!==undefined) return; O.prev[cp]=null; P.inscrever('com-prev-'+cp,()=>P.db().doc('comercial/prev-'+cp),s=>{ O.prev[cp]=s&&s.exists?s.data():{cp,st:'',itens:{}}; O._c=null; P.rerender(); }); };
  const alvo=()=>O.cp||addM(hojeM(),1);
  const baseOk=()=>{ if(P.anl){ const L=P.anl.lidos(); O.b=P.anl.base(); return ['itens','prev','vendas'].every(k=>L[k]); } return O.ok.vendas&&O.ok.prev&&O.ok.itens; };
  const baseToda=()=>!P.anl||P.anl.docs().every(k=>P.anl.lidos()[k]);

  /* ---------- vendido por mês ---------- */
  function vend(c,m){ const H=O.hist&&O.hist.l&&O.hist.l[c]; if(H&&H[m]!=null) return N(H[m]); const V=((O.b.vendas||{}).mensal||{})[c]; return V&&V[m]?N(V[m][1]):null; }
  function temMes(m){ const H=O.hist&&O.hist.l; if(H) for(const c in H) if(H[c][m]!=null) return true; const V=(O.b.vendas||{}).mensal||{}; for(const c in V) if(V[c][m]) return true; return false; }
  const descDe=c=>{ const it=((O.b.itens||{}).l||{})[c]; return (it&&it.d)||(O.hist&&O.hist.d&&O.hist.d[c])||''; };
  const ehInt=(c,d)=>/^M\d/i.test(c)||/ENSACAD|PREMIX/i.test(d);

  /* ---------- sugestão ---------- */
  function calc(cp){ const k=cp+'|'+(O.b.vendas?((O.b.vendas.em||'')+(O.b.vendas.ate||'')):0)+'|'+JSON.stringify(((O.b.prev||{}).mesEm)||{})+'|'+(O.hist&&O.hist.em||'')+'|'+((O.b.prev||{}).em||''); if(O._c&&O._c.k===k) return O._c;
    const h=hojeM(), u3=[1,2,3].map(i=>addM(h,-i)).reverse(), anos=[1,2,3].map(a=>addM(cp,-12*a)).filter(temMes);
    const PM=((O.b.prev||{}).mes)||{}, prevAnt=PM[addM(cp,-1)]||PM[h]||{}, prevFoc=PM[cp]||null;
    const cods=new Set(); const add=c=>{ if(c) cods.add(c); };
    for(const c in (O.hist&&O.hist.l)||{}) add(c); const V=(O.b.vendas||{}).mensal||{}; for(const c in V) if(u3.concat(anos).some(m=>V[c][m]&&N(V[c][m][1])>0)) add(c);
    for(const c in prevAnt) add(c); if(prevFoc) for(const c in prevFoc) add(c);
    const xs=[...cods].map(c=>{ const d=descDe(c); if(ehInt(c,d)) return null;
      const v3=u3.map(m=>vend(c,m)), med=v3.filter(x=>x!=null).length?v3.reduce((a,x)=>a+N(x),0)/3:0;
      const mesmos=anos.map(m=>({m,v:vend(c,m)})).filter(z=>z.v!=null);
      const idxs=anos.map(m=>{ const ref=[1,2,3].map(i=>vend(c,addM(m,-(i+monthsBetween(u3[2],cp)-1)))); const rv=ref.filter(x=>x!=null); const mr=rv.length?rv.reduce((a,x)=>a+N(x),0)/rv.length:0; const vm=vend(c,m); return mr>0&&vm!=null?vm/mr:null; }).filter(x=>x!=null);
      let ind=idxs.length?idxs.reduce((a,x)=>a+x,0)/idxs.length:1; ind=Math.max(.5,Math.min(2,ind));
      let s=Math.round(med*ind), como=idxs.length?'média 3 meses × '+ind.toLocaleString('pt-BR',{maximumFractionDigits:2}):'média dos 3 últimos meses';
      if(!med&&mesmos.length){ s=Math.round(mesmos.reduce((a,z)=>a+N(z.v),0)/mesmos.length); como='média de '+mC(cp).slice(0,3)+' nos anos anteriores'; }
      if(!s&&!med&&!mesmos.some(z=>z.v>0)&&!N(prevAnt[c])&&!(prevFoc&&N(prevFoc[c]))) return null;
      const fam=P.famDe?P.famDe(d,c):'Outros';
      return {c,d,fam,famN:P.famNome?P.famNome(fam):fam,v3,med,mesmos,ind,s,como,pa:N(prevAnt[c]),pf:prevFoc?(prevFoc[c]!=null?N(prevFoc[c]):0):null,kg:kgDe(d)}; }).filter(Boolean);
    xs.sort((a,b)=>a.famN.localeCompare(b.famN,'pt-BR')||(b.med-a.med)||a.c.localeCompare(b.c));
    O._c={k,cp,u3,anos,xs,prevFoc:!!prevFoc}; return O._c; }
  function monthsBetween(a,b){ return (+b.slice(0,4)-+a.slice(0,4))*12+(+b.slice(5,7)-+a.slice(5,7)); }

  /* ---------- estado do mês ---------- */
  const ST={'':['Ainda não começada','info'],rascunho:['Em preparação','info'],enviada:['Esperando aprovação do gestor','warn'],devolvida:['Devolvida pelo gestor','crit'],aprovada:['Aprovada · lançar no Focco','ok'],lancada:['Lançada no Focco','ok']};
  const val=(D,r)=>{ const it=(D.itens||{})[r.c]; const e=O.ed[O.cp+'|'+r.c]; if(e!==undefined) return e; return it&&it.v!=null?N(it.v):null; };
  const podeEd=D=>{ const st=D.st||''; if(analista()&&['','rascunho','devolvida'].includes(st)) return true; if(gestor()&&st==='enviada') return true; return false; };
  async function grava(cp,patch,t){ const ref=P.db().doc('comercial/prev-'+cp), D=O.prev[cp]||{};
    const h=(D.hist||[]).slice(-60); if(t) h.push({em:new Date().toISOString(),por:eu(),t});
    await ref.set(Object.assign({cp,em:new Date().toISOString(),por:eu()},patch,t?{hist:h}:{}),{merge:true}); }
  let tGr=null;
  function salvaEd(cp){ clearTimeout(tGr); tGr=setTimeout(async()=>{ const D=O.prev[cp]||{}, it=Object.assign({},D.itens||{}); let n=0;
      for(const k in O.ed){ const [m,c]=k.split('|'); if(m!==cp) continue; const r=(calc(cp).xs.find(x=>x.c===c))||{}; it[c]=Object.assign({},it[c]||{},{v:O.ed[k],s:r.s!=null?r.s:(it[c]||{}).s}); n++; }
      if(!n) return; const st=D.st||''; try{ await grava(cp,{itens:it,st:st||'rascunho'},null); for(const k in O.ed) if(k.startsWith(cp+'|')) delete O.ed[k]; }catch(e){ P.erro(e); } },700); }

  /* ---------- tela ---------- */
  function vTela(){ liga(); const cp=alvo(); ligaPrev(cp);
    const topo=`<div class="head"><div><div class="eyebrow">COMERCIAL</div><h1>Previsão de venda</h1><div class="sub">Sugestão pelo histórico de vendas, ajuste da analista e aprovação do gestor comercial.</div></div></div>`;
    if(!(baseOk()&&O.histOk)) return topo+'<section class="card"><div class="empty">Carregando…</div></section>';
    return topo+faixa()+vPrev(cp); }

  function vPrev(cp){ const D=O.prev[cp]; if(D===null||D===undefined) return '<section class="card"><div class="empty">Carregando…</div></section>';
    const C=calc(cp), st=D.st||'', ed=podeEd(D), [stT,stC]=ST[st]||ST[''], q=O.q.trim().toLowerCase();
    const meses=[-1,0,1,2,3].map(k=>addM(hojeM(),k));
    const fams=[...new Set(C.xs.map(r=>r.famN))];
    const tot={s:0,v:0,pa:0,med:0,ano:0,vAno:0,nAno:0,t:0,n:0,alt:0}; C.xs.forEach(r=>{ const v=val(D,r); tot.s+=r.s; tot.v+=v!=null?v:0; tot.pa+=r.pa; tot.med+=r.med; if(r.mesmos[0]&&r.mesmos[0].m===C.anos[0]){ tot.ano+=N(r.mesmos[0].v); tot.vAno+=v!=null?v:0; tot.nAno++; } tot.t+=(v!=null?v:0)*r.kg; if(v!=null){ tot.n++; if(v!==r.s) tot.alt++; } });
    const anoT=C.anos[0]?mC(C.anos[0]):'';
    const pc=(a,b)=>b?Math.round((a/b-1)*100):null, sg=x=>x==null?'':(x>0?'+':'')+x+'%';
    const nums=P.ui.nums([{r:'Previsão de '+mC(cp),v:fN(tot.v)+' sc',s:fT(tot.t)+' t · '+tot.n+' de '+C.xs.length+' itens'},{r:'Sugestão do painel',v:fN(tot.s)+' sc',s:tot.alt?tot.alt+' item(ns) ajustado(s)':'sem ajustes'},
      {r:'Média dos 3 últimos meses',v:fN(tot.med)+' sc',s:C.u3.map(mC).join(' · ')},{r:anoT?mC(C.anos[0])+' (ano passado)':'Ano passado',v:anoT?fN(tot.ano)+' sc':'—',s:anoT?(tot.nAno?'previsão '+sg(pc(tot.vAno,tot.ano))+' nos '+tot.nAno+' item(ns) com histórico':'nenhum item com histórico'):'importe o histórico'}]);
    const barra=`<div class="cm2-bar"><label>Mês <select id="cm2-mes">${meses.map(m=>`<option value="${m}" ${m===cp?'selected':''}>${mL(m)}${m===addM(hojeM(),1)?' (próximo)':''}</option>`).join('')}</select></label>
      <input id="cm2-q" class="txt" placeholder="Procurar item…" value="${esc(O.q)}" autocomplete="off"><select id="cm2-fam"><option value="">Todas as famílias</option>${fams.map(f=>`<option ${O.fam===f?'selected':''}>${esc(f)}</option>`).join('')}</select>
      <select id="cm2-so"><option value="">Todos os itens</option><option value="alt" ${O.so==='alt'?'selected':''}>Só os ajustados</option><option value="vaz" ${O.so==='vaz'?'selected':''}>Só sem previsão</option></select>
      <span class="cm2-sp"></span><button class="btn sec" data-act="cm2-xls">Excel</button><button class="btn sec" data-act="cm2-pdf">PDF</button></div>`;
    const sit=`<div class="cm2-st ${stC}"><div><span class="cm2-stt">${esc(stT)}</span>${stInfo(D)}</div><div class="cm2-sta">${stAcoes(D,cp,C,tot)}</div></div>`;
    let corpo=''; fams.filter(f=>!O.fam||O.fam===f).forEach(f=>{ const rs=C.xs.filter(r=>r.famN===f).filter(r=>{ const v=val(D,r); if(O.so==='alt'&&!(v!=null&&v!==r.s)) return false; if(O.so==='vaz'&&v!=null) return false; return !q||(r.c+' '+r.d).toLowerCase().includes(q); });
      if(!rs.length) return; const tf={s:0,v:0,med:0,ano:0,nA:0}; rs.forEach(r=>{ const v=val(D,r); tf.s+=r.s; tf.v+=v!=null?v:0; tf.med+=r.med; if(r.mesmos[0]&&r.mesmos[0].m===C.anos[0]){ tf.ano+=N(r.mesmos[0].v); tf.nA++; } });
      corpo+=`<tr class="cm2-fh"><td colspan="3">${esc(f)} <small>${rs.length} itens</small></td><td class="n">${fN(tf.med)}</td><td class="n">${anoT&&tf.nA?fN(tf.ano):'—'}</td><td class="n">${fN(tf.s)}</td><td class="n"><b>${fN(tf.v)}</b></td><td class="n">${sg(pc(tf.v,tf.s))}</td><td></td></tr>`;
      corpo+=rs.map(r=>{ const v=val(D,r), it=(D.itens||{})[r.c]||{}, dif=v!=null&&r.s?pc(v,r.s):null;
        return `<tr data-b="${esc((r.c+' '+r.d).toLowerCase())}"><td><code>${esc(r.c)}</code></td><td class="cm2-d">${esc(r.d)}<small>${esc(r.como)}</small></td>
          <td class="cm2-v3">${r.v3.map((x,i)=>`<span title="${mC(C.u3[i])}">${x==null?'—':fN(x)}</span>`).join('')}</td><td class="n">${fN(r.med)}</td>
          <td class="n">${r.mesmos.length?r.mesmos.map((z,i)=>`<span${i?' class="cm2-an"':''} title="${mC(z.m)}">${fN(z.v)}</span>`).join(''):'—'}</td>
          <td class="n cm2-sg">${fN(r.s)}${ed?` <button class="lnk" data-act="cm2-usa" data-v="${esc(r.c)}" title="Usar a sugestão">usar</button>`:''}</td>
          <td class="n">${ed?`<input class="cm2-in" data-c="${esc(r.c)}" inputmode="numeric" value="${v==null?'':v}" placeholder="${fN(r.s)}">`:`<b>${v==null?'—':fN(v)}</b>`}${C.prevFoc&&r.pf!=null&&v!=null&&r.pf!==v&&['aprovada','lancada'].includes(st)?`<small class="cm2-foc">Focco: ${fN(r.pf)}</small>`:''}</td>
          <td class="n ${dif>15?'cm2-up':dif<-15?'cm2-dn':''}">${sg(dif)}</td>
          <td>${ed?`<input class="cm2-ob" data-c="${esc(r.c)}" value="${esc(it.o||'')}" placeholder="motivo do ajuste">`:esc(it.o||'')}</td></tr>`; }).join(''); });
    const tab=`<div class="cm2-tw"><table class="cm2-t cm2-prv"><thead><tr><th>Código</th><th>Produto</th><th>${C.u3.map(mC).join(' · ')}</th><th class="n">Média 3 m</th><th class="n">${anoT||'Ano passado'}</th><th class="n">Sugestão</th><th class="n">Previsão</th><th class="n">× sug.</th><th>Observação</th></tr></thead><tbody>${corpo||'<tr><td colspan="9" class="empty">Nenhum item com venda ou previsão.</td></tr>'}</tbody>
      <tfoot><tr><td colspan="3">Total</td><td class="n">${fN(tot.med)}</td><td class="n">${anoT?fN(tot.ano):''}</td><td class="n">${fN(tot.s)}</td><td class="n"><b>${fN(tot.v)}</b></td><td class="n">${sg(pc(tot.v,tot.s))}</td><td></td></tr></tfoot></table></div>`;
    const sem=!C.anos.length?P.ui.aviso({tom:'info',tit:'Sem histórico de '+mC(cp).slice(0,3)+' dos anos anteriores',txt:'A sugestão está usando só a média dos 3 últimos meses. Importe o faturamento dos anos anteriores em "Importar do Focco" para a sugestão considerar a época do ano.',bts:[`<button class="btn sec" data-go="comimp">Importar histórico</button>`]}):'';
    const como=`<details class="cm2-como"><summary>Como a sugestão é calculada</summary><p>Para cada item: <b>média do que vendeu nos 3 últimos meses fechados</b> (${C.u3.map(mC).join(', ')}) × <b>índice do mês</b>. O índice compara como ${MESL[+cp.slice(5,7)-1]} vendeu, nos anos anteriores${C.anos.length?' ('+C.anos.map(m=>m.slice(0,4)).join(', ')+')':''}, em relação aos 3 meses antes dele (fica entre 0,5 e 2). Sem venda recente, usa a média de ${MESL[+cp.slice(5,7)-1]} nos anos anteriores. Vendido = faturamento (NFS) do Focco. Premix e ensacado não entram.</p></details>`;
    return `<div class="cm2">${nums}${sit}${sem}${barra}${tab}${como}</div>`; }
  function stInfo(D){ const t=[]; if(D.enviada) t.push('enviada por '+esc(D.enviada.por||'')+' em '+P.dia(D.enviada.em)); if(D.devolvida&&D.st==='devolvida') t.push('devolvida por '+esc(D.devolvida.por||'')+': “'+esc(D.devolvida.mot||'')+'”'); if(D.aprovada&&['aprovada','lancada'].includes(D.st)) t.push('aprovada por '+esc(D.aprovada.por||'')+' em '+P.dia(D.aprovada.em)); if(D.lancada&&D.st==='lancada') t.push('lançada por '+esc(D.lancada.por||'')+' em '+P.dia(D.lancada.em));
    return t.length?`<small>${t.join(' · ')}</small>`:''; }
  function stAcoes(D,cp,C,tot){ const st=D.st||'', b=[];
    if(analista()&&['','rascunho','devolvida'].includes(st)){ b.push(P.ui.bt('Usar a sugestão nos que estão vazios','cm2-usavaz',{sec:true})); b.push(P.ui.bt('Enviar para aprovação','cm2-env')); }
    if(gestor()&&st==='enviada'){ b.push(P.ui.bt('Devolver','cm2-dev',{sec:true})); b.push(P.ui.bt('Aprovar','cm2-apr')); }
    if(analista()&&st==='aprovada'){ b.push(P.ui.bt('Já lancei no Focco','cm2-lan')); }
    if(gestor()&&['aprovada','lancada'].includes(st)) b.push(`<button class="lnk" data-act="cm2-reab">reabrir</button>`);
    if(['aprovada','lancada'].includes(st)&&C.prevFoc){ const dif=C.xs.filter(r=>{ const v=val(D,r); return v!=null&&r.pf!==v; }).length; b.unshift(`<span class="cm2-cf ${dif?'w':'ok'}">${dif?dif+' item(ns) diferente(s) do Focco':'Igual à previsão importada do Focco'}</span>`); }
    return b.join(''); }

  /* ---------- histórico (importar do Focco) ---------- */
  function vHist(){ const H=O.hist||{}, l=H.l||{}, ms=new Set(); for(const c in l) for(const m in l[c]) ms.add(m); const arr=[...ms].sort();
    const porAno={}; arr.forEach(m=>{ (porAno[m.slice(0,4)]=porAno[m.slice(0,4)]||[]).push(m); });
    const V=(O.b.vendas||{}).mensal||{}, mv=new Set(); for(const c in V) for(const m in V[c]) mv.add(m);
    const I=O.imp;
    return `<div class="cm2">${P.ui.cartao({tit:'Histórico dos anos anteriores (planilha)',corpo:`<p class="sub" style="margin:0 0 10px">Planilha (Excel ou CSV) com o faturamento por item e mês. Serve de dois jeitos: uma linha por item e mês (Código, Mês ou Data, Quantidade) ou uma linha por item com os meses nas colunas (Código, jan/25, fev/25…). Importar de novo troca só os meses do arquivo.</p>
        <label class="btn">Escolher a planilha<input type="file" id="cm2-arq" accept=".xlsx,.xls,.csv" hidden></label>
        ${I?`<div class="cm2-pv">${I.erro?P.ui.aviso({tom:'crit',tit:'Não consegui ler',txt:I.erro}):`<b>${esc(I.arq)}</b>: ${I.n} itens · ${I.ms.length} meses (${mC(I.ms[0])} a ${mC(I.ms[I.ms.length-1])}) · ${fN(I.tot)} sacos<div class="cm2-pva">${P.ui.bt('Gravar no painel','cm2-impok')} <button class="lnk" data-act="cm2-impx">cancelar</button></div>`}</div>`:''}`})}
      ${P.ui.cartao({tit:'Meses que o painel tem',corpo:(Object.keys(porAno).length?Object.entries(porAno).map(([a,xs])=>`<div class="cm2-ano"><b>${a}</b>${Array.from({length:12},(_,i)=>{ const m=a+'-'+String(i+1).padStart(2,'0'); return `<span class="${xs.includes(m)?'ok':mv.has(m)?'ext':''}" title="${mL(m)}">${MES[i]}</span>`; }).join('')}</div>`).join(''):'<p class="sub">Nenhum histórico importado ainda.</p>')+`<p class="sub" style="margin-top:8px">Verde = importado do Focco · azul = só o Extrato que o painel já tinha.</p>`+((H.imp||[]).length?`<p class="sub">Última importação: ${esc(H.imp[H.imp.length-1].arq||'')} · ${P.dia(H.imp[H.imp.length-1].em)} por ${esc(H.imp[H.imp.length-1].por||'')}</p>`:'')})}</div>`; }
  const norm=s=>String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
  function mesDe(v){ if(v==null||v==='') return null; if(v instanceof Date&&!isNaN(v)) return v.getFullYear()+'-'+String(v.getMonth()+1).padStart(2,'0');
    if(typeof v==='number'&&v>20000&&v<80000){ const d=new Date(Math.round((v-25569)*864e5)); return d.getUTCFullYear()+'-'+String(d.getUTCMonth()+1).padStart(2,'0'); }
    const s=norm(v); let m=s.match(/^(\d{4})[-\/.](\d{1,2})/); if(m) return m[1]+'-'+m[2].padStart(2,'0');
    m=s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})$/); if(m){ const y=m[3].length===2?'20'+m[3]:m[3]; return y+'-'+m[2].padStart(2,'0'); }
    m=s.match(/^(\d{1,2})[-\/.](\d{2,4})$/); if(m&&+m[1]<=12){ const y=m[2].length===2?'20'+m[2]:m[2]; return y+'-'+m[1].padStart(2,'0'); }
    m=s.match(/^([a-z]{3,9})\.?[\s\/\-]*(?:de\s*)?(\d{2,4})$/); if(m){ const i=MES.findIndex(x=>m[1].startsWith(x)); if(i>=0){ const y=m[2].length===2?'20'+m[2]:m[2]; return y+'-'+String(i+1).padStart(2,'0'); } }
    return null; }
  const numBR=v=>{ if(typeof v==='number') return v; let s=String(v==null?'':v).trim(); if(!s) return null; if(/,/.test(s)) s=s.replace(/\./g,'').replace(',','.'); const n=+s.replace(/[^\d.\-]/g,''); return isFinite(n)?n:null; };
  async function lerArq(file){ if(!window.XLSX) await new Promise((ok,er)=>{ const s=document.createElement('script'); s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload=ok; s.onerror=er; document.head.appendChild(s); });
    const wb=XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:true}); const out={}, desc={};
    for(const nome of wb.SheetNames){ const rows=XLSX.utils.sheet_to_json(wb.Sheets[nome],{header:1,raw:true,defval:''}); let hi=-1;
      for(let i=0;i<Math.min(rows.length,30);i++){ if(rows[i].some(x=>/^c[oó]d|^item$|^produto$/i.test(String(x).trim()))){ hi=i; break; } } if(hi<0) continue;
      const H=rows[hi].map(norm), iC=H.findIndex(h=>/^cod|codigo|^item$/.test(h)), iD=H.findIndex((h,i)=>i!==iC&&/descr|produto|nome/.test(h)), iM=H.findIndex(h=>/^mes|compet|^data|periodo|^emiss/.test(h)), iQ=H.findIndex(h=>/qtd|quant|qtde|faturad|vendid|volume/.test(h));
      const mcols=rows[hi].map((h,i)=>({i,m:i!==iC&&i!==iD?mesDe(h):null})).filter(z=>z.m);
      for(const r of rows.slice(hi+1)){ const c=String(r[iC]==null?'':r[iC]).trim().toUpperCase(); if(!/^[A-Z]{1,3}\d{2,}/.test(c)) continue; if(iD>=0&&r[iD]) desc[c]=String(r[iD]).trim();
        if(iM>=0&&iQ>=0){ const m=mesDe(r[iM]), q=numBR(r[iQ]); if(m&&q!=null){ out[c]=out[c]||{}; out[c][m]=(out[c][m]||0)+q; } }
        else mcols.forEach(z=>{ const q=numBR(r[z.i]); if(q!=null){ out[c]=out[c]||{}; out[c][z.m]=(out[c][z.m]||0)+q; } }); } }
    const ms=new Set(); let tot=0; for(const c in out) for(const m in out[c]){ ms.add(m); tot+=out[c][m]; }
    if(!Object.keys(out).length) throw new Error('Não achei as colunas. A planilha precisa ter o Código do item e os meses (nas colunas, ou uma coluna Mês/Data com a Quantidade).');
    return {arq:file.name,l:out,d:desc,ms:[...ms].sort(),n:Object.keys(out).length,tot}; }
  async function gravaHist(){ const I=O.imp; if(!I||I.erro) return; const H=O.hist||{}, l=Object.assign({},H.l||{}), d=Object.assign({},H.d||{});
    for(const c in I.l){ const x=Object.assign({},l[c]||{}); I.ms.forEach(m=>{ delete x[m]; }); Object.assign(x,I.l[c]); l[c]=x; }
    for(const c in l){ if(I.l[c]) continue; const x=Object.assign({},l[c]); I.ms.forEach(m=>{ delete x[m]; }); l[c]=x; }
    Object.assign(d,I.d); const imp=(H.imp||[]).slice(-20).concat([{em:new Date().toISOString(),por:eu(),arq:I.arq,itens:I.n,meses:I.ms.length}]);
    await P.db().doc('comercial/hist').set({l,d,imp,em:new Date().toISOString()}); O.imp=null; P.toast('Histórico gravado: '+I.n+' itens, '+I.ms.length+' meses.'); }

  /* ---------- 01/12: situação dos arquivos (aviso do upload) ---------- */
  const qdH=iso=>{ if(!iso) return ''; const s=String(iso); return P.dm(s.slice(0,10))+(s.length>10?' às '+s.slice(11,16):''); };
  function quemImp(re){ try{ const hs=(((O.b||{}).meta||{}).hist)||[]; for(let i=hs.length-1;i>=0;i--){ if((hs[i].arqs||[]).some(a=>re.test(a))){ const n=hs[i].por?P.nomeDe(hs[i].por):''; return {em:hs[i].em,por:n&&n!==hs[i].por?n:''}; } } }catch(e){} return null; }
  function frescor(){ const B=O.b||{}, V=B.vendas||{}, PR=B.prev||{}, ME=PR.mesEm||{}, h=P.hojeStr(), cur=hojeM(), prox=addM(cur,1), out=[];
    const atr=V.ate&&P.anl?Math.max(0,P.anl.uteis(V.ate,h)-1):null, qe=quemImp(/Extrato/i);
    out.push({k:'ext',t:'Faturamento (Extrato)',v:V.ate?'até '+P.dm(V.ate):'não importado',s:(V.atual?'importado '+qdH(V.atual):'')+(qe&&qe.por?' por '+qe.por:''),tom:!V.ate?'crit':atr>=3?'crit':atr>=1?'warn':'ok',
      dica:!V.ate?'Importe o Extrato do Focco.':atr>=1?'Faltam '+atr+' dia'+(atr>1?'s':'')+' úte'+(atr>1?'is':'l')+' de faturamento. Importe o Extrato de novo.':'Em dia: tem o faturamento até o último dia útil.'});
    const qp=quemImp(/Previs/i);
    out.push({k:'prev',t:'Previsão do Focco · '+mC(cur),v:(PR.mes||{})[cur]?'importada':'não importada',s:(PR.mes||{})[cur]?(ME[cur]?'em '+P.dm(ME[cur]):'')+(qp&&qp.por?' por '+qp.por:''):'relatório RPRE0301',tom:(PR.mes||{})[cur]?'ok':'warn',
      dica:(PR.mes||{})[cur]?'A previsão do mês está no painel.':'Sem ela, o Previsto × faturado e o Produção × Comercial ficam sem o previsto de '+mL(cur)+'.'});
    ligaPrev(prox); const Dp=O.prev[prox]||{}, lanc=['aprovada','lancada'].includes(Dp.st||''), tp=(PR.mes||{})[prox];
    out.push({k:'prox',t:'Previsão do Focco · '+mC(prox),v:tp?'importada':'ainda não importada',s:tp?(ME[prox]?'em '+P.dm(ME[prox]):''):(lanc?'lançou no Focco? importe para conferir':'depois de lançar no Focco'),tom:tp?'ok':(Dp.st==='lancada'?'warn':'neu'),
      dica:tp?'Dá para conferir o que foi aprovado com o que está no Focco.':'Depois de lançar no Focco, importe o RPRE0301 de '+mL(prox)+' para o painel conferir com o que foi aprovado.'});
    const Hl=(O.hist||{}).l||{}, hm=new Set(); for(const c in Hl) for(const m in Hl[c]) hm.add(m); const ha=[...hm].sort(), hi=((O.hist||{}).imp||[]).slice(-1)[0];
    out.push({k:'hist',t:'Histórico de vendas',v:ha.length?ha.length+' meses':'não importado',s:ha.length?mC(ha[0])+' a '+mC(ha[ha.length-1])+(hi?' · '+P.dm(String(hi.em).slice(0,10)):''):'anos anteriores, para a sugestão',tom:ha.length?'ok':'neu',
      dica:ha.length?'A sugestão usa a época do ano.':'Sem os anos anteriores, a sugestão usa só os 3 últimos meses.'});
    return out; }
  function faixa(){ if(!baseOk()) return ''; const F=frescor(), ruim=F.some(x=>x.tom==='crit'||x.tom==='warn'), na=P.S.view==='comimp';
    return `<div class="cm2-fx ${ruim?'ruim':''}">${F.map(x=>`<div class="cm2-fxi ${x.tom}" title="${esc(x.dica||'')}"><i></i><span><b>${esc(x.t)}</b> ${esc(x.v)}<small>${esc(x.s)}</small></span></div>`).join('')}${na?'':`<button class="btn ${ruim?'':'sec'}" data-go="comimp">Importar do Focco</button>`}</div>`; }

  /* ---------- 01/12: Importar do Focco (a analista sobe a previsão e o extrato) ---------- */
  const IMP_OK=['prevMes','ext'];
  function vImp(){ liga(); const topo=`<div class="head"><div><div class="eyebrow">COMERCIAL</div><h1>Importar do Focco</h1><div class="sub">A previsão e o faturamento entram aqui, sem depender do PCP. O histórico dos anos anteriores entra pela planilha, mais abaixo.</div></div></div>`;
    if(!(baseOk()&&O.histOk)) return topo+'<section class="card"><div class="empty">Carregando…</div></section>';
    const F=frescor(), ld=P.anl?P.anl.imp():{arqs:[]}, toda=baseToda();
    (ld.arqs||[]).forEach(f=>{ if(!f.erro&&f.partes&&Object.keys(f.partes).some(k=>!IMP_OK.includes(k))) f.erro='Este arquivo é do PCP ('+(f.nome||'outro relatório')+'). Aqui entram só a Previsão (RPRE0301) e o Extrato.'; });
    const cards=`<div class="cm2-imc">${F.map(x=>`<div class="cm2-imk ${x.tom}"><div class="cm2-imt"><i></i>${esc(x.t)}</div><b>${esc(x.v)}</b><small>${esc(x.s)}</small><p>${esc(x.dica||'')}</p></div>`).join('')}</div>`;
    const comp=f=>{ const cs=[-1,0,1,2].map(k=>addM(hojeM(),k)); if(!cs.includes(f.partes.prevMes.comp)) cs.push(f.partes.prevMes.comp);
      return `<label class="cm2-cmp">De qual mês é esta previsão? <select data-anl-comp="${ld.arqs.indexOf(f)}">${cs.map(c=>`<option value="${c}" ${c===f.partes.prevMes.comp?'selected':''}>${mL(c)}</option>`).join('')}</select></label>`; };
    const lista=(ld.arqs||[]).length?`<div class="cm2-ial">${ld.arqs.map(f=>`<div class="cm2-ia ${f.erro?'err':''}"><b>${esc(f.arquivo||'')}</b>${f.erro?`<span class="cm2-iae">${esc(f.erro)}</span>`:`<span>${esc(f.nome||'')}</span>${(f.fontes||[]).map(r=>`<small>${esc(r[0])}: ${typeof r[1]==='number'?fN(r[1]):esc(r[1])}${r[2]?' · '+esc(String(r[2])):''}</small>`).join('')}${f.aviso?`<span class="cm2-iae">${esc(f.aviso)}</span>`:''}${f.partes&&f.partes.prevMes?comp(f):''}`}</div>`).join('')}
      <div class="cm2-pva">${toda?'':'<small>Esperando a base carregar…</small>'}<button class="btn sec" data-act="anl-imp-x">Cancelar</button><button class="btn" data-act="anl-gravar" ${ld.grav||!toda||!ld.arqs.some(f=>!f.erro)?'disabled':''}>${ld.grav?'Gravando…':'Atualizar no painel'}</button></div></div>`:'';
    const up=P.ui.cartao({tit:'Arquivos do Focco',corpo:`<label class="anl-drop cm2-drop" id="anl-drop"><input type="file" id="anl-arq" multiple accept=".pdf,.xls,.xlsx,.htm,.html" hidden>${P.ic('baixar',26,2)}<b>${ld.lendo?'Lendo arquivos…':'Arraste aqui ou toque para escolher'}</b><span>Previsão <b>RPRE0301</b> (PDF) · <b>Extrato</b> do Focco (Excel). Pode mandar os dois juntos: o painel reconhece cada um.</span></label>${lista}
      <details class="cm2-como"><summary>Como tirar do Focco</summary><p><b>Previsão:</b> relatório RPRE0301 (previsão de vendas) da competência, salvo em PDF. Depois de lançar a previsão aprovada, importe a do mês seguinte para o painel conferir.<br><b>Faturamento:</b> o Extrato do Focco em Excel (o mesmo que o PCP importa), do dia 1º do mês até o último dia útil. Importar de novo junta: o painel troca só os dias que vieram no arquivo.<br>Saldo, Perfil e Parâmetros continuam com o PCP.</p></details>`});
    return topo+cards+up+vHist(); }

  /* ---------- 01/12: Consulta por produto e por mês ---------- */
  function univ(){ const k='u|'+(((O.b||{}).vendas||{}).em||'')+'|'+((O.hist||{}).em||'')+'|'+JSON.stringify(((O.b||{}).prev||{}).mesEm||{}); if(O._u&&O._u.k===k) return O._u;
    const cods=new Set(), ms=new Set(), Hl=(O.hist||{}).l||{}, V=((O.b||{}).vendas||{}).mensal||{}, PM=((O.b||{}).prev||{}).mes||{};
    for(const c in Hl){ cods.add(c); for(const m in Hl[c]) ms.add(m); } for(const c in V){ cods.add(c); for(const m in V[c]) ms.add(m); } for(const m in PM){ ms.add(m); for(const c in PM[m]) cods.add(c); }
    const its=[...cods].map(c=>{ const d=descDe(c); if(ehInt(c,d)) return null; const fam=P.famDe?P.famDe(d,c):'Outros'; return {c,d,fam,famN:P.famNome?P.famNome(fam):fam}; }).filter(Boolean).sort((a,b)=>a.c.localeCompare(b.c));
    O._u={k,its,ms:[...ms].filter(m=>/^\d{4}-\d{2}$/.test(m)).sort()}; return O._u; }
  const prevF=(c,m)=>{ const pm=((((O.b||{}).prev||{}).mes)||{})[m]; return pm&&pm[c]!=null?N(pm[c]):null; };
  function vCons(){ liga(); const topo=`<div class="head"><div><div class="eyebrow">COMERCIAL</div><h1>Consulta</h1><div class="sub">O que cada produto vendeu mês a mês, em todos os anos, e tudo o que saiu num mês.</div></div>
      <div class="cm2-ab">${[['prod','Por produto'],['mes','Por mês']].map(([k,t])=>`<button class="${(O.cs||'prod')===k?'on':''}" data-act="cm2-cs" data-v="${k}">${t}</button>`).join('')}</div></div>`;
    if(!(baseOk()&&O.histOk)) return topo+'<section class="card"><div class="empty">Carregando…</div></section>';
    return topo+faixa()+((O.cs||'prod')==='mes'?vConsMes():vConsProd()); }
  function vConsProd(){ const U=univ(), it=U.its.find(x=>x.c===O.cc), cur=hojeM();
    const busca=`<div class="cm2-cb"><input id="cm2-cq" class="txt" placeholder="Procurar produto (código ou nome)…" value="${esc(O.cq||'')}" autocomplete="off">
      <div class="cm2-res" id="cm2-res">${U.its.map(x=>`<button data-act="cm2-cc" data-v="${esc(x.c)}" data-b="${esc((x.c+' '+x.d).toLowerCase())}" hidden><code>${esc(x.c)}</code> ${esc(x.d)} <small>${esc(x.famN)}</small></button>`).join('')}</div></div>`;
    if(!it) return `<div class="cm2">${busca}${P.ui.vazio({tit:'Escolha um produto',txt:'Digite o código ou parte do nome. Aparece o que ele vendeu em cada mês, ano a ano, com a previsão do Focco.'})}</div>`;
    const c=it.c, anos=[...new Set(U.ms.map(m=>m.slice(0,4)))].filter(a=>Array.from({length:12},(_,i)=>a+'-'+String(i+1).padStart(2,'0')).some(m=>vend(c,m)!=null||prevF(c,m)!=null)).sort().reverse().slice(0,5);
    const fech=Array.from({length:12},(_,i)=>addM(cur,-(i+1))), v12=fech.map(m=>vend(c,m)).filter(x=>x!=null), t12=v12.reduce((a,x)=>a+x,0);
    let best=null; fech.forEach(m=>{ const v=vend(c,m); if(v!=null&&(!best||v>best.v)) best={m,v}; });
    const Dn=O.prev[addM(cur,1)]||{}, vn=((Dn.itens||{})[c]||{}).v;
    const nums=P.ui.nums([{r:'Vendido nos últimos 12 meses',v:fN(t12)+' sc',s:v12.length+' meses com venda · '+fT(t12*kgDe(it.d))+' t'},{r:'Média por mês',v:fN(v12.length?t12/12:0)+' sc',s:'dos 12 meses fechados'},
      {r:'Melhor mês',v:best?fN(best.v)+' sc':'—',s:best?mL(best.m):''},{r:mL(cur)+' até agora',v:fN(vend(c,cur)||0)+' sc',s:prevF(c,cur)!=null?'previsto '+fN(prevF(c,cur))+' ('+(prevF(c,cur)?Math.round((vend(c,cur)||0)/prevF(c,cur)*100):0)+'%)':'sem previsão do Focco'},
      {r:'Previsão de '+mC(addM(cur,1)),v:vn!=null?fN(vn)+' sc':'—',s:vn!=null?(ST[Dn.st||'']||ST[''])[0]:'ainda não preenchida'}]);
    const tab=`<div class="cm2-tw"><table class="cm2-t cm2-ct"><thead><tr><th>Ano</th>${MES.map(m=>`<th class="n">${m}</th>`).join('')}<th class="n">Total</th></tr></thead><tbody>${anos.map(a=>{ const ms=Array.from({length:12},(_,i)=>a+'-'+String(i+1).padStart(2,'0'));
        const vs=ms.map(m=>vend(c,m)), ps=ms.map(m=>prevF(c,m)), tv=vs.reduce((x,v)=>x+N(v),0), tp=ps.reduce((x,v)=>x+N(v),0);
        return `<tr class="cm2-cv"><td><b>${a}</b> <small>vendido</small></td>${vs.map((v,i)=>`<td class="n ${ms[i]===cur?'cm2-cur':''}">${v==null?'<span class="cm2-mu">—</span>':fN(v)}</td>`).join('')}<td class="n"><b>${fN(tv)}</b></td></tr>
          ${ps.some(x=>x!=null)?`<tr class="cm2-cpv"><td><small>previsto (Focco)</small></td>${ps.map((p,i)=>`<td class="n">${p==null?'':fN(p)}${p&&vs[i]!=null?`<small class="${vs[i]>=p*1.15?'cm2-up':vs[i]<=p*0.85?'cm2-dn':''}">${Math.round(vs[i]/p*100)}%</small>`:''}</td>`).join('')}<td class="n">${tp?fN(tp):''}</td></tr>`:''}`; }).join('')}</tbody></table></div>`;
    const ult=Array.from({length:24},(_,i)=>addM(cur,-(23-i))), vv=ult.map(m=>vend(c,m)), pp=ult.map(m=>prevF(c,m)), mx=Math.max(1,...vv.map(N),...pp.map(N));
    const W=960,H=190,pl=40,pb=22,bw=(W-pl)/24, Y=v=>8+(H-8-pb)*(1-N(v)/mx);
    const graf=`<svg viewBox="0 0 ${W} ${H}" class="chart cm2-gr" role="img" aria-label="Vendido e previsto nos últimos 24 meses">${[0,.5,1].map(f=>`<line x1="${pl}" x2="${W}" y1="${Y(mx*f)}" y2="${Y(mx*f)}" stroke="var(--line-2,#e6eaee)"/><text x="${pl-6}" y="${Y(mx*f)+4}" text-anchor="end" font-size="10" fill="var(--muted)">${fN(mx*f)}</text>`).join('')}
      ${ult.map((m,i)=>{ const x=pl+bw*i+bw*.18, w=bw*.64; return `<rect x="${x}" y="${Y(vv[i])}" width="${w}" height="${Math.max(0,H-pb-Y(vv[i]))}" rx="3" fill="${m===cur?'var(--teal-tint,#bcd6df)':'var(--teal,#2a6f85)'}"><title>${mL(m)}: vendido ${vv[i]==null?'—':fN(vv[i])}${pp[i]!=null?' · previsto '+fN(pp[i]):''}</title></rect>${pp[i]!=null?`<line x1="${x-3}" x2="${x+w+3}" y1="${Y(pp[i])}" y2="${Y(pp[i])}" stroke="var(--ink,#1d2b33)" stroke-width="2.2"/>`:''}${i%2===0||i===23?`<text x="${x+w/2}" y="${H-6}" text-anchor="middle" font-size="10" fill="var(--muted)">${mC(m)}</text>`:''}`; }).join('')}</svg>
      <div class="cm2-lg"><span><i style="background:var(--teal,#2a6f85)"></i>Vendido</span><span><i class="ln"></i>Previsto (Focco)</span><span><i style="background:var(--teal-tint,#bcd6df)"></i>Mês em andamento</span></div>`;
    return `<div class="cm2">${busca}${P.ui.cartao({tit:it.c+' · '+it.d,acoes:`<button class="btn sec" data-act="cm2-cxls">Excel</button><button class="lnk" data-act="cm2-cc" data-v="">trocar de produto</button>`,corpo:`<small class="cm2-mu">${esc(it.famN)}${kgDe(it.d)?' · '+kgDe(it.d)+' kg':''}</small>`})}${nums}${P.ui.cartao({tit:'Últimos 24 meses',corpo:graf})}${tab}</div>`; }
  function linhasMes(m){ const U=univ(); return U.its.map(x=>({x,v:vend(x.c,m),p:prevF(x.c,m)})).filter(z=>N(z.v)||N(z.p)); }
  function vConsMes(){ const U=univ(), cur=hojeM(), ms=U.ms.filter(m=>m<=cur).reverse(); if(!O.cm||!ms.includes(O.cm)) O.cm=ms.includes(cur)?cur:ms[0]; const m=O.cm;
    if(!m) return P.ui.vazio({tit:'Ainda não tem venda no painel',txt:'Importe o Extrato ou o histórico em "Importar do Focco".'});
    const L=linhasMes(m), fams=[...new Set(L.map(z=>z.x.famN))].sort((a,b)=>a.localeCompare(b,'pt-BR')), V=(O.b.vendas||{});
    const tv=L.reduce((a,z)=>a+N(z.v),0), tp=L.reduce((a,z)=>a+N(z.p),0), acima=L.filter(z=>z.p&&N(z.v)>=z.p*1.15).length, abaixo=L.filter(z=>z.p&&N(z.v)<=z.p*.85).length, semp=L.filter(z=>!z.p&&N(z.v)).length;
    const nums=P.ui.nums([{r:'Vendido em '+mC(m),v:fN(tv)+' sc',s:fT(L.reduce((a,z)=>a+N(z.v)*kgDe(z.x.d),0))+' t'+(m===cur&&V.ate?' · até '+P.dm(V.ate):'')},{r:'Previsto (Focco)',v:tp?fN(tp)+' sc':'—',s:tp?Math.round(tv/tp*100)+'% do previsto':'previsão do mês não importada'},
      {r:'Venderam 15% ou mais acima',v:String(acima),s:'itens'},{r:'Venderam 15% ou mais abaixo',v:String(abaixo),s:'itens',tom:abaixo?'warn':''},{r:'Venderam sem previsão',v:String(semp),s:'itens'}]);
    const barra=`<div class="cm2-bar"><label>Mês <select id="cm2-cm">${ms.map(x=>`<option value="${x}" ${x===m?'selected':''}>${mL(x)}</option>`).join('')}</select></label><input id="cm2-mq" class="txt" placeholder="Procurar item…" value="${esc(O.mq||'')}" autocomplete="off">
      <select id="cm2-mf"><option value="">Todas as famílias</option>${fams.map(f=>`<option ${O.mf===f?'selected':''}>${esc(f)}</option>`).join('')}</select><span class="cm2-sp"></span><button class="btn sec" data-act="cm2-mxls">Excel</button></div>`;
    const q=String(O.mq||'').trim().toLowerCase(); let corpo='';
    fams.filter(f=>!O.mf||O.mf===f).forEach(f=>{ const rs=L.filter(z=>z.x.famN===f).sort((a,b)=>N(b.v)-N(a.v)); const fv=rs.reduce((a,z)=>a+N(z.v),0), fp=rs.reduce((a,z)=>a+N(z.p),0);
      corpo+=`<tr class="cm2-fh"><td colspan="2">${esc(f)} <small>${rs.length} itens</small></td><td class="n">${fp?fN(fp):'—'}</td><td class="n"><b>${fN(fv)}</b></td><td class="n">${fp?fN(fv-fp):''}</td><td class="n">${fp?Math.round(fv/fp*100)+'%':''}</td></tr>`;
      corpo+=rs.map(z=>{ const pc=z.p?Math.round(N(z.v)/z.p*100):null; return `<tr data-b="${esc((z.x.c+' '+z.x.d).toLowerCase())}" ${q&&!(z.x.c+' '+z.x.d).toLowerCase().includes(q)?'hidden':''}><td><button class="lnk" data-act="cm2-cc" data-v="${esc(z.x.c)}" data-ir="1"><code>${esc(z.x.c)}</code></button></td><td>${esc(z.x.d)}</td><td class="n">${z.p!=null?fN(z.p):'<span class="cm2-mu">sem previsão</span>'}</td><td class="n"><b>${z.v==null?'—':fN(z.v)}</b></td><td class="n">${z.p!=null?fN(N(z.v)-z.p):''}</td><td class="n ${pc==null?'':pc>=115?'cm2-up':pc<=85?'cm2-dn':''}">${pc==null?'':pc+'%'}</td></tr>`; }).join(''); });
    const tab=`<div class="cm2-tw"><table class="cm2-t cm2-mes"><thead><tr><th>Código</th><th>Produto</th><th class="n">Previsto</th><th class="n">Vendido</th><th class="n">Diferença</th><th class="n">% do previsto</th></tr></thead><tbody>${corpo||'<tr><td colspan="6"><div class="empty">Nada neste mês.</div></td></tr>'}</tbody>
      <tfoot><tr><td colspan="2">Total</td><td class="n">${tp?fN(tp):''}</td><td class="n"><b>${fN(tv)}</b></td><td class="n">${tp?fN(tv-tp):''}</td><td class="n">${tp?Math.round(tv/tp*100)+'%':''}</td></tr></tfoot></table></div>`;
    return `<div class="cm2">${nums}${barra}${tab}<small class="cm2-mu">Vendido = faturamento importado (histórico ou Extrato do Focco). Toque no código para ver o produto mês a mês.</small></div>`; }
  async function consXls(){ const U=univ(), it=U.its.find(x=>x.c===O.cc); if(!it) return; const c=it.c, anos=[...new Set(U.ms.map(m=>m.slice(0,4)))].sort().reverse(), linhas=[];
    anos.forEach(a=>{ const ms=Array.from({length:12},(_,i)=>a+'-'+String(i+1).padStart(2,'0')); const vs=ms.map(m=>vend(c,m)), ps=ms.map(m=>prevF(c,m)); if(!vs.some(x=>x!=null)&&!ps.some(x=>x!=null)) return;
      linhas.push([a,'Vendido'].concat(vs.map(v=>v==null?'':v)).concat([vs.reduce((x,v)=>x+N(v),0)])); if(ps.some(x=>x!=null)) linhas.push([a,'Previsto (Focco)'].concat(ps.map(v=>v==null?'':v)).concat([ps.reduce((x,v)=>x+N(v),0)])); });
    await window.RHRel.xls('Vendas-'+c,[{nome:'Mês a mês',cab:['Ano',''].concat(MES).concat(['Total']),linhas,tipos:['txt','txt'].concat(MES.map(()=>'int')).concat(['int'])}],{tit:c+' · '+it.d,sub:'Vendido e previsto por mês'}); }
  async function mesXls(){ const m=O.cm; if(!m) return; const L=linhasMes(m).sort((a,b)=>a.x.famN.localeCompare(b.x.famN,'pt-BR')||N(b.v)-N(a.v));
    await window.RHRel.xls('Vendas-'+m,[{nome:mC(m),cab:['Família','Código','Produto','Previsto','Vendido','Diferença','% do previsto'],linhas:L.map(z=>[z.x.famN,z.x.c,z.x.d,z.p==null?'':z.p,N(z.v),z.p!=null?N(z.v)-z.p:'',z.p?Math.round(N(z.v)/z.p*100):'']),tipos:['txt','txt','txt','int','int','int','int'],tot:[3,4,5]}],{tit:'Vendas de '+mL(m),sub:'Previsto (Focco) × vendido'}); }

  /* ---------- 01/12: telas da análise dentro do Comercial ---------- */
  function vAnl(v){ liga(); if(!P.anl) return '<div class="empty">Indisponível.</div>'; if(!baseOk()) return '<section class="card"><div class="empty">Carregando a base…</div></section>';
    const h=P.anl.tela(v), fx=faixa(), i=h.search(/<(section|div class="anl-kpis|div class="cm-)/); return i>0?h.slice(0,i)+fx+h.slice(i):fx+h; }

  /* ---------- exportar ---------- */
  function linhasExp(cp){ const D=O.prev[cp]||{}, C=calc(cp); return C.xs.map(r=>({r,v:val(D,r),o:((D.itens||{})[r.c]||{}).o||''})); }
  async function xls(cp){ const L=linhasExp(cp), C=calc(cp), D=O.prev[cp]||{};
    await window.RHRel.xls('Previsao-venda-'+cp,[{nome:'Previsão',cab:['Família','Código','Produto'].concat(C.u3.map(mC)).concat(['Média 3 meses',C.anos[0]?mC(C.anos[0]):'Ano passado','Sugestão','Previsão','Observação']),
      linhas:L.map(({r,v,o})=>[r.famN,r.c,r.d].concat(r.v3.map(x=>x==null?'':x)).concat([Math.round(r.med),r.mesmos[0]?N(r.mesmos[0].v):'',r.s,v==null?'':v,o])),tipos:['txt','txt','txt','int','int','int','int','int','int','int','txt'],tot:[3,4,5,6,7,8,9]},
      {nome:'Para lançar no Focco',cab:['Código','Produto','Previsão'],linhas:L.filter(z=>z.v!=null).map(({r,v})=>[r.c,r.d,v]),tipos:['txt','txt','int'],tot:[2]}],
      {tit:'Previsão de venda · '+mL(cp),sub:(ST[D.st||'']||ST[''])[0]}); }
  async function pdf(cp){ const L=linhasExp(cp), C=calc(cp), D=O.prev[cp]||{}, tv=L.reduce((a,z)=>a+N(z.v),0), ts=L.reduce((a,z)=>a+z.r.s,0);
    const fams=[...new Set(L.map(z=>z.r.famN))];
    await window.RHRel.pdf({tit:'Previsão de venda · '+mL(cp),sub:(ST[D.st||'']||ST[''])[0]+(D.aprovada?' · aprovada por '+(D.aprovada.por||''):''),kpis:[{t:'Previsão',v:fN(tv)+' sc'},{t:'Sugestão do painel',v:fN(ts)+' sc'},{t:'Itens',v:String(L.filter(z=>z.v!=null).length)},{t:'Famílias',v:String(fams.length)}],
      partes:[{secao:'Por família',cols:[{t:'Família',w:60},{t:'Sugestão',w:20,al:'r'},{t:'Previsão',w:20,al:'r'}],rows:fams.map(f=>{ const xs=L.filter(z=>z.r.famN===f); return [f,fN(xs.reduce((a,z)=>a+z.r.s,0)),fN(xs.reduce((a,z)=>a+N(z.v),0))]; })},
        {secao:'Por item',cols:[{t:'Código',w:14},{t:'Produto',w:52},{t:'Média 3 m',w:14,al:'r'},{t:'Sugestão',w:14,al:'r'},{t:'Previsão',w:14,al:'r'},{t:'Obs.',w:30}],rows:L.map(({r,v,o})=>[r.c,r.d,fN(r.med),fN(r.s),v==null?'—':fN(v),o])}],
      assina:'Gestor comercial',arq:'Previsao-venda-'+cp}); }

  /* ---------- ações ---------- */
  document.addEventListener('click',async ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act^="cm2-"]'); if(!b) return; const a=b.dataset.act, cp=alvo(), D=O.prev[cp]||{}, C=O.lig?calc(cp):null;
    try{
      if(a==='cm2-aba'){ O.aba=b.dataset.v; P.render(); return; }
      if(a==='cm2-cs'){ O.cs=b.dataset.v; P.render(); return; }
      if(a==='cm2-cc'){ O.cc=b.dataset.v; if(b.dataset.ir){ O.cs='prod'; } O.cq=''; P.render(); try{ window.scrollTo(0,0); }catch(e){} return; }
      if(a==='cm2-cxls'){ await consXls(); return; } if(a==='cm2-mxls'){ await mesXls(); return; }
      if(a==='cm2-usa'){ O.ed[cp+'|'+b.dataset.v]=(C.xs.find(r=>r.c===b.dataset.v)||{}).s||0; salvaEd(cp); P.render(); return; }
      if(a==='cm2-usavaz'){ let n=0; C.xs.forEach(r=>{ if(val(D,r)==null){ O.ed[cp+'|'+r.c]=r.s; n++; } }); salvaEd(cp); P.toast(n?n+' item(ns) preenchidos com a sugestão.':'Nenhum item vazio.'); P.render(); return; }
      if(a==='cm2-env'){ const vz=C.xs.filter(r=>val(D,r)==null).length; if(vz&&!confirm(vz+' item(ns) estão sem previsão (contam como zero). Enviar assim mesmo?')) return;
        clearTimeout(tGr); await flush(cp); await grava(cp,{st:'enviada',enviada:{em:new Date().toISOString(),por:eu()},devolvida:null},'Enviada para aprovação'); P.toast('Enviada para o gestor comercial.'); return; }
      if(a==='cm2-apr'){ if(!confirm('Aprovar a previsão de '+mL(cp)+'?')) return; await flush(cp); await grava(cp,{st:'aprovada',aprovada:{em:new Date().toISOString(),por:eu()}},'Aprovada'); P.toast('Previsão aprovada.'); return; }
      if(a==='cm2-dev'){ const m=prompt('Por que está devolvendo? (a analista vê este motivo)'); if(!m) return; await flush(cp); await grava(cp,{st:'devolvida',devolvida:{em:new Date().toISOString(),por:eu(),mot:m}},'Devolvida: '+m); P.toast('Devolvida para a analista.'); return; }
      if(a==='cm2-lan'){ await grava(cp,{st:'lancada',lancada:{em:new Date().toISOString(),por:eu()}},'Lançada no Focco'); P.toast('Marcada como lançada no Focco.'); return; }
      if(a==='cm2-reab'){ if(!confirm('Reabrir a previsão de '+mL(cp)+' para a analista ajustar?')) return; await grava(cp,{st:'rascunho'},'Reaberta'); return; }
      if(a==='cm2-xls'){ await xls(cp); return; } if(a==='cm2-pdf'){ await pdf(cp); return; }
      if(a==='cm2-impok'){ await gravaHist(); return; } if(a==='cm2-impx'){ O.imp=null; P.render(); return; }
    }catch(e){ P.erro(e); } });
  async function flush(cp){ clearTimeout(tGr); const tem=Object.keys(O.ed).some(k=>k.startsWith(cp+'|')); if(!tem) return; const D=O.prev[cp]||{}, it=Object.assign({},D.itens||{});
    for(const k in O.ed){ const [m,c]=k.split('|'); if(m!==cp) continue; const r=(calc(cp).xs.find(x=>x.c===c))||{}; it[c]=Object.assign({},it[c]||{},{v:O.ed[k],s:r.s}); delete O.ed[k]; } await grava(cp,{itens:it,st:D.st||'rascunho'},null); }
  document.addEventListener('input',ev=>{ const t=ev.target; if(!t||!t.classList) return; const cp=alvo();
    if(t.id==='cm2-cq'){ O.cq=t.value; const q=O.cq.trim().toLowerCase(); let n=0; document.querySelectorAll('#cm2-res button').forEach(b=>{ const ok=q&&b.dataset.b.includes(q)&&n<25; if(ok) n++; b.hidden=!ok; }); return; }
    if(t.id==='cm2-mq'){ O.mq=t.value; const q=O.mq.trim().toLowerCase(); document.querySelectorAll('.cm2-t tbody tr[data-b]').forEach(r=>{ r.hidden=q?!r.dataset.b.includes(q):false; }); return; }
    if(t.id==='cm2-q'){ O.q=t.value; const q=O.q.trim().toLowerCase(); document.querySelectorAll('.cm2-t tbody tr[data-b]').forEach(r=>{ r.hidden=q?!r.dataset.b.includes(q):false; }); return; }
    if(t.classList.contains('cm2-in')){ const v=String(t.value).replace(/\D/g,''); O.ed[cp+'|'+t.dataset.c]=v===''?null:+v; salvaEd(cp); return; } });
  document.addEventListener('change',async ev=>{ const t=ev.target; if(!t) return; const cp=alvo();
    if(t.id==='cm2-mes'){ O.cp=t.value; O.ed={}; P.render(); return; } if(t.id==='cm2-fam'){ O.fam=t.value; P.render(); return; } if(t.id==='cm2-so'){ O.so=t.value; P.render(); return; } if(t.id==='cm2-cm'){ O.cm=t.value; P.render(); return; } if(t.id==='cm2-mf'){ O.mf=t.value; P.render(); return; }
    if(t.classList&&t.classList.contains('cm2-ob')){ const D=O.prev[cp]||{}, it=Object.assign({},D.itens||{}); it[t.dataset.c]=Object.assign({},it[t.dataset.c]||{},{o:t.value.trim()}); try{ await grava(cp,{itens:it,st:D.st||'rascunho'},null); }catch(e){ P.erro(e); } return; }
    if(t.classList&&t.classList.contains('cm2-in')){ P.render(); return; }
    if(t.id==='cm2-arq'&&t.files&&t.files[0]){ try{ O.imp=await lerArq(t.files[0]); }catch(e){ O.imp={erro:e.message}; } P.render(); } });

  /* ---------- avisos ---------- */
  P.registrarAviso&&P.registrarAviso(()=>{ try{ if(!(P.viewOk('comprev'))) return []; const out=[];
      [hojeM(),addM(hojeM(),1)].forEach(cp=>{ ligaPrev(cp); const D=O.prev[cp]; if(!D) return; const st=D.st||'';
        if(st==='enviada'&&gestor()&&!P.dono()) out.push({nivel:'warn',rotulo:'Comercial',titulo:'Previsão de '+mC(cp)+' esperando sua aprovação',texto:'Enviada por '+((D.enviada||{}).por||'a analista'),go:'comprev'});
        if(st==='devolvida'&&perfil()==='comercial') out.push({nivel:'crit',rotulo:'Comercial',titulo:'Previsão de '+mC(cp)+' devolvida pelo gestor',texto:(D.devolvida||{}).mot||'',go:'comprev'});
        if(st==='aprovada'&&analista()&&!P.dono()) out.push({nivel:'warn',rotulo:'Comercial',titulo:'Previsão de '+mC(cp)+' aprovada: lançar no Focco',texto:'Depois toque em "Já lancei no Focco"',go:'comprev'}); });
      if(perfil()==='comercial'){ liga(); if(baseOk()) frescor().forEach(x=>{ if(x.k==='ext'&&x.tom!=='ok') out.push({nivel:x.tom==='crit'?'crit':'warn',rotulo:'Comercial',titulo:'Faturamento do Focco '+x.v,texto:x.dica,go:'comimp'});
          if(x.k==='prev'&&x.tom!=='ok') out.push({nivel:'warn',rotulo:'Comercial',titulo:'Previsão de '+mC(hojeM())+' do Focco não importada',texto:'Importe o RPRE0301 em Importar do Focco.',go:'comimp'});
          if(x.k==='prox'&&x.tom==='warn') out.push({nivel:'warn',rotulo:'Comercial',titulo:'Importe a previsão lançada de '+mC(addM(hojeM(),1)),texto:'Para o painel conferir com a aprovada.',go:'comimp'}); }); }
      return out; }catch(e){ return []; } });


  /* ---------- 01/12: telas do Comercial na lateral, embaixo de "Comercial" (como o RH e o gestor) ---------- */
  const CNIC={comprev:'grafico',compxf:'lista',comcons:'lupa',comcom:'analise',comdia:'relogio',comimp:'baixar'};
  function navCom(){ const nl=document.getElementById('navlist'); if(!nl) return; const TL=Object.keys(TELAS_C), aqui=TL.includes(P.S.view);
    const ms=P.modsVis?P.modsVis():[], solo=ms.length===1&&ms[0]==='comercial';
    document.body.classList.toggle('com-lat',aqui); if(!aqui){ nl.querySelectorAll('.com-sub').forEach(x=>x.remove()); return; }
    const itens=TL.filter(v=>P.viewOk(v)).map(v=>`<button class="navbtn ${solo?'':'gxg-si'}" data-go="${v}" ${P.S.view===v?'aria-current="page"':''}>${solo?P.ic(CNIC[v]||'grid',18):''}<span>${esc(TELAS_C[v].nome)}</span></button>`).join('');
    if(solo){ if(nl.dataset.com!==itens||!nl.querySelector('[data-go="comprev"]')){ nl.dataset.com=itens; nl.innerHTML=itens; } const lb=nl.previousElementSibling; if(lb&&lb.classList.contains('modulo')) lb.textContent='COMERCIAL'; return; }
    const bt=nl.querySelector('[data-mod="comercial"]'); if(!bt) return; let sub=bt.nextElementSibling;
    if(!(sub&&sub.classList.contains('com-sub'))){ sub=document.createElement('div'); sub.className='gxg-sub com-sub'; bt.after(sub); }
    if(sub.dataset.h!==itens){ sub.dataset.h=itens; sub.innerHTML=itens; } }
  { const nl=document.getElementById('navlist'); if(nl&&window.MutationObserver) new MutationObserver(()=>{ if(document.body.classList.contains('com-lat')&&(!nl.querySelector('[data-go="comprev"]'))){ nl.dataset.com=''; navCom(); } }).observe(nl,{childList:true}); }

  const css=document.createElement('style'); css.id='cm2-css'; css.textContent=`
.cm2{display:grid;gap:14px}.cm2-top{display:flex;gap:10px;align-items:center}.cm2-ab{display:inline-flex;border:1px solid var(--line,#d9e0e5);border-radius:12px;overflow:hidden;background:var(--surface)}.cm2-ab button{border:0;background:transparent;padding:9px 16px;font:inherit;cursor:pointer;color:inherit}.cm2-ab button.on{background:var(--teal-strong);color:#fff}
.cm2-st{display:flex;gap:12px;align-items:center;flex-wrap:wrap;background:var(--surface);border:1px solid var(--line,#e3e8ec);border-left:6px solid var(--pc-info,#2b6cb0);border-radius:14px;padding:12px 16px}.cm2-st.ok{border-left-color:var(--pc-ok)}.cm2-st.warn{border-left-color:var(--warn)}.cm2-st.crit{border-left-color:var(--pc-crit)}
.cm2-st>div:first-child{flex:1 1 260px}.cm2-stt{font-weight:600;font-size:16px;display:block}.cm2-st small{color:var(--muted)}.cm2-sta{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.cm2-cf{font-size:12.5px;border-radius:99px;padding:4px 10px;background:var(--pc-ok-bg);color:var(--pc-ok)}.cm2-cf.w{background:var(--pc-warn-bg);color:var(--pc-warn)}
.cm2-bar{display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap}.cm2-bar label{display:flex;flex-direction:column;font-size:11px;color:var(--muted);gap:3px;text-transform:uppercase;letter-spacing:.04em;font-weight:600}.cm2-bar>*{flex:none}.cm2-bar select,.cm2-bar input{height:38px;width:auto}.cm2-bar #cm2-q{flex:1 1 220px;min-width:180px;max-width:360px}.cm2-sp{flex:1}
.cm2-tw{overflow:auto;background:var(--surface);border:1px solid var(--line,#e3e8ec);border-radius:14px;max-height:70vh}.cm2-t{width:100%;border-collapse:collapse;font-size:13px}.cm2-t th{position:sticky;top:0;background:var(--surface-2,#f4f6f8);text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted);padding:8px;z-index:1;white-space:nowrap}
.cm2-t td{padding:6px 8px;border-bottom:1px solid var(--line,#eef1f3);vertical-align:middle}.cm2-t .n{text-align:right;white-space:nowrap}.cm2-t code{font-weight:600}.cm2-d small{display:block;color:var(--muted);font-size:11px}.cm2-v3{white-space:nowrap;color:var(--muted)}.cm2-v3 span{display:inline-block;min-width:52px;text-align:right}.cm2-an{display:block;color:var(--muted);font-size:11px}
.cm2-fh td{background:var(--teal-tint,#e3eef2);font-weight:600;color:var(--teal-strong)}.cm2-fh small{font-weight:400;color:var(--muted)}.cm2-t tfoot td{position:sticky;bottom:0;background:var(--surface-2,#f4f6f8);font-weight:600;border-top:2px solid var(--line,#d9e0e5)}
.cm2-in{width:90px;text-align:right;height:32px;font:inherit;font-weight:600;border:1px solid var(--line,#cfd8de);border-radius:8px;padding:0 8px;background:var(--surface)}.cm2-ob{width:100%;min-width:140px;height:32px;font:inherit;border:1px solid var(--line,#cfd8de);border-radius:8px;padding:0 8px;background:var(--surface)}
.cm2-sg{color:var(--muted)}.cm2-sg .lnk{font-size:11px;padding:0}.cm2-up{color:var(--pc-ok)}.cm2-dn{color:var(--pc-crit)}.cm2-foc{display:block;color:var(--pc-warn);font-size:11px}
.cm2-como{font-size:13px;color:var(--muted)}.cm2-como summary{cursor:pointer;color:var(--teal-strong)}.cm2-pv{margin-top:12px}.cm2-pva{margin-top:8px;display:flex;gap:10px;align-items:center}
.cm2-ano{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0}.cm2-ano b{width:48px}.cm2-ano span{font-size:12px;border-radius:7px;padding:3px 8px;background:var(--ground);color:var(--muted)}.cm2-ano span.ok{background:var(--pc-ok-bg);color:var(--pc-ok);font-weight:600}.cm2-ano span.ext{background:var(--teal-tint,#e3eef2);color:var(--teal-strong)}
.cm2-fx{display:flex;gap:8px;flex-wrap:wrap;align-items:stretch;margin:0 0 14px}.cm2-fxi{display:flex;gap:8px;align-items:flex-start;background:var(--surface);border:1px solid var(--line,#e3e8ec);border-radius:12px;padding:8px 12px;font-size:12.5px;flex:1 1 200px;min-width:0}
.cm2-fxi i{width:9px;height:9px;border-radius:50%;margin-top:4px;flex:none;background:var(--muted)}.cm2-fxi.ok i{background:var(--pc-ok,#2e8b57)}.cm2-fxi.warn i{background:var(--warn,#d08a00)}.cm2-fxi.crit i{background:var(--pc-crit,#c0392b)}.cm2-fxi.crit{border-color:var(--pc-crit,#c0392b)}.cm2-fxi.warn{border-color:var(--warn,#d08a00)}
.cm2-fxi small{display:block;color:var(--muted);font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cm2-fx>.btn{align-self:center;height:38px}
.cm2-imc{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-bottom:14px}.cm2-imk{background:var(--surface);border:1px solid var(--line,#e3e8ec);border-top:5px solid var(--muted);border-radius:14px;padding:14px 16px}
.cm2-imk.ok{border-top-color:var(--pc-ok,#2e8b57)}.cm2-imk.warn{border-top-color:var(--warn,#d08a00)}.cm2-imk.crit{border-top-color:var(--pc-crit,#c0392b)}.cm2-imt{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);font-weight:600}
.cm2-imk b{display:block;font-size:22px;font-weight:500;margin:6px 0 2px}.cm2-imk small{color:var(--muted);font-size:12px}.cm2-imk p{margin:8px 0 0;font-size:12.5px}
.cm2-drop{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;padding:26px 16px;border:2px dashed var(--line,#cfd8de);border-radius:14px;cursor:pointer}.cm2-drop.over{border-color:var(--teal);background:var(--teal-wash,#f0f7f9)}.cm2-drop span{font-size:12.5px;color:var(--muted)}
.cm2-ial{margin-top:12px;display:grid;gap:8px}.cm2-ia{display:flex;flex-direction:column;gap:2px;border:1px solid var(--line,#e3e8ec);border-radius:10px;padding:10px 12px}.cm2-ia small{color:var(--muted)}.cm2-ia.err{border-color:var(--pc-crit,#c0392b)}.cm2-iae{color:var(--pc-crit,#c0392b);font-size:12.5px}
.cm2-cmp{margin-top:6px;font-size:13px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.cm2-cmp select{height:34px}
.cm2-cb{position:relative}.cm2-cb input{width:100%;height:44px;font-size:15px}.cm2-res{display:flex;flex-direction:column;background:var(--surface);border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.08);overflow:hidden;margin-top:4px}
.cm2-res button{border:0;border-bottom:1px solid var(--line,#eef1f3);background:transparent;text-align:left;padding:9px 12px;font:inherit;cursor:pointer}.cm2-res button:hover{background:var(--surface-2,#f4f6f8)}.cm2-res small{color:var(--muted);margin-left:6px}
.cm2-ct td,.cm2-ct th{padding:6px 7px}.cm2-cpv td{color:var(--muted);font-size:12px;border-bottom:2px solid var(--line,#e3e8ec)}.cm2-cpv td small{display:block;font-size:10.5px}.cm2-cur{background:var(--teal-wash,#f0f7f9)}.cm2-mu{color:var(--muted)}
.cm2-gr{width:100%;height:auto}.cm2-lg{display:flex;gap:16px;font-size:12px;color:var(--muted);margin-top:6px}.cm2-lg i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:5px;vertical-align:-1px}.cm2-lg i.ln{height:3px;background:var(--ink,#1d2b33);vertical-align:3px}
.cm2-ab button.on{background:var(--teal-strong,#143f54);color:#fff}
@media (min-width:861px){ body.com-lat #view>nav.tabs{display:none} }
@media(max-width:760px){
.cm2-fx{flex-wrap:nowrap;overflow-x:auto;gap:6px;margin:0 -2px 10px;padding:2px 2px 4px;scrollbar-width:none}.cm2-fx::-webkit-scrollbar{display:none}.cm2-fxi{flex:0 0 auto;max-width:230px;padding:6px 10px;font-size:12px}.cm2-fxi small{display:none}.cm2-fx>.btn{height:34px;font-size:13px;flex:none;padding:0 12px}
.cm2-st{flex-direction:column;align-items:stretch;gap:10px}.cm2-st>div:first-child{flex:none}.cm2-sta{width:100%}.cm2-sta .btn{flex:1 1 0;height:46px;font-size:15px}
.cm2-bar label{width:100%}.cm2-bar select{height:40px!important}.cm2-bar label select,.cm2-bar #cm2-mes,.cm2-bar #cm2-cm{width:100%}.cm2-bar #cm2-q,.cm2-bar #cm2-mq{flex:1 1 100%;max-width:none}.cm2-bar select{flex:1 1 40%}.cm2-sp{display:none}
.cm2-tw{max-height:none;overflow:visible;border:0;background:transparent}
.cm2-t:not(.cm2-ct) thead{display:none}.cm2-t:not(.cm2-ct),.cm2-t:not(.cm2-ct) tbody{display:block}
.cm2-t:not(.cm2-ct) tbody tr{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px 10px;background:var(--surface);border:1px solid var(--line,#e3e8ec);border-radius:12px;padding:10px 12px;margin-bottom:8px}
.cm2-t:not(.cm2-ct) tbody tr[hidden]{display:none}
.cm2-t:not(.cm2-ct) td{border:0;padding:0;text-align:left!important;background:transparent!important}
.cm2-t:not(.cm2-ct) tbody tr.cm2-fh{display:flex;justify-content:space-between;gap:10px;background:var(--teal-tint,#e3eef2);padding:8px 12px;margin:14px 0 8px}.cm2-t:not(.cm2-ct) tr.cm2-fh td:empty{display:none}
.cm2-prv tr.cm2-fh td:nth-child(n+2):not(:nth-child(5)){display:none}.cm2-prv tr.cm2-fh td:nth-child(5)::before{content:'Previsão ';font-weight:400;color:var(--muted);font-size:11px}.cm2-mes tr.cm2-fh td:nth-child(n+2):not(:nth-child(3)){display:none}.cm2-mes tr.cm2-fh td:nth-child(3)::before{content:'Vendido ';font-weight:400;color:var(--muted);font-size:11px}
.cm2-mes tfoot td:nth-child(2)::before{content:'Previsto ';color:var(--muted);font-weight:400}.cm2-mes tfoot td:nth-child(3)::before{content:'Vendido ';color:var(--muted);font-weight:400}.cm2-mes tfoot td:nth-child(4)::before{content:'Dif. ';color:var(--muted);font-weight:400}
.cm2-t:not(.cm2-ct) tbody tr[data-b] td:nth-child(1){grid-column:1/-1}.cm2-t:not(.cm2-ct) tbody tr[data-b] td:nth-child(2){grid-column:1/-1;margin-top:-4px}
.cm2-t:not(.cm2-ct) tbody tr[data-b] td.n::before{display:block;font-size:10.5px;color:var(--muted);text-transform:uppercase;letter-spacing:.03em;font-weight:600}
.cm2-prv tbody tr[data-b] td:nth-child(3){display:none}.cm2-prv tbody tr[data-b] td:nth-child(4)::before{content:'Média 3 m'}.cm2-prv tbody tr[data-b] td:nth-child(5)::before{content:'Ano passado'}
.cm2-prv tbody tr[data-b] td:nth-child(6)::before{content:'Sugestão'}.cm2-prv tbody tr[data-b] td:nth-child(7)::before{content:'Previsão'}.cm2-prv tbody tr[data-b] td:nth-child(8)::before{content:'× sugestão'}
.cm2-prv tbody tr[data-b] td:nth-child(9){grid-column:1/-1}.cm2-prv tbody tr[data-b] td:nth-child(9):empty{display:none}.cm2-prv .cm2-in{width:100%;height:40px;font-size:16px}.cm2-prv .cm2-ob{height:40px;font-size:16px}
.cm2-mes tbody tr[data-b] td:nth-child(3)::before{content:'Previsto'}.cm2-mes tbody tr[data-b] td:nth-child(4)::before{content:'Vendido'}.cm2-mes tbody tr[data-b] td:nth-child(5)::before{content:'Diferença'}.cm2-mes tbody tr[data-b] td:nth-child(6)::before{content:'% previsto'}.cm2-mes tbody tr[data-b]{grid-template-columns:1fr 1fr}
.cm2-t:not(.cm2-ct) tfoot{display:block}.cm2-t:not(.cm2-ct) tfoot tr{display:grid;grid-template-columns:1fr 1fr;gap:6px 14px;background:var(--surface);border:1px solid var(--line,#e3e8ec);border-radius:12px;padding:10px 12px}.cm2-t:not(.cm2-ct) tfoot td:first-child{grid-column:1/-1;font-size:13px}.cm2-t:not(.cm2-ct) tfoot td{border:0;padding:0}.cm2-t:not(.cm2-ct) tfoot td:empty{display:none}
.cm2-prv tfoot td:nth-child(2)::before{content:'Média ';color:var(--muted);font-weight:400}.cm2-prv tfoot td:nth-child(4)::before{content:'Sugestão ';color:var(--muted);font-weight:400}.cm2-prv tfoot td:nth-child(5)::before{content:'Previsão ';color:var(--muted);font-weight:400}.cm2-prv tfoot td:nth-child(3){display:none}
.cm2-ct{font-size:12px}.cm2-ct td,.cm2-ct th{padding:5px}.cm2-tw:has(.cm2-ct){overflow-x:auto;background:var(--surface);border:1px solid var(--line,#e3e8ec)}
.head:has(.cm2-ab){flex-wrap:wrap}.cm2-ab{width:100%}.cm2-ab button{flex:1}
}`;
  document.head.appendChild(css);

  const TELAS_C={ comprev:{ nome:'Previsão de venda', mob:'Previsão', render:vTela },
    compxf:{ nome:'Previsto × faturado', mob:'Prev.×Fat.', render:()=>vAnl('anlmes') }, comcons:{ nome:'Consulta', mob:'Consulta', render:vCons },
    comcom:{ nome:'Produção × Comercial', mob:'Mês', render:()=>vAnl('anlcom') }, comdia:{ nome:'Como foi o dia', mob:'Dia', render:()=>vAnl('anlcomdia') },
    comimp:{ nome:'Importar do Focco', mob:'Importar', render:vImp } };
  Object.values(TELAS_C).forEach(t=>{ const r=t.render; t.render=()=>{ queueMicrotask(navCom); return r(); }; });
  P.registrarModulo({ id:'comercial', nome:'Comercial', ic:'grafico', telas:TELAS_C, iniciar:()=>{} });
  window.__comercial={O,calc,lerArq,mesDe,alvo,frescor,univ};
})();
