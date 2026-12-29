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
  function calc(cp){ const k=cp+'|'+(((O.b.itens||{}).atual)||'')+'|'+(O.b.vendas?((O.b.vendas.em||'')+(O.b.vendas.ate||'')):0)+'|'+JSON.stringify(((O.b.prev||{}).mesEm)||{})+'|'+(O.hist&&O.hist.em||'')+'|'+((O.b.prev||{}).em||''); if(O._c&&O._c.k===k) return O._c;
    const h=hojeM(), u3=[1,2,3].map(i=>addM(h,-i)).reverse(), anos=[1,2,3].map(a=>addM(cp,-12*a)).filter(temMes), bm=baseDe(cp);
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
      const sn=sugNova(c,d,cp,bm,anos); s=sn.s; como=sn.como||como; /* 02/12: sugestão por dia útil */
      if(!s&&!med&&!mesmos.some(z=>z.v>0)&&!N(prevAnt[c])&&!(prevFoc&&N(prevFoc[c]))&&!sn.vb) return null;
      const fam=P.famDe?P.famDe(d,c):'Outros';
      return {c,d,fam,famN:tipoDe(c,d),v3,med,mesmos,ind,s,como,pa:N(prevAnt[c]),pf:prevFoc?(prevFoc[c]!=null?N(prevFoc[c]):0):null,kg:kgDe(d),pb:prevF(c,bm),vb:sn.vb,prodB:prodM(c,bm),est:estoq(c),vpd:sn.vpd,fat:sn.fat}; }).filter(Boolean);
    xs.sort((a,b)=>a.famN.localeCompare(b.famN,'pt-BR')||(b.med-a.med)||a.c.localeCompare(b.c));
    O._c={k,cp,u3,anos,xs,prevFoc:!!prevFoc,bm}; return O._c; }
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
  function vTela(){ liga(); const cur=hojeM();
    /* 29/12 15h01 ("tem que aparecer a previsão do mês vigente pra aprovar; ele vai até janeiro"): o gestor abre no mês que é com ele —
       o que a analista enviou (o seguinte ou o atual); se nada foi enviado, o seguinte só se a analista já começou; senão o mês vigente
       (que, com a previsão importada do Focco, mostra o previsto do sistema contra o vendido). Nunca pula para um mês que ninguém montou. */
    if(!O.cp&&vGestorPerfil()){ const prox=addM(cur,1); ligaPrev(cur); ligaPrev(prox); const Dc=O.prev[cur], Dp=O.prev[prox];
      if(Dc===undefined||Dp===undefined||!baseOk()) return '<div class="cmg"><section class="cmg-vez"><h2>Carregando…</h2></section></div>';
      O.cp=Dp&&Dp.st==='enviada'?prox:Dc&&Dc.st==='enviada'?cur:Dp&&['rascunho','devolvida','aprovada'].includes(Dp.st)?prox:cur; }
    if(!O.cp){ ligaPrev(cur); const Dc=O.prev[cur]; if(Dc===null||Dc===undefined||!baseOk()) return '<div class="head"><div><div class="eyebrow">COMERCIAL</div><h1>Previsão de venda</h1></div></div><section class="card"><div class="empty">Carregando…</div></section>';
      /* 02/12: abre no mês que ainda falta montar (o atual, se ainda não foi aprovado nem importado do Focco até o dia 20; senão o próximo) */
      const feita=['aprovada','lancada'].includes(Dc.st)||!!((((O.b.prev||{}).mes)||{})[cur]); O.cp=!feita&&+P.hojeStr().slice(8,10)<=20?cur:addM(cur,1); }
    const cp=alvo(); ligaPrev(cp);
    const topo=`<div class="head"><div><div class="eyebrow">COMERCIAL · PREVISÃO DE VENDA</div><h1>Previsão de venda</h1></div>${mesNav(cp,'cm2-mesv',addM(cur,-12),addM(cur,3))}</div>`;
    if(vGestorPerfil()&&P.cgTopo&&cp>=cur&&!O.gPl) return vGestPrev(cp);
    if(!(baseOk()&&O.histOk)) return topo+'<section class="card"><div class="empty">Carregando…</div></section>';
    return topo+(perfil()==='comgestor'?'':avisoDados())+(detAgora()?(vGestor()?'<div class="cm2-bar cmg-pl"><button class="lnk" data-act="cm2-vdet">Ver como a planilha ›</button></div>':'')+vPrev3(cp):(O.gPl&&vGestorPerfil()?'<div class="cm2-bar cmg-pl"><button class="lnk" data-act="cmg-cards">‹ Voltar para os tipos</button></div>':'')+vPlan(cp)); }

  /* 29/12 14h07 ("a aba Previsão ainda não foi ajustada"): a Previsão do gestor no mesmo jeito de app do Hoje — cabeçalho petróleo com o mês
     (‹ ›), o total em toneladas, a diferença para o mês base por dia útil e quantos itens a analista ajustou; o que é com ele (Aprovar /
     Devolver grandes, no corpo e não numa barra presa que cobria a barra de baixo); um cartão por tipo com a foto do item que mais pesa,
     as toneladas, ▲▼ contra a referência e as duas barras; tocar abre a folha de baixo com os itens. "Ver como a planilha" continua (O.gPl). */
  function vGestPrev(cp){ const cur=hojeM(), D=O.prev[cp], ml=MESL[+cp.slice(5,7)-1], Ml=ml.replace(/^./,x=>x.toUpperCase());
    const nav=`<div class="cgp-mn"><button data-act="cm2-mesv" data-v="${addM(cp,-1)}" ${addM(cp,-1)<cur?'disabled':''} aria-label="Mês anterior">‹</button><b>${esc(Ml)} de ${cp.slice(0,4)}</b><button data-act="cm2-mesv" data-v="${addM(cp,1)}" ${addM(cp,1)>addM(cur,3)?'disabled':''} aria-label="Próximo mês">›</button></div>`;
    if(baseOk()&&O.histOk&&cp<=cur&&prevImp(cp)) return vGestMesF(cp,nav);
    if(D===null||D===undefined||!(baseOk()&&O.histOk)) return `<div class="cmg">${P.cgTopo('Previsão de venda',{sub:'Comercial',live:false,extra:nav})}<section class="cmg-vez"><h2>Carregando…</h2></section></div>`;
    const C=calc(cp), st=D.st||'', a1=C.anos[0], duA=duM(cp), duB=duM(C.bm), ref=a1||C.bm, rl=mC(ref);
    /* 29/12 14h24 ("não explica que o número é sugestão"): previsto = o que a analista pôs (em branco conta ZERO, como no envio); a sugestão do painel aparece à parte */
    const xs=C.xs.map(r=>{ const v=val(D,r); return {r,v,pv:v!=null?v:0,vz:v==null,mud:v!=null&&v!==r.s,o:((D.itens||{})[r.c]||{}).o||''}; });
    const kgP=z=>z.pv*kgIt(z.r), kgS=z=>N(z.r.s)*kgIt(z.r);
    const tK=xs.reduce((a,z)=>a+kgP(z),0), tS=xs.reduce((a,z)=>a+kgS(z),0), tB=xs.reduce((a,z)=>a+N(z.r.vb)*kgIt(z.r),0), nAj=xs.filter(z=>z.mud).length, nVz=xs.filter(z=>z.vz).length, nIg=xs.filter(z=>!z.vz&&!z.mud).length;
    const nada=nVz===xs.length;
    const dv=tB>0&&duA&&duB&&!nada?Math.round(((tK/duA)/(tB/duB)-1)*100):null;
    const hero=nav+`<div class="cgx-nums"><div><b>${nada?'—':tFmt(tK)+' t'}</b><span>${nada?'analista ainda não preencheu':'previsto pela analista'}</span></div><div><b>${tFmt(tS)} t</b><span>sugestão do painel</span></div><div><b>${dv==null?'—':(dv>0?'+':'')+dv+'%'}</b><span>vs ${esc(mC(C.bm))} por dia útil</span></div></div>`;
    let vez;
    if(st==='enviada'&&gestor()) vez=`<section class="cgp-ap"><div class="cgp-apt"><span class="cmg-fxi" aria-hidden="true">${P.ic('calendario',22)}</span><div><b>Esperando sua aprovação</b><small>A analista enviou${D.enviada&&D.enviada.em?' '+esc(String(P.dia(D.enviada.em)).toLowerCase()):''}. Confira os tipos abaixo.</small></div></div>
      ${nVz?`<p class="cgp-avz"><b>${nVz} ${nVz===1?'item está':'itens estão'} em branco</b> e ${nVz===1?'conta':'contam'} como zero na previsão.</p>`:''}
      <div class="cmg-bts"><button class="cmg-bt ok" data-act="cm2-apr" data-cmg-cp="${cp}">✓ Aprovar</button><button class="cmg-bt no" data-act="cm2-dev" data-cmg-cp="${cp}">Devolver</button></div></section>`;
    else { const [t,sb,c]=st==='devolvida'?['Devolvida para a analista',D.devolvida&&D.devolvida.mot?'Motivo: '+D.devolvida.mot:'Esperando ela corrigir e mandar de novo.','w']:st==='aprovada'?['Aprovada','Falta a analista lançar no Focco.','ok']:st==='lancada'?['Lançada no Focco','Tudo certo para '+ml+'.','ok']:['A analista está montando','Quando ela enviar, aparece aqui para você aprovar.',''];
      vez=`<div class="cmg-fx ${c==='ok'?'ok':''} ${c==='w'?'cgp-w':''}" role="status"><span class="cmg-fxi" aria-hidden="true">${c==='ok'?'✓':c==='w'?'↺':'…'}</span><span class="cmg-fxt"><b>${esc(t)}</b><small>${esc(sb)}</small></span></div>`; }
    /* o que é a sugestão, em palavras simples */
    const exp=`<details class="cgp-ex"><summary><span class="cgp-exi" aria-hidden="true">?</span><span><b>O que é a sugestão do painel?</b><small>${nada?'Por enquanto só existe a sugestão.':`${nIg} ${nIg===1?'item igual':'itens iguais'} à sugestão · ${nAj} ${nAj===1?'trocado':'trocados'} pela analista${nVz?' · '+nVz+' em branco':''}`}</small></span></summary>
      <p>É uma conta automática: quanto cada item vendeu <b>por dia útil em ${esc(MESL[+C.bm.slice(5,7)-1])}</b>, vezes os <b>${duA} dias úteis de ${esc(ml)}</b>, corrigido pelo jeito que ${esc(ml)} costuma vender nos anos anteriores.</p>
      <p>A analista olha essa conta e <b>troca quando sabe de algo</b> (uma obra grande, um cliente novo, falta de produto). O que vale é o número dela: <b>item em branco conta como zero</b>.</p></details>`;
    /* como está o mês corrente (vendas do Extrato importado: mostra até quando) */
    let mes=''; try{ const A=acomp(cur), R=A.R, tv=A.L.reduce((a,o)=>a+N(o.v),0), tp=A.L.reduce((a,o)=>a+N(o.p),0);
      if(tp||tv){ const pc=tp?Math.round(tv/tp*100):null, esp=Math.round((R.fr||0)*100), rt=tp&&R.fr?tv/(tp*R.fr):null, tom=rt==null?'':rt>=1.15?'info':rt<=.85?'warn':'ok', ate=R.ate||'', vel=ate?Math.round((new Date(P.hojeStr()+'T12:00:00')-new Date(ate+'T12:00:00'))/864e5):99, Mc=MESL[+cur.slice(5,7)-1];
        mes=`<div class="cgx-h"><h2>Como está ${esc(Mc)}</h2></div><button class="cgp-mes ${vel>2?'vel':tom}" ${prevImp(cur)?`data-act="cm2-mesv" data-v="${cur}"`:'data-go="compxf"'}><span class="cgp-mt"><b>${pc==null?'—':pc+'%'}</b><span>${fN(tv)} de ${tp?fN(tp)+' sacos previstos':'— (sem previsão)'}</span></span>
          ${tp?`<span class="cgp-pg"><i style="width:${Math.min(100,pc)}%"></i><u style="left:${Math.min(100,esp)}%" aria-hidden="true"></u></span><span class="cgp-pgl"><span>${esc(rt==null?'':rt>=1.15?'Vendendo mais que o esperado':rt<=.85?'Vendendo menos que o esperado':'Vendendo o esperado')}</span><span>hoje deveria estar em ${esp}%</span></span>`:''}
          <small class="cgp-ate">${vel>2?`⚠ Vendas só até ${esc(P.dm(ate)||'—')}: falta importar o Extrato do Focco, o número está atrasado.`:`Vendas até ${esc(P.dm(ate))} · ${R.pas} de ${R.tot} dias úteis`}</small></button>`; } }catch(e){ console.warn('[cgp] mês',e); }
    const tipos=[...new Set(xs.map(z=>z.r.famN))].map(t=>{ const g=xs.filter(z=>z.r.famN===t), kg=g.reduce((a,z)=>a+kgP(z),0), ks=g.reduce((a,z)=>a+kgS(z),0), kr=g.reduce((a,z)=>a+N(a1?vend(z.r.c,a1):z.r.vb)*kgIt(z.r),0), top=g.slice().sort((a,b)=>kgS(b)-kgS(a))[0];
      return {t,g,kg,ks,kr,na:g.filter(z=>z.mud).length,nz:g.filter(z=>z.vz).length,top,d:kr>0&&kg>0&&kg/kr>=1/3&&kg/kr<=3?Math.round((kg/kr-1)*100):null}; }).sort((a,b)=>Math.max(b.kg,b.ks)-Math.max(a.kg,a.ks));
    const fot=z=>P.cgFoto?P.cgFoto(z.r.c,z.r.d,'cgx-itf'):'';
    const cards=`<div class="cgx-h"><h2>Por tipo de produto</h2></div><div class="cgp-ts">${tipos.map(x=>{ const m=Math.max(x.kg,x.kr,x.ks,1);
      return `<button class="cgp-t" data-act="cm3-gt" data-v="${esc(x.t)}" aria-label="Ver os itens de ${esc(x.t)}">${fot(x.top)}<span class="cgp-tm"><span class="cgp-th"><b>${esc(P.cgTit?P.cgTit(x.t):x.t)}</b><strong>${x.nz===x.g.length?'—':tFmt(x.kg)+' t'}</strong></span>
        <span class="cgp-tc">${x.d!=null?`<em class="${x.d>0?'up':x.d<0?'dn':''}">${x.d>0?'▲':x.d<0?'▼':'='} ${Math.abs(x.d)}% vs ${esc(rl)}</em>`:''}${x.na?`<em class="aj">${x.na} trocado${x.na>1?'s':''} pela analista</em>`:''}${x.nz?`<em class="vz">${x.nz} em branco</em>`:''}<small>sugestão ${tFmt(x.ks)} t</small></span>
        <span class="cgp-bs"><i class="r" style="width:${x.kr/m*100}%"></i><i class="p" style="width:${x.kg/m*100}%"></i></span></span><span class="cgp-ch" aria-hidden="true">›</span></button>`; }).join('')}</div>
      <p class="cgp-lg"><i class="r"></i> ${esc(rl)} (vendido) <i class="p"></i> ${esc(mC(cp))} (previsto pela analista)</p>`;
    let folha='';
    if(O.gf){ const sel=xs.filter(z=>(O.gf==='tipo'&&z.r.famN===O.gt)||(O.gf==='aj'&&z.mud)), tit=O.gf==='tipo'?(P.cgTit?P.cgTit(O.gt):O.gt):'Trocados pela analista';
      folha=`<div class="cgx-sh" role="dialog" aria-modal="true" aria-label="${esc(tit)}"><button class="cgx-shb" data-act="cm3-gf" data-v="" aria-label="Fechar"></button><div class="cgx-shc"><span class="cgx-gr" aria-hidden="true"></span>
        <div class="cgx-shh"><div><small>Previsão de ${esc(ml)} · ${sel.length} ${sel.length===1?'item':'itens'}</small><h2>${esc(tit)}</h2></div><button class="cgx-x" data-act="cm3-gf" data-v="">Fechar</button></div>
        <div class="cgx-its">${sel.sort((a,b)=>kgS(b)-kgS(a)).map(z=>{ const r=a1?vend(z.r.c,a1):N(z.r.vb), lab=z.vz?['em branco','vz']:z.mud?['trocado pela analista','aj']:['igual à sugestão','ok'];
          return `<div class="cgx-it cgp-it">${fot(z)}<span class="cgx-itn"><b>${esc(P.cgTit?P.cgTit(z.r.d):z.r.d)}</b><small>${esc(rl)}: ${r==null?'—':fN(r)} vendidos · sugestão ${fN(z.r.s)}</small><em class="cgp-lb ${lab[1]}">${lab[0]}</em>${z.mud&&z.o?`<small class="cgp-mot">Motivo: ${esc(z.o)}</small>`:''}</span><span class="cgx-itq"><b>${z.vz?'0':fN(z.pv)}</b><small>previsto</small></span></div>`; }).join('')||'<p class="cgx-vz">Nenhum item.</p>'}</div></div></div>`; }
    const pl=`<button class="cgx-mais" data-act="cmg-pl">Ver como a planilha ›</button>`;
    return `<div class="cmg">${P.cgTopo('Previsão de venda',{sub:'Comercial',live:false,extra:hero})}${vez}${exp}${mes}${cards}${pl}${folha}</div>`; }

  /* 29/12 14h51 ("em dezembro deveria puxar a previsão que importamos do sistema, pois ela é que é válida; a sugestão não é tão importante
     como o real"): no mês corrente (e em mês já passado) com a previsão importada do Focco (RPRE0301, O.b.prev.mes), a Previsão do gestor
     mostra essa previsão contra o vendido de verdade (Extrato), sem sugestão: placas previsto do sistema · vendido · % do previsto; o ritmo;
     um cartão por tipo com vendido de previsto e a frase com cor; a folha com os itens. */
  const prevImp=m=>{ const pm=((((O.b||{}).prev||{}).mes)||{})[m]; return !!(pm&&Object.keys(pm).length); };
  function vGestMesF(cp,nav){ const cur=hojeM(), A=acomp(cp), R=A.R, L=A.L, ml=MESL[+cp.slice(5,7)-1], fech=cp<cur||R.fech;
    const tp=L.reduce((a,o)=>a+N(o.p),0), tv=L.reduce((a,o)=>a+N(o.v),0), pc=tp?Math.round(tv/tp*100):null, esp=Math.round((R.fr||0)*100);
    const ate=R.ate||'', vel=!fech&&ate?Math.round((new Date(P.hojeStr()+'T12:00:00')-new Date(ate+'T12:00:00'))/864e5):0;
    const rt=tp&&R.fr&&!fech&&R.pas>=3?tv/(tp*R.fr):fech&&tp?tv/tp:null, tom=rt==null?'':rt>=1.15?'info':rt<=.85?'warn':'ok';
    const frase=rt==null?(R.pas?'O mês está começando':'O mês ainda não começou'):fech?(rt>=1.15?'Vendeu mais que o previsto':rt<=.85?'Vendeu menos que o previsto':'Vendeu o previsto'):(rt>=1.15?'Vendendo mais que o esperado':rt<=.85?'Vendendo menos que o esperado':'Vendendo o esperado');
    const hero=nav+`<div class="cgx-nums"><div><b>${fN(tp)}</b><span>previsto no sistema (sacos)</span></div><div><b>${fN(tv)}</b><span>vendido${ate?' até '+esc(P.dm(ate)):''}</span></div><div><b>${pc==null?'—':pc+'%'}</b><span>do previsto</span></div></div>`;
    const info=`<div class="cmg-fx cgp-f" role="note"><span class="cmg-fxi" aria-hidden="true">✓</span><span class="cmg-fxt"><b>Previsão do sistema (Focco)</b><small>É a previsão que vale para ${esc(ml)}: a que foi importada do Focco. Aqui ela é comparada com o que foi vendido de verdade.</small></span></div>`;
    const mes=`<button class="cgp-mes ${vel>2?'vel':tom}" data-go="compxf"><span class="cgp-mt"><b>${pc==null?'—':pc+'%'}</b><span>${fN(tv)} de ${fN(tp)} sacos previstos</span></span>
      ${tp?`<span class="cgp-pg"><i style="width:${Math.min(100,pc||0)}%"></i>${!fech?`<u style="left:${Math.min(100,esp)}%" aria-hidden="true"></u>`:''}</span><span class="cgp-pgl"><span>${esc(frase)}</span><span>${fech?'mês fechado':'hoje deveria estar em '+esp+'%'}</span></span>`:''}
      <small class="cgp-ate">${vel>2?`⚠ Vendas só até ${esc(P.dm(ate)||'—')}: falta importar o Extrato do Focco, o número está atrasado.`:ate?`Vendas até ${esc(P.dm(ate))}${fech?'':' · '+R.pas+' de '+R.tot+' dias úteis'}`:''}</small></button>`;
    const fams=[...new Set(L.map(o=>o.x.famN))].map(f=>{ const g=L.filter(o=>o.x.famN===f), p=g.reduce((a,o)=>a+N(o.p),0), v=g.reduce((a,o)=>a+N(o.v),0), e=g.reduce((a,o)=>a+N(o.esp),0); return {f,g,p,v,e,top:g.slice().sort((a,b)=>N(b.p)-N(a.p))[0]}; }).sort((a,b)=>b.p-a.p||b.v-a.v);
    const jz=x=>{ if(!x.p) return ['Sem previsão','']; const r=fech?x.v/x.p:(R.pas>=3&&x.e?x.v/x.e:null); if(r==null) return ['Mês começando','']; return r>=1.15?[fech?'Vendeu mais':'Acima do esperado','up']:r<=.85?[fech?'Vendeu menos':'Abaixo do esperado','dn']:[fech?'Vendeu o previsto':'No esperado','ok']; };
    const fot=o=>P.cgFoto&&o?P.cgFoto(o.x.c,o.x.d,'cgx-itf'):'';
    const cards=`<div class="cgx-h"><h2>Por tipo de produto</h2></div><div class="cgp-ts">${fams.map(x=>{ const [t,c]=jz(x), pcx=x.p?Math.round(x.v/x.p*100):null;
      return `<button class="cgp-t" data-act="cm3-gt" data-v="${esc(x.f)}" aria-label="Ver os itens de ${esc(x.f)}">${fot(x.top)}<span class="cgp-tm"><span class="cgp-th"><b>${esc(P.cgTit?P.cgTit(x.f):x.f)}</b><strong>${pcx==null?'—':pcx+'%'}</strong></span>
        <span class="cgp-tc"><em class="${c}">${esc(t)}</em><small>${fN(x.v)} de ${x.p?fN(x.p):'—'} sacos</small></span>
        <span class="cgp-pg cgp-pgt"><i style="width:${x.p?Math.min(100,x.v/x.p*100):0}%"></i>${!fech&&x.p?`<u style="left:${Math.min(100,esp)}%" aria-hidden="true"></u>`:''}</span></span><span class="cgp-ch" aria-hidden="true">›</span></button>`; }).join('')||'<p class="cgx-vz">Sem previsão nem venda neste mês.</p>'}</div>`;
    let folha='';
    if(O.gf==='tipo'){ const sel=L.filter(o=>o.x.famN===O.gt).sort((a,b)=>N(b.p)-N(a.p)), tit=P.cgTit?P.cgTit(O.gt):O.gt;
      folha=`<div class="cgx-sh" role="dialog" aria-modal="true" aria-label="${esc(tit)}"><button class="cgx-shb" data-act="cm3-gf" data-v="" aria-label="Fechar"></button><div class="cgx-shc"><span class="cgx-gr" aria-hidden="true"></span>
        <div class="cgx-shh"><div><small>${esc(ml.replace(/^./,x=>x.toUpperCase()))} · previsão do sistema</small><h2>${esc(tit)}</h2></div><button class="cgx-x" data-act="cm3-gf" data-v="">Fechar</button></div>
        <div class="cgx-its">${sel.map(o=>{ const pcx=N(o.p)?Math.round(N(o.v)/N(o.p)*100):null;
          return `<div class="cgx-it cgp-it">${fot(o)}<span class="cgx-itn"><b>${esc(P.cgTit?P.cgTit(o.x.d):o.x.d)}</b><small>previsto ${o.p==null?'—':fN(o.p)} · vendido ${fN(N(o.v))}</small><em class="cgp-lb ${o.sit==='acima'?'ok':o.sit==='abaixo'?'vz':''}">${esc(o.st)}</em></span><span class="cgx-itq"><b>${pcx==null?'—':pcx+'%'}</b><small>do previsto</small></span></div>`; }).join('')||'<p class="cgx-vz">Nenhum item.</p>'}</div></div></div>`; }
    return `<div class="cmg">${P.cgTopo('Previsão de venda',{sub:'Comercial',live:false,extra:hero})}${info}${mes}${cards}${folha}</div>`; }
  /* 29/12: o gestor comercial no celular e no tablet abre a previsão nos cartões por tipo; "ver a planilha" troca */
  function detAgora(){ if(O.det!=null) return !!O.det; try{ return perfil()==='comgestor'&&!P.dono()&&matchMedia('(max-width:1100px)').matches; }catch(e){ return false; } }

  function vPrev(cp){ const D=O.prev[cp]; if(D===null||D===undefined) return '<section class="card"><div class="empty">Carregando…</div></section>';
    const C=calc(cp), st=D.st||'', ed=podeEd(D), [stT,stC]=ST[st]||ST[''], q=O.q.trim().toLowerCase();
    const meses=[-1,0,1,2,3].map(k=>addM(hojeM(),k));
    const fams=[...new Set(C.xs.map(r=>r.famN))];
    const tot={s:0,v:0,pa:0,med:0,ano:0,vAno:0,nAno:0,t:0,n:0,alt:0}; C.xs.forEach(r=>{ const v=val(D,r); tot.s+=r.s; tot.v+=v!=null?v:0; tot.pa+=r.pa; tot.med+=r.med; if(r.mesmos[0]&&r.mesmos[0].m===C.anos[0]){ tot.ano+=N(r.mesmos[0].v); tot.vAno+=v!=null?v:0; tot.nAno++; } tot.t+=(v!=null?v:0)*r.kg; if(v!=null){ tot.n++; if(v!==r.s) tot.alt++; } });
    const anoT=C.anos[0]?mC(C.anos[0]):'';
    const pc=(a,b)=>b?Math.round((a/b-1)*100):null, sg=x=>x==null?'':(x>0?'+':'')+x+'%';
    const nums=P.ui.nums([{r:'Previsão de '+mC(cp),v:tot.n?fN(tot.v)+' sc':'—',s:tot.n?fT(tot.t)+' t · '+tot.n+' de '+C.xs.length+' itens preenchidos':'nenhum item preenchido ainda'},{r:'Sugestão do painel',v:fN(tot.s)+' sc',s:tot.alt?tot.alt+' item(ns) ajustado(s)':'sem ajustes'},
      {r:'Média dos 3 últimos meses',v:fN(tot.med)+' sc',s:C.u3.map(mC).join(' · ')},{r:anoT?mC(C.anos[0])+' (ano passado)':'Ano passado',v:anoT?fN(tot.ano)+' sc':'—',s:anoT?(!tot.nAno?'nenhum item com histórico':!tot.n?'preencha a previsão para comparar':'previsão '+sg(pc(tot.vAno,tot.ano))+' nos '+tot.nAno+' item(ns) com histórico'):'importe o histórico'}]);
    const barra=`<div class="cm2-bar"><input id="cm2-q" class="txt" placeholder="Procurar item…" value="${esc(O.q)}" autocomplete="off"><select id="cm2-fam"><option value="">Todas as famílias</option>${fams.map(f=>`<option ${O.fam===f?'selected':''}>${esc(f)}</option>`).join('')}</select>
      <select id="cm2-so"><option value="">Todos os itens</option><option value="alt" ${O.so==='alt'?'selected':''}>Só os ajustados</option><option value="vaz" ${O.so==='vaz'?'selected':''}>Só sem previsão</option></select>
      <span class="cm2-sp"></span><button class="btn sec" data-act="cm2-xls">Excel</button><button class="btn sec" data-act="cm2-pdf">PDF</button></div>`;
    const sit=`<div class="cm2-st ${stC}"><div>${passos(D,C)}<p class="cm2-oq"><b>${esc(stT)}.</b> ${esc(oQueFazer(D,C,cp))}</p>${stInfo(D)}</div><div class="cm2-sta">${stAcoes(D,cp,C,tot)}</div></div>`;
    let corpo=''; fams.filter(f=>!O.fam||O.fam===f).forEach(f=>{ const rs=C.xs.filter(r=>r.famN===f).filter(r=>{ const v=val(D,r); if(O.so==='alt'&&!(v!=null&&v!==r.s)) return false; if(O.so==='vaz'&&v!=null) return false; return !q||(r.c+' '+r.d).toLowerCase().includes(q); });
      if(!rs.length) return; const tf={s:0,v:0,med:0,ano:0,nA:0,n:0}; rs.forEach(r=>{ const v=val(D,r); tf.s+=r.s; tf.v+=v!=null?v:0; if(v!=null) tf.n++; tf.med+=r.med; if(r.mesmos[0]&&r.mesmos[0].m===C.anos[0]){ tf.ano+=N(r.mesmos[0].v); tf.nA++; } });
      corpo+=`<tr class="cm2-fh"><td colspan="3">${esc(f)} <small>${rs.length} ${rs.length===1?'item':'itens'}</small></td><td class="n">${fN(tf.med)}</td><td class="n">${anoT&&tf.nA?fN(tf.ano):'—'}</td><td class="n">${fN(tf.s)}</td><td class="n"><b>${tf.n?fN(tf.v):'—'}</b></td><td class="n">${tf.n?sg(pc(tf.v,tf.s)):''}</td><td></td></tr>`;
      corpo+=rs.map(r=>{ const v=val(D,r), it=(D.itens||{})[r.c]||{}, dif=v!=null&&r.s?pc(v,r.s):null;
        return `<tr data-b="${esc((r.c+' '+r.d).toLowerCase())}"><td><code>${esc(r.c)}</code></td><td class="cm2-d">${esc(r.d)}<small>${esc(r.como)}</small></td>
          <td class="cm2-v3">${r.v3.map((x,i)=>`<span title="${mC(C.u3[i])}">${x==null?'—':fN(x)}</span>`).join('')}</td><td class="n">${fN(r.med)}</td>
          <td class="n">${r.mesmos.length?r.mesmos.map((z,i)=>`<span${i?' class="cm2-an"':''} title="${mC(z.m)}">${fN(z.v)}</span>`).join(''):'—'}</td>
          <td class="n cm2-sg">${fN(r.s)}${ed?` <button class="lnk" data-act="cm2-usa" data-v="${esc(r.c)}" title="Usar a sugestão">usar</button>`:''}</td>
          <td class="n">${ed?`<input class="cm2-in" data-c="${esc(r.c)}" inputmode="numeric" value="${v==null?'':v}" placeholder="—">`:`<b>${v==null?'—':fN(v)}</b>`}${C.prevFoc&&r.pf!=null&&v!=null&&r.pf!==v&&['aprovada','lancada'].includes(st)?`<small class="cm2-foc">Focco: ${fN(r.pf)}</small>`:''}</td>
          <td class="n ${dif>15?'cm2-up':dif<-15?'cm2-dn':''}">${sg(dif)}</td>
          <td>${ed?`<input class="cm2-ob" data-c="${esc(r.c)}" value="${esc(it.o||'')}" placeholder="motivo do ajuste">`:esc(it.o||'')}</td></tr>`; }).join(''); });
    const tab=`<div class="cm2-tw"><table class="cm2-t cm2-prv"><thead><tr><th>Código</th><th>Produto</th><th>${C.u3.map(mC).join(' · ')}</th><th class="n">Média 3 m</th><th class="n">${anoT||'Ano passado'}</th><th class="n">Sugestão</th><th class="n">Previsão</th><th class="n" title="Quanto a previsão ficou acima ou abaixo da sugestão do painel">vs. sugestão</th><th>Observação</th></tr></thead><tbody>${corpo||'<tr><td colspan="9" class="empty">Nenhum item com venda ou previsão.</td></tr>'}</tbody>
      <tfoot><tr><td colspan="3">Total</td><td class="n">${fN(tot.med)}</td><td class="n">${anoT?fN(tot.ano):''}</td><td class="n">${fN(tot.s)}</td><td class="n"><b>${tot.n?fN(tot.v):'—'}</b></td><td class="n">${tot.n?sg(pc(tot.v,tot.s)):''}</td><td></td></tr></tfoot></table></div>`;
    const sem=!C.anos.length?P.ui.aviso({tom:'info',tit:'Sem histórico de '+mC(cp).slice(0,3)+' dos anos anteriores',txt:'A sugestão está usando só a média dos 3 últimos meses. Importe o faturamento dos anos anteriores em "Importar do Focco" para a sugestão considerar a época do ano.',bts:[`<button class="btn sec" data-go="comimp">Importar histórico</button>`]}):'';
    const como=`<details class="cm2-como"><summary>Como a sugestão é calculada</summary><p>Para cada item: <b>média do que vendeu nos 3 últimos meses fechados</b> (${C.u3.map(mC).join(', ')}) × <b>índice do mês</b>. O índice compara como ${MESL[+cp.slice(5,7)-1]} vendeu, nos anos anteriores${C.anos.length?' ('+C.anos.map(m=>m.slice(0,4)).join(', ')+')':''}, em relação aos 3 meses antes dele (fica entre 0,5 e 2). Sem venda recente, usa a média de ${MESL[+cp.slice(5,7)-1]} nos anos anteriores. Vendido = faturamento (NFS) do Focco. Premix e ensacado não entram.</p></details>`;
    return `<div class="cm2">${nums}${sit}${sem}${barra}${tab}${como}</div>`; }
  function stInfo(D){ const t=[]; if(D.enviada) t.push('enviada por '+esc(D.enviada.por||'')+' em '+P.dia(D.enviada.em)); if(D.devolvida&&D.st==='devolvida') t.push('devolvida por '+esc(D.devolvida.por||'')+': “'+esc(D.devolvida.mot||'')+'”'); if(D.aprovada&&['aprovada','lancada'].includes(D.st)) t.push('aprovada por '+esc(D.aprovada.por||'')+' em '+P.dia(D.aprovada.em)); if(D.lancada&&D.st==='lancada') t.push('lançada por '+esc(D.lancada.por||'')+' em '+P.dia(D.lancada.em));
    return t.length?`<small>${t.join(' · ')}</small>`:''; }
  function stAcoes(D,cp,C,tot){ const st=D.st||'', b=[];
    if(analista()&&!(vGestor()&&!P.dono())&&['','rascunho','devolvida'].includes(st)){ b.push(P.ui.bt('Preencher com a sugestão','cm2-usavaz',{sec:true})); b.push(P.ui.bt('Enviar ao gestor','cm2-env')); }
    if(gestor()&&st==='enviada'){ b.push(P.ui.bt('Devolver','cm2-dev',{sec:true})); b.push(P.ui.bt('Aprovar','cm2-apr')); }
    if(analista()&&!(vGestor()&&!P.dono())&&st==='aprovada'){ b.push(P.ui.bt('PDF para lançar no Focco','cm2-pdf',{sec:true})); b.push(P.ui.bt('Excel','cm2-xls',{sec:true})); b.push(P.ui.bt('Já lancei no Focco','cm2-lan')); }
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
      dica:!V.ate?'Importe o Extrato do Focco.':atr>=1?(atr>1?'Faltam ':'Falta ')+atr+' dia'+(atr>1?'s':'')+' úte'+(atr>1?'is':'l')+' de faturamento. Importe o Extrato de novo.':'Em dia: tem o faturamento até o último dia útil.'});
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
    const its=[...cods].map(c=>{ const d=descDe(c); if(ehInt(c,d)) return null; const fam=P.famDe?P.famDe(d,c):'Outros'; return {c,d,fam,famN:tipoDe(c,d)}; }).filter(Boolean).sort((a,b)=>a.c.localeCompare(b.c));
    O._u={k,its,ms:[...ms].filter(m=>/^\d{4}-\d{2}$/.test(m)).sort()}; return O._u; }
  const prevF=(c,m)=>{ const pm=((((O.b||{}).prev||{}).mes)||{})[m]; return pm&&pm[c]!=null?N(pm[c]):null; };
  function vCons(){ liga(); const topo=`<div class="head"><div><div class="eyebrow">COMERCIAL</div><h1>Consulta</h1><div class="sub">O que cada produto vendeu mês a mês, em todos os anos, e tudo o que saiu num mês.</div></div>
      <div class="cm2-ab">${[['prod','Por produto'],['mes','Por mês']].map(([k,t])=>`<button class="${(O.cs||'prod')===k?'on':''}" data-act="cm2-cs" data-v="${k}">${t}</button>`).join('')}</div></div>`;
    if(!(baseOk()&&O.histOk)) return topo+'<section class="card"><div class="empty">Carregando…</div></section>';
    return topo+avisoDados()+((O.cs||'prod')==='mes'?vConsMes():vConsProd()); }
  function vConsProd(){ const U=univ(), it=U.its.find(x=>x.c===O.cc), cur=hojeM();
    const busca=`<div class="cm2-cb"><input id="cm2-cq" class="txt" placeholder="Procurar produto (código ou nome)…" value="${esc(O.cq||'')}" autocomplete="off">
      <div class="cm2-res" id="cm2-res">${U.its.map(x=>`<button data-act="cm2-cc" data-v="${esc(x.c)}" data-b="${esc((x.c+' '+x.d).toLowerCase())}" hidden><code>${esc(x.c)}</code> ${esc(x.d)} <small>${esc(x.famN)}</small></button>`).join('')}</div></div>`;
    if(!it){ const f12=Array.from({length:12},(_,i)=>addM(cur,-(i+1))), tops=U.its.map(x=>({x,t:f12.reduce((a,m)=>a+N(vend(x.c,m)),0)})).filter(z=>z.t>0).sort((a,b)=>b.t-a.t).slice(0,20);
      return `<div class="cm2">${busca}${tops.length?P.ui.cartao({tit:'Os mais vendidos nos últimos 12 meses',acoes:'<small class="cm2-mu">toque para ver o produto</small>',corpo:`<ol class="cm2-tl cm2-tl2">${tops.map((z,i)=>`<li><button class="lnk" data-act="cm2-cc" data-v="${esc(z.x.c)}"><code>${esc(z.x.c)}</code></button> <span>${esc(z.x.d)}</span><b>${fN(z.t)} sc</b><small>${esc(z.x.famN)} · média ${fN(z.t/12)} por mês</small></li>`).join('')}</ol>`}):P.ui.vazio({tit:'Escolha um produto',txt:'Digite o código ou parte do nome.'})}</div>`; }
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
      corpo+=`<tr class="cm2-fh"><td colspan="2">${esc(f)} <small>${rs.length} ${rs.length===1?'item':'itens'}</small></td><td class="n">${fp?fN(fp):'—'}</td><td class="n"><b>${fN(fv)}</b></td><td class="n">${fp?fN(fv-fp):''}</td><td class="n">${fp?Math.round(fv/fp*100)+'%':''}</td></tr>`;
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
  function vAnl(v,ex){ liga(); if(!P.anl) return '<div class="empty">Indisponível.</div>'; if(!baseOk()) return '<section class="card"><div class="empty">Carregando a base…</div></section>';
    const h=P.anl.tela(v), fx=(ex||'')+avisoDados(), i=h.search(/<(section|div class="anl-kpis|div class="cm-)/); return i>0?h.slice(0,i)+fx+h.slice(i):fx+h; }

  /* ---------- 01/12 (polimento): Início, Acompanhar o mês, passos da previsão ---------- */
  const dmais=(iso,k)=>{ const d=new Date(iso+'T12:00:00'); d.setDate(d.getDate()+k); return d.toISOString().slice(0,10); };
  function ritmo(cp){ const V=(O.b||{}).vendas||{}, cur=hojeM(), ini=cp+'-01', fim=addM(cp,1)+'-01', tot=P.anl?P.anl.uteis(ini,fim):22;
    if(cp<cur) return {tot,pas:tot,fr:1,fech:true,ate:''}; if(cp>cur) return {tot,pas:0,fr:0,fech:false,ate:''};
    const ate=V.ate&&V.ate.slice(0,7)===cp?V.ate:null, pas=ate&&P.anl?Math.min(tot,P.anl.uteis(ini,dmais(ate,1))):0; return {tot,pas,fr:tot?pas/tot:0,fech:false,ate}; }
  function carteira(){ const PF=((O.b||{}).perfil||{}).l||[], h=P.hojeStr(), k=PF.length+'|'+(((O.b||{}).perfil||{}).atual||''); if(O._cart&&O._cart.k===k) return O._cart.o; const o={};
    PF.forEach(z=>{ if(z[1]!=='DC') return; const x=o[z[0]]=o[z[0]]||{q:0,venc:0}; x.q+=N(z[3]); if(z[2]&&z[2]<h) x.venc+=N(z[3]); }); O._cart={k,o}; return o; }
  const estoq=c=>{ const it=(((O.b||{}).itens||{}).l||{})[c]||{}; return N(it.a3)+N(it.a30); };
  function acomp(cp){ const U=univ(), R=ritmo(cp), CA=carteira(), out=[];
    U.its.forEach(x=>{ const p=prevF(x.c,cp), v=vend(x.c,cp); if(!N(p)&&!N(v)) return; const esp=N(p)*R.fr, ca=CA[x.c]||{q:0,venc:0}, e=estoq(x.c);
      let sit='ok', st='No ritmo'; const fim=R.fech;
      if(!N(p)){ sit='semp'; st='Sem previsão'; } else if(!R.fech&&R.pas<3){ sit='neu'; st=R.pas?'Mês começando':'Mês não começou'; } else { const r=N(v)/esp; if(r>=1.15){ sit='acima'; st=fim?'Vendeu acima':'Acima do ritmo'; } else if(r<=0.85){ sit='abaixo'; st=fim?'Vendeu abaixo':'Abaixo do ritmo'; } else st=fim?'Dentro do previsto':'No ritmo'; }
      const proj=R.fech?N(v):(R.pas>=3?N(v)/R.pas*R.tot:null);
      out.push({x,p:N(p),v:N(v),esp,pc:N(p)?Math.round(N(v)/N(p)*100):null,sit,st,proj,e,ca:ca.q,venc:ca.venc,falta:!R.fech&&ca.q>e}); });
    return {R,L:out}; }
  const SIT_T={acima:'info',abaixo:'warn',ok:'ok',semp:'',neu:''};
  function mesNav(cp,act,min,max){ const a=addM(cp,-1), b=addM(cp,1); return `<div class="cm2-mn"><button class="cm2-mnb" data-act="${act}" data-v="${a}" ${min&&a<min?'disabled':''} aria-label="Mês anterior">‹</button><span>${esc(mL(cp).replace(/^./,x=>x.toUpperCase()))}</span><button class="cm2-mnb" data-act="${act}" data-v="${b}" ${max&&b>max?'disabled':''} aria-label="Próximo mês">›</button></div>`; }
  function avisoDados(){ if(!baseOk()) return ''; const F=frescor().filter(x=>(x.k==='ext'||x.k==='prev')&&(x.tom==='warn'||x.tom==='crit')); if(!F.length) return '';
    return `<div class="cm2-ad ${F.some(x=>x.tom==='crit')?'crit':''}">${P.ic('alerta',16,2)}<span>${F.map(x=>`<b>${esc(x.t)}</b> ${esc(x.v)}`).join(' · ')}</span><button class="lnk" data-go="comimp">Importar do Focco</button></div>`; }

  function vAcomp(){ liga(); const cur=hojeM(); if(!O.acp) O.acp=cur; const cp=O.acp;
    const topo=`<div class="head"><div><div class="eyebrow">COMERCIAL</div><h1>Como está o mês</h1></div>${mesNav(cp,'cm2-acm','',cur)}</div>`;
    if(!(baseOk()&&O.histOk)) return topo+'<section class="card"><div class="empty">Carregando…</div></section>';
    if(O.acPcp) return topo+avisoDados()+`<div class="cm2-bar"><button class="btn sec" data-act="cm2-acpcp">‹ Voltar ao acompanhamento</button></div>`+P.anl.tela('anlmes');
    const {R,L}=acomp(cp), tp=L.reduce((a,z)=>a+z.p,0), tv=L.reduce((a,z)=>a+z.v,0), te=L.reduce((a,z)=>a+z.esp,0), tpj=L.reduce((a,z)=>a+N(z.proj),0), tca=L.reduce((a,z)=>a+z.ca,0);
    const n=k=>L.filter(z=>z.sit===k).length, nf=L.filter(z=>z.falta).length;
    if(!L.length) return topo+avisoDados()+P.ui.vazio({tit:'Sem previsão nem venda em '+mL(cp),txt:'Importe a previsão do Focco (RPRE0301) e o Extrato em Importar do Focco.',bts:[`<button class="btn" data-go="comimp">Importar do Focco</button>`]});
    const pct=(a,b)=>b?Math.round(a/b*100)+'%':'—';
    const nums=P.ui.nums([{r:'Vendido'+(R.ate?' até '+P.dm(R.ate):''),v:fN(tv)+' sc',s:'de '+fN(tp)+' previstos · '+pct(tv,tp)},
      R.fech?{r:'Resultado do mês',v:pct(tv,tp),s:n('abaixo')+' itens abaixo · '+n('acima')+' acima',tom:tv<tp*0.85?'warn':''}:R.pas<3?{r:'Esperado até agora',v:'—',s:R.pas+' de '+R.tot+' dias úteis · conta a partir do 3º'}:{r:'Esperado até agora',v:fN(te)+' sc',s:R.pas+' de '+R.tot+' dias úteis · '+pct(tv,te)+' do esperado',tom:te&&tv<te*0.85?'warn':''},
      R.fech?{r:'Itens vendidos sem previsão',v:String(n('semp')),s:'itens'}:R.pas<3?{r:'Se continuar assim',v:'—',s:'aparece a partir do 3º dia útil'}:{r:'Se continuar assim',v:fN(tpj)+' sc',s:pct(tpj,tp)+' do previsto no fim do mês'},
      {r:'Pedidos em carteira',v:fN(tca)+' sc',s:nf?nf+' itens com pedido maior que o estoque':'o estoque cobre os pedidos',tom:nf?'crit':''}]);
    const fams=[...new Set(L.map(z=>z.x.famN))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
    const fb=`<div class="cm2-fb">${fams.map(f=>{ const zs=L.filter(z=>z.x.famN===f), p=zs.reduce((a,z)=>a+z.p,0), v=zs.reduce((a,z)=>a+z.v,0), w=p?Math.min(100,v/p*100):100, ok=!p||R.fech||R.pas<3||v>=p*R.fr*0.85;
      return `<button class="cm2-fbi ${O.afam===f?'on':''}" data-act="cm2-afam" data-v="${esc(f)}"><span class="cm2-fbn">${esc(f)}</span><span class="cm2-fbb"><i class="${ok?'':'w'}" style="width:${w}%"></i>${p&&R.pas>=3&&R.fr<1?`<em style="left:${R.fr*100}%"></em>`:''}</span><span class="cm2-fbv">${fN(v)} <small>de ${p?fN(p):'—'}</small> <b>${p?Math.round(v/p*100)+'%':''}</b></span></button>`; }).join('')}</div>`;
    const ch=[['','Todos',L.length],['abaixo',R.fech?'Vendeu abaixo':'Abaixo do ritmo',n('abaixo')],['acima',R.fech?'Vendeu acima':'Acima do ritmo',n('acima')],['semp','Sem previsão',n('semp')]].concat(R.fech?[]:[['falta','Pedido maior que o estoque',nf]]);
    const barra=`<div class="cm2-bar"><div class="cm2-chips">${ch.map(([k,t,q])=>`<button class="cm2-chip ${(O.af||'')===k?'on':''} ${k==='falta'&&q?'crit':''}" data-act="cm2-af" data-v="${k}">${esc(t)} <b>${q}</b></button>`).join('')}</div><input id="cm2-aq" class="txt" placeholder="Procurar item…" value="${esc(O.aq||'')}" autocomplete="off"><span class="cm2-sp"></span><button class="btn sec" data-act="cm2-axls">Excel</button></div>`;
    const q=String(O.aq||'').trim().toLowerCase(), sel=L.filter(z=>(!O.afam||z.x.famN===O.afam)&&(!O.af||(O.af==='falta'?z.falta:z.sit===O.af)));
    let corpo=''; fams.forEach(f=>{ const rs=sel.filter(z=>z.x.famN===f).sort((a,b)=>b.p-a.p||b.v-a.v); if(!rs.length) return;
      corpo+=`<tr class="cm2-fh"><td colspan="2">${esc(f)} <small>${rs.length} ${rs.length===1?'item':'itens'}</small></td><td class="n">${fN(rs.reduce((a,z)=>a+z.p,0))}</td><td class="n"><b>${fN(rs.reduce((a,z)=>a+z.v,0))}</b></td><td colspan="5"></td></tr>`;
      corpo+=rs.map(z=>`<tr data-b="${esc((z.x.c+' '+z.x.d).toLowerCase())}" ${q&&!(z.x.c+' '+z.x.d).toLowerCase().includes(q)?'hidden':''}><td><button class="lnk" data-act="cm2-cc" data-v="${esc(z.x.c)}" data-ir="1"><code>${esc(z.x.c)}</code></button></td><td>${esc(z.x.d)}</td>
        <td class="n">${z.p?fN(z.p):'—'}</td><td class="n"><b>${fN(z.v)}</b></td><td class="n">${z.pc==null?'':`<span class="cm2-pb"><i style="width:${Math.min(100,z.pc)}%"></i></span>${z.pc}%`}</td>
        <td>${z.st&&SIT_T[z.sit]!==undefined?P.ui.selo(z.st,SIT_T[z.sit]):''}</td><td class="n">${z.proj==null||R.fech?'':fN(z.proj)}</td><td class="n">${fN(z.e)}</td><td class="n ${z.falta?'cm2-dn':''}">${z.ca?fN(z.ca):''}${z.falta?'<small>maior que o estoque</small>':z.venc?`<small>${fN(z.venc)} vencidos</small>`:''}</td></tr>`).join(''); });
    const tab=`<div class="cm2-tw"><table class="cm2-t cm2-ac"><thead><tr><th>Código</th><th>Produto</th><th class="n">Previsto</th><th class="n">Vendido</th><th class="n">% do previsto</th><th>Situação</th><th class="n">${R.fech?'':'Se continuar'}</th><th class="n">Estoque hoje</th><th class="n">Pedidos</th></tr></thead><tbody>${corpo||'<tr><td colspan="9"><div class="empty">Nenhum item neste filtro.</div></td></tr>'}</tbody></table></div>`;
    return topo+avisoDados()+`<div class="cm2">${nums}${P.ui.cartao({tit:'Por família',acoes:O.afam?`<button class="lnk" data-act="cm2-afam" data-v="">ver todas</button>`:'',corpo:fb+(R.pas>=3&&R.fr<1?'<small class="cm2-mu">O traço mostra onde a venda deveria estar hoje ('+R.pas+' de '+R.tot+' dias úteis). Toque na família para ver só os itens dela.</small>':'')})}${barra}${tab}
      <div class="cm2-rod"><small class="cm2-mu">Vendido = faturamento (NFS) do Extrato do Focco${R.ate?' até '+P.dm(R.ate):''}. "No ritmo" = entre 85% e 115% do esperado para os dias úteis que já passaram. Estoque e pedidos são os da última importação do PCP.</small><button class="lnk" data-act="cm2-acpcp">Ver a tabela detalhada do PCP</button></div></div>`; }
  async function acXls(){ const cp=O.acp||hojeM(), {L}=acomp(cp); await window.RHRel.xls('Acompanhamento-'+cp,[{nome:mC(cp),cab:['Família','Código','Produto','Previsto','Vendido','% do previsto','Situação','Se continuar','Estoque hoje','Pedidos'],
    linhas:L.sort((a,b)=>a.x.famN.localeCompare(b.x.famN,'pt-BR')||b.p-a.p).map(z=>[z.x.famN,z.x.c,z.x.d,z.p,z.v,z.pc==null?'':z.pc,z.st,z.proj==null?'':Math.round(z.proj),z.e,z.ca]),tipos:['txt','txt','txt','int','int','int','txt','int','int','int'],tot:[3,4,7,8,9]}],{tit:'Acompanhamento de '+mL(cp),sub:'Previsto (Focco) × vendido'}); }

  const PASSOS=['Preencher','Aprovação do gestor','Lançar no Focco','Conferir com o Focco'];
  function passoDe(D,C){ const st=D.st||''; if(st==='enviada') return 1; if(st==='aprovada') return 2; if(st==='lancada') return C&&C.prevFoc?(C.xs.some(r=>{ const v=val(D,r); return v!=null&&r.pf!==v; })?3:4):3; return 0; }
  function passos(D,C){ const k=passoDe(D,C); return `<ol class="cm2-ps">${PASSOS.map((t,i)=>`<li class="${i<k?'feito':i===k?'agora':''}"><span>${i<k?'✓':i+1}</span>${esc(t)}</li>`).join('')}</ol>`; }
  function oQueFazer(D,C,cp){ const st=D.st||'', k=passoDe(D,C), n=C.xs.filter(r=>val(D,r)!=null).length;
    if(k===0) return analista()?(st==='devolvida'?'O gestor devolveu: veja o motivo, ajuste e envie de novo.':'Confira a sugestão de cada item, ajuste o que precisar e envie para o gestor. '+n+' de '+C.xs.length+' itens preenchidos.'):'A analista está preenchendo ('+n+' de '+C.xs.length+' itens).';
    if(k===1) return gestor()?'Confira os números e aprove, ou devolva com o motivo.':'Esperando o gestor aprovar.';
    if(k===2) return analista()?'Lance os números no Focco (o Excel tem a aba "Para lançar no Focco") e toque em "Já lancei no Focco".':'Aprovada. A analista vai lançar no Focco.';
    if(k===3) return 'Importe o RPRE0301 de '+mL(cp)+' em Importar do Focco para o painel conferir.'+(C.prevFoc?' Tem item diferente: confira na coluna Previsão.':'');
    return 'Pronto: a previsão do Focco está igual à aprovada.'; }

  function vInicio(){ liga(); const cur=hojeM(), prox=addM(cur,1), nm=String(P.nomeDe(P.S.uid)||'').split(' ')[0];
    const topo=`<div class="head"><div><div class="eyebrow">COMERCIAL</div><h1>${nm?'Olá, '+esc(nm):'Início'}</h1><div class="sub">${esc(new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'}))}</div></div></div>`;
    if(!(baseOk()&&O.histOk)) return topo+'<section class="card"><div class="empty">Carregando…</div></section>';
    ligaPrev(prox); const D=O.prev[prox]; const F=frescor(), C=D?calc(prox):null, {R,L}=acomp(cur);
    const fazer=[];
    F.filter(x=>(x.k==='ext'||x.k==='prev')&&x.tom!=='ok').forEach(x=>fazer.push({tit:x.t+': '+x.v,txt:x.dica,tom:x.tom==='crit'?'crit':'warn',bt:{t:'Importar',attr:'data-go="comimp"'}}));
    if(D&&C){ const k=passoDe(D,C), meu=(k===0&&analista())||(k===1&&gestor())||(k===2&&analista())||(k===3&&analista());
      if(k<4) fazer.push({rot:'Previsão de '+mL(prox),tit:['Preencher a previsão','Aprovar a previsão','Lançar no Focco','Conferir com o Focco'][k]+(meu?'':' (com '+(k===1?'o gestor':'a analista')+')'),txt:oQueFazer(D,C,prox),tom:D.st==='devolvida'?'crit':meu?'warn':'',bt:{t:meu?'Abrir':'Ver',attr:`data-act="cm2-irprev" data-v="${prox}"`}}); }
    const ab=L.filter(z=>z.sit==='abaixo'), fl=L.filter(z=>z.falta);
    if(fl.length) fazer.push({tit:fl.length+' itens com pedido maior que o estoque',txt:fl.slice(0,4).map(z=>z.x.c).join(', ')+(fl.length>4?'…':'')+' · consulte o PCP antes de prometer prazo',tom:'crit',bt:{t:'Ver',attr:'data-act="cm2-irac" data-v="falta"'}});
    if(ab.length&&R.fr>=0.25) fazer.push({tit:ab.length+' itens vendendo abaixo do ritmo em '+mC(cur),txt:'Abaixo de 85% do esperado para os dias úteis que já passaram.',tom:'warn',bt:{t:'Ver',attr:'data-act="cm2-irac" data-v="abaixo"'}});
    const tp=L.reduce((a,z)=>a+z.p,0), tv=L.reduce((a,z)=>a+z.v,0), te=L.reduce((a,z)=>a+z.esp,0), tpj=L.reduce((a,z)=>a+N(z.proj),0), pc=(a,b)=>b?Math.round(a/b*100):0;
    const mes=P.ui.cartao({tit:'Vendas de '+mL(cur),acoes:`<button class="lnk" data-go="compxf">Acompanhar o mês ›</button>`,corpo:tp||tv?`<div class="cm2-big"><b>${fN(tv)}</b> sc vendidos${R.ate?' até '+P.dm(R.ate):''}</div>
      <div class="cm2-pg"><i style="width:${Math.min(100,pc(tv,tp))}%"></i>${R.pas>=3&&R.fr<1?`<em style="left:${R.fr*100}%" title="onde deveria estar hoje"></em>`:''}</div>
      <div class="cm2-kv"><span>Previsto <b>${tp?fN(tp):'—'}</b></span>${R.fech||R.pas>=3?`<span>Esperado até hoje <b>${fN(te)}</b> (${pc(tv,te)}%)</span>`:''}${R.fech||R.pas>=3?`<span>Se continuar <b>${fN(tpj)}</b> (${pc(tpj,tp)}% do previsto)</span>`:'<span>A projeção aparece a partir do 3º dia útil</span>'}</div>`:'<div class="empty">Sem previsão nem venda do mês ainda.</div>'});
    const prv=D&&C?P.ui.cartao({tit:'Previsão de '+mL(prox),acoes:`<button class="lnk" data-act="cm2-irprev" data-v="${prox}">Abrir ›</button>`,corpo:passos(D,C)+`<p class="cm2-oq">${esc(oQueFazer(D,C,prox))}</p>`}):'';
    const top=(xs,t,vazio)=>P.ui.cartao({tit:t,corpo:xs.length?`<ol class="cm2-tl">${xs.map(z=>`<li><button class="lnk" data-act="cm2-cc" data-v="${esc(z.x.c)}" data-ir="1"><code>${esc(z.x.c)}</code></button> <span>${esc(z.x.d)}</span><b>${fN(z.v)}</b><small>${z.p?z.pc+'% do previsto':'sem previsão'}</small></li>`).join('')}</ol>`:`<div class="empty">${vazio}</div>`});
    const dados=P.ui.cartao({tit:'Dados do Focco',acoes:`<button class="lnk" data-go="comimp">Importar ›</button>`,corpo:`<ul class="cm2-dl">${F.map(x=>`<li class="${x.tom}"><i></i><span><b>${esc(x.t)}</b><small>${esc(x.v)}${x.s?' · '+esc(x.s):''}</small></span></li>`).join('')}</ul>`});
    let guiaOff=false; try{ guiaOff=localStorage.getItem('cm2-guia-'+P.S.uid)==='1'; }catch(e){}
    const guia=guiaOff?'':`<section class="cm2-guia"><div class="cm2-gh"><b>Como funciona o Comercial</b><button class="lnk" data-act="cm2-guiax">Entendi, esconder</button></div><ol>
      <li><span>1</span><div><b>Importe do Focco</b><small>A previsão (RPRE0301) e o Extrato. A faixa amarela avisa quando estão atrasados.</small><button class="lnk" data-go="comimp">Importar do Focco ›</button></div></li>
      <li><span>2</span><div><b>Faça a previsão do mês que vem</b><small>O painel sugere pelo histórico. A analista ajusta e envia; o gestor aprova ou devolve.</small><button class="lnk" data-go="comprev">Fazer a previsão ›</button></div></li>
      <li><span>3</span><div><b>Lance no Focco</b><small>Com a previsão aprovada, use a aba "Para lançar no Focco" do Excel e marque "Já lancei".</small></div></li>
      <li><span>4</span><div><b>Acompanhe o mês</b><small>Veja o que está vendendo abaixo do previsto e os pedidos maiores que o estoque.</small><button class="lnk" data-go="compxf">Acompanhar o mês ›</button></div></li></ol></section>`;
    return topo+`<div class="cm2 cm2-ini">${guia}${P.ui.cartao({tit:'O que fazer agora',corpo:P.ui.pv(fazer,{vazio:'Tudo em dia. Nada esperando por você.'})})}
      <div class="cm2-g2">${mes}${prv}</div><div class="cm2-g3">${top(L.slice().sort((a,b)=>b.v-a.v).slice(0,6),'Mais vendidos em '+mC(cur),'Sem venda ainda.')}${top(ab.slice().sort((a,b)=>(a.v-a.esp)-(b.v-b.esp)).slice(0,6),'Mais abaixo do ritmo','Nenhum item abaixo do ritmo.')}${dados}</div></div>`; }

  /* ---------- 02/12/2026: previsão de venda nova (protótipo aprovado "Comercial · protótipo"; a referência foi a planilha
     "previsão ABRIL 26" do comercial) ----------
     Sugestão = venda por dia útil do último mês fechado × como o mês-alvo vende, por dia útil, em relação a esse mês nos anos
     anteriores (entre 0,5 e 2) × dias útis do mês-alvo (feriados do painel, P.anl.uteis). Tipos = os da planilha (TIPO_COD);
     item fora da planilha cai na família do PCP. Analista: herói com o total, dias úteis, "quem erra menos", resumo por tipo
     e a tabela por tipo com as colunas da planilha. Gestor (perfil comgestor; a administradora em "ver como o gestor"):
     cartões por tipo → itens com o "por quê", barra Devolver/Aprovar presa embaixo. Mês fechado: previsto × vendido. */
  const TIPO_COD={"AB0001":"ARG BRANCA","AB0002":"ARG BRANCA","AB0003":"ARG BRANCA","AB0005":"ARG BRANCA","AB0006":"LINHA PRO","AB0009":"ARG BRANCA","AB0010":"LINHA PRO","AC0001":"ARG CINZA","AC0002":"ARG CINZA","AC0003":"ARG CINZA","AC0004":"ARG CINZA","AC0005":"ARG CINZA","AC0007":"ARG CINZA","AC0009":"ARG CINZA","AC0010":"LINHA PRO","AC0011":"LINHA PRO","AC0014":"REFRA","AC0017":"ARG QUERO-QUERO","AC0018":"ARG QUERO-QUERO","AC0019":"ARG QUERO-QUERO","AC0020":"ARG QUERO-QUERO","AC0025":"ARG CINZA","AC0026":"ARG FIXCOL","CL0001":"COLAS","CL0002":"COLAS","IP0001":"COLATOP","IP0002":"COLATOP","NV0001":"NIVEL E CUNHA","NV0002":"NIVEL E CUNHA","NV0003":"NIVEL E CUNHA","NV0004":"NIVEL E CUNHA","NV0005":"NIVEL E CUNHA","RA0003":"REJ ACRILICO","RA0004":"REJ ACRILICO","RA0006":"REJ ACRILICO","RA0007":"REJ ACRILICO","RA0008":"REJ ACRILICO","RA0009":"REJ ACRILICO","RA0011":"REJ ACRILICO","RA0013":"REJ ACRILICO","RA0014":"REJ ACRILICO","RA0015":"REJ ACRILICO","RA0016":"REJ ACRILICO","RA0017":"REJ ACRILICO","RA0018":"REJ ACRILICO","RA0021":"REJ ACRILICO","RA0022":"REJ ACRILICO","RE0003":"PASTINA UY","RE0006":"PASTINA UY","RE0012":"PASTINA UY","RE0017":"PASTINA UY","RE0019":"PASTINA UY","RE0021":"PASTINA UY","RE0025":"PASTINA UY","RE0030":"PASTINA UY","RE0036":"PASTINA UY","RF0001":"REJ FLEX","RF0005":"REJ FLEX","RF0007":"REJ FLEX","RF0008":"REJ FLEX","RF0010":"REJ FLEX","RF0011":"REJ FLEX","RF0012":"REJ FLEX","RF0016":"REJ FLEX","RF0018":"REJ FLEX","RF0021":"REJ FLEX","RF0022":"REJ FLEX","RF0025":"REJ FLEX","RS0003":"REJ SILIC","RS0004":"REJ SILIC","RS0005":"REJ SILIC","RS0006":"REJ SILIC","RS0007":"REJ SILIC","RS0009":"REJ SILIC","RS0011":"REJ SILIC","RS0014":"REJ SILIC","RS0015":"REJ SILIC","RS0016":"REJ SILIC","RS0020":"REJ SILIC","RS0021":"REJ SILIC","FAE007":"LINHA FIXCOL","FAE008":"LINHA FIXCOL","FAR001":"LINHA FIXCOL"};
  const tipoDe=(c,d)=>TIPO_COD[c]||(P.famDe&&P.famNome?P.famNome(P.famDe(d,c)):'Outros');
  const duM=m=>{ try{ return P.anl?P.anl.uteis(m+'-01',addM(m,1)+'-01'):22; }catch(e){ return 22; } };
  /* 23/12 16h53 ("tem que ser que nem o meu, contar o estoque do primeiro dia"): estoque inicial do mês, o mesmo da Análise (prev.est[mês]; sem ele, o último antes) */
  const estIni=(c,m)=>{ const E=((O.b||{}).prev||{}).est||{}; if(E[m]&&E[m][c]!=null) return N(E[m][c]); const ant=Object.keys(E).filter(k=>k<m&&E[k]&&E[k][c]!=null).sort(); return ant.length?N(E[ant[ant.length-1]][c]):null; };
  const prodM=(c,m)=>{ const V=((O.b.vendas||{}).mensal||{})[c]; return V&&V[m]?N(V[m][0]):null; };
  const baseDe=cp=>{ const cur=hojeM(), b=addM(cp,-1); return b<cur?b:addM(cur,-1); };
  const pcT=v=>v==null||!isFinite(v)?'—':Math.round(v*100)+'%';
  const acTom=a=>a==null?'info':a>1.15?'crit':a<.85?'warn':'ok';
  const acPill=(v,p)=>p?`<span class="cm3-pl ${acTom(v/p)}">${pcT(v/p)}</span>`:'<span class="cm3-pl info">sem prev.</span>';
  const kgIt=r=>r.kg||(()=>{ const m=String(r.d||'').match(/(\d+)\s*X\s*(\d+(?:[.,]\d+)?)\s*(?:KG)?\s*$/i); return m?+m[1]*+m[2].replace(',','.'):0; })();
  const tFmt=kg=>(kg/1000).toLocaleString('pt-BR',{maximumFractionDigits:kg>=100000?0:1});
  function sugNova(c,d,cp,bm,anos){ const duB=duM(bm), duA=duM(cp), vb=vend(c,bm), off=monthsBetween(bm,cp);
    const fats=anos.map(m=>{ const mb=addM(m,-off), a=vend(c,m), b=vend(c,mb); return a!=null&&b>0?(a/duM(m))/(b/duM(mb)):null; }).filter(x=>x!=null);
    let fat=fats.length?fats.reduce((a,x)=>a+x,0)/fats.length:1; fat=Math.max(.5,Math.min(2,fat));
    const vpd=vb?vb/duB:0; let s=Math.round(vpd*fat*duA), como=vpd?fN(vpd)+'/dia em '+mC(bm)+(fats.length?' × '+pcT(fat):'')+' × '+duA+' dias':'';
    if(!vpd){ const ms=anos.map(m=>({m,v:vend(c,m)})).filter(z=>z.v!=null&&z.v>0); if(ms.length){ s=Math.round(ms.reduce((a,z)=>a+z.v/duM(z.m),0)/ms.length*duA); como='média de '+MES[+cp.slice(5,7)-1]+' nos anos anteriores × '+duA+' dias'; } }
    return {s,vb,vpd,fat,temFat:fats.length>0,como}; }
  /* teste do jeito de sugerir: o mesmo mês do ano passado, com os dados daquela época */
  function backtest(cp){ const m0=addM(cp,-12); if(!temMes(m0)) return null; const bm0=addM(baseDe(cp),-12), anos0=[1,2].map(a=>addM(m0,-12*a)).filter(temMes);
    let sv=0,es=0,ep=0,np=0,vt=0; univ().its.forEach(x=>{ const v=vend(x.c,m0); if(v==null) return; const s=sugNova(x.c,x.d,m0,bm0,anos0).s, p=prevF(x.c,m0); vt+=v; sv+=Math.abs(s-v); if(p!=null){ ep+=Math.abs(p-v); np++; } });
    if(!vt) return null; return {m:m0,erS:sv/vt,erP:np?ep/vt:null}; }
  const vGestor=()=>perfil()==='comgestor'||(P.dono()&&O.vg);


  /* 23/12 15h11 ("a aba comercial está com muita informação e difícil de entender; tem que ser fácil, de preferência com o mesmo
     layout ou baseado na planilha" — TABELA PREVISÃO DE VENDAS): a tela da previsão virou a planilha.
     No alto: dias úteis e semanas do mês, a "Previsão de vendas resumida" por tipo (unid., toneladas, toneladas por dia útil) e a legenda
     das cores. Embaixo, uma linha por item, como na planilha: COD · TIPO · PRODUTO · [mês anterior] previsto, realizado, % realizado
     faturado (cor), produção, estoque, % realizado produção · [mês da previsão] previsão (a sugestão do painel fica embaixo, em cinza).
     A tela antiga (com a conta da sugestão e os gráficos) continua em "ver detalhes" (O.det). */
  const corPct=(v,p)=>{ if(!(p>0)) return v>0?'am':''; const r=v/p; return r<.85?'vm':r>1.15?'am':'vd'; };
  const pctTx=(v,p)=>p>0?Math.round(v/p*100)+'%':v>0?'—':'0%';
  function vPlan(cp){ const D=O.prev[cp]; if(D===null||D===undefined) return '<section class="card"><div class="empty">Carregando…</div></section>';
    if(cp<hojeM()) return vFechada(cp,D);
    /* 23/12 15h54 ("de onde ele está tirando? o faturado e o produzido se pega de dezembro"): o bloco do mês anterior é o mês logo antes
       da previsão (dezembro para janeiro), até hoje, como na planilha — não o último mês fechado (esse continua só na conta da sugestão). */
    const C=calc(cp), st=D.st||'', ed=podeEd(D), [stT,stC]=ST[st]||ST[''], bm=addM(cp,-1), MP=c=>({pb:N(prevF(c,bm)),vb:N(vend(c,bm)),pr:N(prodM(c,bm)),ei:estIni(c,bm)}), duA=duM(cp), sem=Math.ceil(duA/5), q=O.q.trim().toLowerCase();
    const xs0=C.xs.map(r=>({r,v:val(D,r)})), nV0=xs0.filter(z=>z.v!=null).length, xs=xs0.map(z=>Object.assign(z,{vv:z.v!=null?z.v:nV0?0:z.r.s})).sort((a,b)=>a.r.c.localeCompare(b.r.c));
    const tipos=[...new Set(xs.map(z=>z.r.famN))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
    const nV=xs.filter(z=>z.v!=null).length, MB=MESL[+bm.slice(5,7)-1].toUpperCase(), MA=MESL[+cp.slice(5,7)-1].toUpperCase();
    const res=tipos.map(t=>{ const g=xs.filter(z=>z.r.famN===t); const u=g.reduce((a,z)=>a+z.vv,0), kg=g.reduce((a,z)=>a+z.vv*kgIt(z.r),0); return {t,u,kg}; });
    const tU=res.reduce((a,x)=>a+x.u,0), tK=res.reduce((a,x)=>a+x.kg,0), tn=kg=>fN(kg/1000);
    const resumo=`<table class="cm5-rs"><caption>Previsão de vendas resumida · ${esc(mL(cp))}${nV?'':' <small>(sugestão do painel: nada preenchido ainda)</small>'}</caption><thead><tr><th></th><th>UNID</th><th>TON</th><th>PROD DIA TON</th></tr></thead><tbody>
      ${res.map(x=>`<tr><th>${esc(x.t)}</th><td>${fN(x.u)}</td><td>${tn(x.kg)}</td><td>${(x.kg/1000/duA).toLocaleString('pt-BR',{maximumFractionDigits:1})}</td></tr>`).join('')}</tbody>
      <tfoot><tr><th>TOTAL</th><td>${fN(tU)}</td><td>${tn(tK)}</td><td>${(tK/1000/duA).toLocaleString('pt-BR',{maximumFractionDigits:1})}</td></tr></tfoot></table>`;
    const topo=`<div class="cm5-top"><div class="cm5-dias"><div><span>DIAS ÚTEIS ${esc(MA)}</span><b>${duA}</b></div><div><span>SEMANAS</span><b>${sem}</b></div>
        <div class="cm5-stx ${stC}"><b>${esc(stT)}</b><small>${nV} de ${xs.length} itens preenchidos</small>${stInfo(D)}</div><div class="cm5-ac">${stAcoes(D,cp,C,{})}</div></div>
      ${resumo}
      <div class="cm5-lg"><b>% realizado</b><span><i class="vm"></i>&lt; 85% vermelho</span><span><i class="am"></i>&gt; 115% amarelo</span><span><i class="vd"></i>entre: verde</span></div></div>`;
    const barra=`<div class="cm2-bar cm5-bar"><input id="cm2-q" class="txt" placeholder="Procurar código ou produto…" value="${esc(O.q)}" autocomplete="off"><select id="cm2-fam"><option value="">Todos os tipos</option>${tipos.map(f=>`<option ${O.fam===f?'selected':''}>${esc(f)}</option>`).join('')}</select>
      <select id="cm2-so"><option value="">Todos os itens</option><option value="vaz" ${O.so==='vaz'?'selected':''}>Só sem previsão</option><option value="alt" ${O.so==='alt'?'selected':''}>Só os diferentes da sugestão</option></select>
      <span class="cm2-sp"></span>${ed?`<button class="btn sec" data-act="cm2-usavaz" title="Põe a sugestão do painel nos itens que ainda estão em branco">Preencher em branco com a sugestão</button>`:''}<button class="btn sec" data-act="cm2-xls">Excel</button><button class="btn sec" data-act="cm2-pdf">PDF</button><button class="lnk" data-act="cm2-vdet">ver detalhes da sugestão</button></div>`;
    const lin=xs.filter(z=>(!O.fam||z.r.famN===O.fam)&&(O.so!=='vaz'||z.v==null)&&(O.so!=='alt'||(z.v!=null&&z.v!==z.r.s))).map(z=>{ const r=z.r, {pb,vb,pr,ei}=MP(r.c), pe=ei==null?pr:ei+pr;
      return `<tr data-b="${esc((r.c+' '+r.d+' '+r.famN).toLowerCase())}" ${q&&!(r.c+' '+r.d+' '+r.famN).toLowerCase().includes(q)?'hidden':''}><td class="c">${esc(r.c)}</td><td class="t">${esc(r.famN)}</td><td class="p">${esc(r.d)}</td>
        <td class="n">${fN(pb)}</td><td class="n">${fN(vb)}</td><td class="n pc ${corPct(vb,pb)}">${pctTx(vb,pb)}</td><td class="n">${fN(pr)}</td><td class="n">${ei==null?'—':fN(ei)}</td><td class="n pc ${pe||pb?corPct(pe,pb):''}">${pe||pb?pctTx(pe,pb):''}</td>
        <td class="n pv">${ed?`<input class="cm2-in" data-c="${esc(r.c)}" inputmode="numeric" value="${z.v==null?'':z.v}" placeholder="${fN(r.s)}" aria-label="Previsão de ${esc(mL(cp))} para ${esc(r.c)}">`:(z.v==null?'<b class="cm5-bz" title="Em branco: conta como zero">em branco</b>':`<b>${fN(z.v)}</b>`)}
          <small>sugestão ${ed&&r.s!==z.v?`<button class="lnk" data-act="cm2-usa" data-v="${esc(r.c)}" title="${esc(r.como||'')}">${fN(r.s)}</button>`:`<span title="${esc(r.como||'')}">${fN(r.s)}</span>`}</small></td></tr>`; }).join('');
    const tot=f=>xs.reduce((a,z)=>a+N(f(z)),0), tPb=tot(z=>MP(z.r.c).pb), tVb=tot(z=>MP(z.r.c).vb), tPr=tot(z=>MP(z.r.c).pr), tEi=tot(z=>MP(z.r.c).ei), tPe=tEi+tPr, Vt=(O.b.vendas||{}).ate||'';
    const tab=`<div class="cm2-tw cm5-tw"><table class="cm2-t cm5-t"><thead><tr class="g"><th colspan="3"></th><th colspan="6">${esc(MB)}${bm>=hojeM()?` <small>(até ${Vt&&Vt.slice(0,7)===bm?esc(Vt.slice(8,10)+'/'+Vt.slice(5,7)):'agora'})</small>`:''}</th><th>${esc(MA)}</th></tr>
      <tr><th>COD</th><th>TIPO</th><th>PRODUTO</th><th>PREVISTO</th><th>REALIZADO</th><th>% REALIZ FATURADO</th><th>PRODUÇÃO</th><th title="Estoque no primeiro dia do mês">ESTOQUE 1º DIA</th><th title="(estoque do 1º dia + produção) ÷ previsto">% REALIZ PRODUÇÃO</th><th class="pv">PREVISÃO ${esc(MA)}<small class="cm5-ths">embaixo, em cinza: a sugestão do painel</small></th></tr></thead>
      <tbody>${lin||'<tr><td colspan="10" class="empty">Nenhum item.</td></tr>'}</tbody>
      <tfoot><tr><td colspan="3">TOTAL</td><td class="n">${fN(tPb)}</td><td class="n">${fN(tVb)}</td><td class="n pc ${corPct(tVb,tPb)}">${pctTx(tVb,tPb)}</td><td class="n">${fN(tPr)}</td><td class="n">${fN(tEi)}</td><td class="n pc ${corPct(tPe,tPb)}">${pctTx(tPe,tPb)}</td><td class="n pv"><b>${nV?fN(tU):'—'}</b></td></tr></tfoot></table></div>`;
    return `<div class="cm2 cm5p">${topo}${barra}${tab}<p class="cm2-mu cm5-nt"><b>A sugestão do painel</b> é uma conta automática (venda por dia útil do último mês fechado × os dias úteis do mês da previsão, corrigida pelos anos anteriores) e aparece em cinza embaixo de cada previsão: toque nela para usar. <b>O que vale é o número da analista; item em branco conta como zero ao enviar.</b> Previsto, realizado e produção são do mês logo antes da previsão (até a última importação do Extrato); realizado = faturamento (NFS) do Focco; estoque = o do primeiro dia do mês (o mesmo da Análise); % realiz. produção = (estoque do 1º dia + produção) ÷ previsto. A sugestão usa o último mês fechado.</p></div>`; }
  function vPrev3(cp){ const D=O.prev[cp]; if(D===null||D===undefined) return '<section class="card"><div class="empty">Carregando…</div></section>';
    if(cp<hojeM()) return vFechada(cp,D);
    const C=calc(cp), st=D.st||'', ed=podeEd(D), [stT,stC]=ST[st]||ST[''], bm=C.bm, duA=duM(cp), duB=duM(bm), gest=vGestor();
    const xs=C.xs.map(r=>{ const v=val(D,r); return {r,v,vv:v!=null?v:r.s,mud:v!=null&&v!==r.s,o:((D.itens||{})[r.c]||{}).o||''}; });
    const tS=xs.reduce((a,z)=>a+z.r.s,0), tV=xs.reduce((a,z)=>a+(z.v!=null?z.v:0),0), nV=xs.filter(z=>z.v!=null).length, nAj=xs.filter(z=>z.mud).length;
    const tPb=xs.reduce((a,z)=>a+N(z.r.pb),0), tVb=xs.reduce((a,z)=>a+N(z.r.vb),0), a1=C.anos[0], tA1=a1?xs.reduce((a,z)=>a+N(vend(z.r.c,a1)),0):0;
    const k=passoDe(D,C);
    /* 02/12/2026 (noite) · "transmitir a ideia da planilha de forma visual e dar a sugestão do próximo mês; o comercial tem muita
       informação mas é muito difícil de entender": a parte de cima conta a história em toneladas, em 4 blocos:
       1) quanto sugerimos e como se compara (ano passado, mês-base); 2) como chegamos nesse número (conta em 3 passos);
       3) por tipo, em barras (ano passado · mês-base · este mês); 4) quem erra menos, numa frase. A tabela da planilha fica embaixo. */
    const kgD=(f)=>xs.reduce((a,z)=>a+N(f(z))*kgIt(z.r),0), tSkg=kgD(z=>z.r.s), tVkg=kgD(z=>z.vv), tVbkg=kgD(z=>z.r.vb), tA1kg=a1?kgD(z=>vend(z.r.c,a1)):0;
    const tf=kg=>tFmt(kg)+' t', var_=(a,b)=>b>0?Math.round((a/b-1)*100):null, vS=v=>v==null?'':(v>0?'▲ ':v<0?'▼ ':'')+Math.abs(v)+'%';
    const tAlvo=nV?tVkg:tSkg, okR=(a,b)=>b>0&&a/b>=1/3&&a/b<=3, vA=okR(tAlvo,tA1kg)?var_(tAlvo,tA1kg):null, vB=okR(tAlvo/duA,tVbkg/duB)?var_(tAlvo/duA,tVbkg/duB):null;
    const PASSOS=['Preencher','Gestor aprova','Lançar no Focco','Conferir'];
    const hero=`<section class="cm2-st cm3-hero cm4-hero ${stC} ${gest&&gestor()&&st==='enviada'?'tem-bf':''}"><div class="cm4-hl">
        <div class="cm4-k">${nV?'Previsão':'Sugestão do painel'} para ${esc(mL(cp))}</div>
        <div class="cm3-big">${tf(tAlvo)}</div><div class="cm3-lb">${fN(nV?tV:tS)} unidades${nV&&nAj?' · sugestão era '+tf(tSkg):''}</div>
        <div class="cm4-cmp">${a1&&tA1kg&&vA!=null?`<div class="${vA>0?'up':vA<0?'dn':''}"><b>${esc(vS(vA))}</b><span>que ${esc(mL(a1))}<br>(vendeu ${tf(tA1kg)})</span></div>`:''}${tVbkg&&vB!=null?`<div class="${vB>0?'up':vB<0?'dn':''}"><b>${esc(vS(vB))}</b><span>por dia útil que ${esc(mL(bm))}<br>(vendeu ${tf(tVbkg)} em ${duB} dias)</span></div>`:''}</div>
        <div class="cm4-sub">${duA} dias úteis${tPb?' · '+esc(mC(bm))+' acertou '+pcT(tVb/tPb):''}${a1&&tA1kg&&vA==null?' · '+esc(mC(a1))+' vendeu '+tf(tA1kg)+' (histórico incompleto: sem comparação)':''}</div></div>
      <div class="cm3-dir"><div class="cm4-st">${esc(stT)}</div><ol class="cm4-stp">${PASSOS.map((t,i)=>`<li class="${i<k?'ok':i===k?'ag':''}"><i>${i<k?'✓':i+1}</i>${esc(t)}</li>`).join('')}</ol>${stInfo(D)}<div class="cm2-sta">${stAcoes(D,cp,C,{})}</div></div></section>`;
    if(gest) return `<div class="cm2 cm3 cm5">${gestorTopo(cp,D,C,{tAlvo,tSkg,nV,nAj,a1,tA1kg,vA,vB,tVbkg,duA,duB,stT,k,tPb,tVb})}${gestorCartoes(cp,D,C,xs)}</div>`;
    const sem=!C.anos.length?P.ui.aviso({tom:'info',tit:'Sem histórico de '+MES[+cp.slice(5,7)-1]+' dos anos anteriores',txt:'A sugestão usa só a venda por dia útil de '+mC(bm)+'. Importe o histórico em "Importar do Focco" para ela considerar a época do ano.',bts:[`<button class="btn sec" data-go="comimp">Importar histórico</button>`]}):'';
    /* 2) a conta da sugestão no total (toneladas) */
    const pdB=tVbkg/duB, fatT=pdB>0?(tSkg/duA)/pdB:null, mesA=MES[+cp.slice(5,7)-1], mesB=MES[+bm.slice(5,7)-1];
    const cConta=P.ui.cartao({tit:'Como chegamos na sugestão',acoes:`<small class="cm2-mu">a mesma conta, item a item</small>`,corpo:pdB>0?`<div class="cm4-ct">
        <div><b>${(pdB/1000).toLocaleString('pt-BR',{maximumFractionDigits:1})} t</b><span>por dia útil em ${esc(mL(bm))}</span></div><i>×</i>
        <div><b>${fatT!=null?pcT(fatT):'100%'}</b><span>${C.anos.length?`ritmo de ${esc(mesA)} sobre ${esc(mesB)} nos anos anteriores`:'sem histórico: mesmo ritmo'}</span></div><i>×</i>
        <div><b>${duA}</b><span>dias úteis em ${esc(mL(cp))}${C.anos[0]?` (${esc(mC(C.anos[0]))} teve ${duM(C.anos[0])})`:''}</span></div><i>=</i>
        <div class="tot"><b>${tf(tSkg)}</b><span>sugestão</span></div></div>`:`<p class="cm2-mu">Sem venda em ${esc(mL(bm))}: a sugestão usa a média de ${esc(mesA)} nos anos anteriores.</p>`});
    /* 4) quem erra menos, numa frase */
    const bt=backtest(cp);
    const cErr=bt?P.ui.cartao({tit:'Dá para confiar na sugestão?',acoes:`<small class="cm2-mu">teste em ${esc(mL(bt.m))}</small>`,corpo:`<p class="cm4-fr">Se o painel tivesse sugerido ${esc(mL(bt.m))} com esta conta, teria errado <b class="${bt.erS<=.2?'ok':'warn'}">${pcT(bt.erS)}</b>${bt.erP!=null?`; a previsão lançada naquele mês errou <b class="${bt.erP<=bt.erS?'ok':'crit'}">${pcT(bt.erP)}</b>.`:'.'}</p>
        <div class="cm4-er">${bt.erP!=null?`<div><span>Previsão lançada</span><s class="${bt.erP<=bt.erS?'ok':'crit'}" style="width:${Math.min(100,bt.erP*200)}%"></s><b>${pcT(bt.erP)}</b></div>`:''}<div><span>Sugestão do painel</span><s class="${bt.erS<=(bt.erP==null?.2:bt.erP)?'ok':'warn'}" style="width:${Math.min(100,bt.erS*200)}%"></s><b>${pcT(bt.erS)}</b></div></div><small class="cm2-mu">Erro = soma das diferenças item a item ÷ o que vendeu. Quanto menor, melhor.</small>`}):'';
    /* 3) por tipo, em barras */
    const tipos=[...new Set(xs.map(z=>z.r.famN))];
    const res=tipos.map(t=>{ const g=xs.filter(z=>z.r.famN===t), sk=f=>g.reduce((a,z)=>a+N(f(z))*kgIt(z.r),0); return {t,u:g.reduce((a,z)=>a+z.vv,0),kg:sk(z=>z.vv),ly:a1?sk(z=>vend(z.r.c,a1)):0,bk:sk(z=>z.r.vb),pb:g.reduce((a,z)=>a+N(z.r.pb),0),vb:g.reduce((a,z)=>a+N(z.r.vb),0)}; }).sort((a,b)=>b.kg-a.kg||b.u-a.u);
    const tKg=res.reduce((a,x)=>a+x.kg,0), mxT=Math.max(1,...res.map(x=>Math.max(x.kg,x.ly,x.bk)));
    const cRes=P.ui.cartao({tit:'Por tipo de produto',acoes:`<span class="cm4-lg"><i class="ly"></i>${a1?esc(mC(a1)):'ano passado'}<i class="bm"></i>${esc(mC(bm))} (vendeu)<i class="al"></i>${esc(mC(cp))} (${nV?'previsão':'sugestão'})</span>`,corpo:`<div class="cm4-tp">${res.map(x=>`<div class="cm4-tr"><div class="cm4-tn"><b>${esc(x.t)}</b><small>${tFmt(x.kg)} t · ${fN(x.u)} unid.</small></div><div class="cm4-tb">${a1?`<s class="ly" style="width:${x.ly/mxT*100}%" title="${esc(mC(a1))}: ${tFmt(x.ly)} t"></s>`:''}<s class="bm" style="width:${x.bk/mxT*100}%" title="${esc(mC(bm))}: ${tFmt(x.bk)} t"></s><s class="al" style="width:${x.kg/mxT*100}%" title="${esc(mC(cp))}: ${tFmt(x.kg)} t"></s></div><div class="cm4-tv">${acPill(x.vb,x.pb)}<small>acerto ${esc(mC(bm))}</small></div></div>`).join('')}</div>
      <details class="cm4-det"><summary>Ver em tabela</summary><div class="cm3-tw"><table class="cm3-t"><thead><tr><th>Tipo</th><th class="n">Unid.</th><th class="n">Toneladas</th><th class="n cm3-me">t por dia útil</th><th class="n">${esc(mC(bm))}</th></tr></thead><tbody>
      ${res.map(x=>`<tr><td>${esc(x.t)}</td><td class="n">${fN(x.u)}</td><td class="n">${tFmt(x.kg)}</td><td class="n cm3-me">${(x.kg/1000/duA).toLocaleString('pt-BR',{maximumFractionDigits:1})}</td><td class="n">${acPill(x.vb,x.pb)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td>Total</td><td class="n">${fN(res.reduce((a,x)=>a+x.u,0))}</td><td class="n">${tFmt(tKg)}</td><td class="n cm3-me">${(tKg/1000/duA).toLocaleString('pt-BR',{maximumFractionDigits:1})}</td><td class="n">${acPill(tVb,tPb)}</td></tr></tfoot></table></div></details>`});
    const cDu='';
    const q=O.q.trim().toLowerCase();
    const barra=`<div class="cm2-bar"><input id="cm2-q" class="txt" placeholder="Procurar item…" value="${esc(O.q)}" autocomplete="off"><select id="cm2-fam"><option value="">Todos os tipos</option>${tipos.map(f=>`<option ${O.fam===f?'selected':''}>${esc(f)}</option>`).join('')}</select>
      <select id="cm2-so"><option value="">Todos os itens</option><option value="alt" ${O.so==='alt'?'selected':''}>Só os ajustados</option><option value="vaz" ${O.so==='vaz'?'selected':''}>Só sem previsão</option></select>
      <span class="cm2-sp"></span><button class="lnk" data-act="cm3-tga" data-v="1">abrir todos</button><button class="lnk" data-act="cm3-tga" data-v="0">fechar todos</button><button class="btn sec" data-act="cm2-xls">Excel</button><button class="btn sec" data-act="cm2-pdf">PDF</button>${P.dono()?`<button class="lnk" data-act="cm3-vg">ver como o gestor</button>`:''}</div>`;
    let corpo=''; tipos.filter(t=>!O.fam||O.fam===t).forEach(t=>{ const rs=xs.filter(z=>z.r.famN===t).filter(z=>{ if(O.so==='alt'&&!z.mud) return false; if(O.so==='vaz'&&z.v!=null) return false; return true; }); if(!rs.length) return;
      const ab=!O.tf[t], s=f=>rs.reduce((a,z)=>a+N(f(z)),0), pb=s(z=>z.r.pb), vb=s(z=>z.r.vb);
      corpo+=`<tr class="cm2-fh cm3-gh" data-act="cm3-tg" data-v="${esc(t)}"><td>${ab?'▾':'▸'} ${esc(t)} <small>${rs.length} ${rs.length===1?'item':'itens'}</small></td><td class="n cm3-me">${fN(pb)}</td><td class="n">${fN(vb)}</td><td class="n">${acPill(vb,pb)}</td><td class="n cm3-me">${fN(s(z=>z.r.prodB))}</td><td class="n cm3-me">${fN(s(z=>z.r.est))}</td><td class="n cm3-me">${fN(s(z=>z.r.s))}</td><td class="n"><b>${rs.some(z=>z.v!=null)?fN(s(z=>z.v!=null?z.v:0)):'—'}</b></td></tr>`;
      if(ab) corpo+=rs.map(z=>{ const r=z.r, b=(r.c+' '+r.d).toLowerCase();
        return `<tr data-b="${esc(b)}" ${q&&!b.includes(q)?'hidden':''}><td class="cm2-d"><code>${esc(r.c)}</code> ${esc(r.d)}<small title="como a sugestão foi calculada">${esc(r.como||'')}</small>${ed&&(z.mud||z.o)?`<input class="cm2-ob" data-c="${esc(r.c)}" value="${esc(z.o)}" placeholder="por que mudou?">`:z.o?`<small class="cm3-mot">${esc(z.o)}</small>`:''}</td>
          <td class="n cm3-me">${r.pb!=null?fN(r.pb):'—'}</td><td class="n">${r.vb!=null?fN(r.vb):'—'}</td><td class="n">${acPill(N(r.vb),r.pb)}</td><td class="n cm3-me">${r.prodB!=null?fN(r.prodB):'—'}</td><td class="n cm3-me">${fN(r.est)}</td><td class="n cm3-me cm2-sg">${fN(r.s)}</td>
          <td class="n">${ed?`<input class="cm2-in ${z.mud?'aj':''}" data-c="${esc(r.c)}" inputmode="numeric" value="${z.v==null?'':z.v}" placeholder="${fN(r.s)}">`:`<b>${z.v==null?'—':fN(z.v)}</b>${z.mud?' <span class="cm3-pl warn">ajustado</span>':''}`}${C.prevFoc&&r.pf!=null&&z.v!=null&&r.pf!==z.v&&['aprovada','lancada'].includes(st)?`<small class="cm2-foc">Focco: ${fN(r.pf)}</small>`:''}</td></tr>`; }).join(''); });
    const tab=`<div class="cm2-tw"><table class="cm2-t cm2-ct cm3-it"><thead><tr><th>Produto</th><th class="n cm3-me">Previsto ${esc(mC(bm))}</th><th class="n">Realizado</th><th class="n">%</th><th class="n cm3-me">Produção</th><th class="n cm3-me">Estoque hoje</th><th class="n cm3-me">Sugestão</th><th class="n">Previsão ${esc(mC(cp))}</th></tr></thead><tbody>${corpo||'<tr><td colspan="8" class="empty">Nenhum item com venda ou previsão.</td></tr>'}</tbody>
      <tfoot><tr><td>Total</td><td class="n cm3-me">${fN(tPb)}</td><td class="n">${fN(tVb)}</td><td class="n">${acPill(tVb,tPb)}</td><td class="n cm3-me">${fN(xs.reduce((a,z)=>a+N(z.r.prodB),0))}</td><td class="n cm3-me">${fN(xs.reduce((a,z)=>a+N(z.r.est),0))}</td><td class="n cm3-me">${fN(tS)}</td><td class="n"><b>${nV?fN(tV):'—'}</b></td></tr></tfoot></table></div>`;
    const leg=`<div class="cm3-leg"><span><i class="ok"></i>85% a 115%</span><span><i class="crit"></i>acima de 115%</span><span><i class="warn"></i>abaixo de 85%</span><span>· vazio = usa a sugestão quando você tocar em "Preencher com a sugestão"</span></div>`;
    /* 02/12/2026 (noite 2, "isso não é tão importante para ocupar tanto espaço"): a conta e o teste viram uma linha só */
    const lin=`<div class="cm4-lin">${pdB>0?`<span><b>Como chegamos:</b> ${(pdB/1000).toLocaleString('pt-BR',{maximumFractionDigits:1})} t por dia útil em ${esc(mC(bm))} × ${fatT!=null?pcT(fatT):'100%'} (ritmo de ${esc(mesA)} sobre ${esc(mesB)}) × ${duA} dias úteis = <b>${tf(tSkg)}</b></span>`:`<span>Sem venda em ${esc(mC(bm))}: média de ${esc(mesA)} nos anos anteriores.</span>`}${bt&&bt.erS<.6?`<span><b>Teste em ${esc(mC(bt.m))}:</b> a sugestão teria errado ${pcT(bt.erS)}${bt.erP!=null?' · a previsão lançada errou '+pcT(bt.erP):''}</span>`:''}</div>`;
    return `<div class="cm2 cm3">${hero}${sem}${lin}${cRes}<h2 class="cm4-h2">Item a item <small>como na planilha: previsto e realizado de ${esc(mC(bm))}, produção, estoque, sugestão e a previsão de ${esc(mC(cp))}</small></h2>${barra}${tab}${leg}</div>`; }

  /* 02/12/2026 (noite, "foque no login do gestor comercial: layout bonito, adequado ao celular e informações interessantes para o gestor"):
     1) o que é com ele agora (aprovar / esperando a analista / falta lançar); 2) o número do mês que vem em toneladas com as comparações;
     3) como está o mês atual (vendido até hoje × previsto, ritmo, projeção do fim do mês); 4) acerto do último mês fechado;
     5) tipos que mais crescem e caem contra o ano passado. Depois os cartões por tipo (já existiam). */
  function gestorTopo(cp,D,C,z){ const st=D.st||'', tf=kg=>tFmt(kg)+' t', ml=mL(cp), cur=hojeM(), fp=v=>(v>0?'+':'')+v+'%';
    const vez=st==='enviada'?{c:'ag',t:'Sua aprovação',d:`A analista enviou a previsão de ${esc(ml)}${z.nAj?` · <b>${z.nAj} item${z.nAj>1?'s':''} ajustado${z.nAj>1?'s':''}</b> fora da sugestão`:''}. Confira os tipos abaixo e aprove ou devolva.`}
      :st==='devolvida'?{c:'w',t:'Devolvida para a analista',d:'Esperando a analista corrigir e enviar de novo.'}
      :st==='aprovada'?{c:'ok',t:'Aprovada',d:'Falta a analista lançar no Focco.'}:st==='lancada'?{c:'ok',t:'Lançada no Focco',d:'Tudo certo para '+esc(ml)+'.'}
      :{c:'',t:'A analista está montando',d:`A previsão de ${esc(ml)} ainda não foi enviada. Você recebe o aviso quando chegar.`};
    /* mês atual */
    let ma=''; try{ const A=acomp(cur), kg=x=>kgIt({d:x.x.d}), tv=A.L.reduce((a,o)=>a+o.v*kg(o),0), tp=A.L.reduce((a,o)=>a+o.p*kg(o),0), pj=A.L.reduce((a,o)=>a+N(o.proj!=null?o.proj:o.v)*kg(o),0), R=A.R;
      if(tp||tv){ const pc=tp?Math.round(tv/tp*100):null, esp=Math.round(R.fr*100), rt=tp&&R.fr?tv/(tp*R.fr):null, tom=rt==null?'':rt>=1.15?'up':rt<=.85?'dn':'ok';
        ma=`<section class="cm5-c"><header><b>Como está ${esc(mL(cur))}</b><small>${R.pas} de ${R.tot} dias úteis${R.ate?' · faturado até '+esc(R.ate.slice(8,10)+'/'+R.ate.slice(5,7)):''}</small></header>
          <div class="cm5-big"><b>${tf(tv)}</b><span>vendido de ${tp?tf(tp)+' previstos':'— (sem previsão do Focco)'}</span></div>
          ${tp?`<div class="cm5-pg"><i style="width:${Math.min(100,pc)}%"></i><u style="left:${Math.min(100,esp)}%" title="onde deveria estar hoje"></u></div><div class="cm5-pgl"><span>${pc}% do previsto</span><span>deveria estar em ${esp}%</span></div>`:''}
          <div class="cm5-kv"><div class="${tom}"><small>Ritmo</small><b>${rt==null?'—':rt>=1.15?'Acima':rt<=.85?'Abaixo':'No ritmo'}</b></div><div><small>Se continuar assim</small><b>${R.pas>=3||R.fech?tf(pj):'—'}</b></div><div><small>Falta vender</small><b>${tp?tf(Math.max(0,tp-tv)):'—'}</b></div></div></section>`; } }catch(e){}
    /* último mês fechado */
    let uf=''; try{ const m=addM(cur,-1), U=univ(); let tv=0,tp=0; U.its.forEach(x=>{ const k=kgIt({d:x.d}), v=vend(x.c,m), p=prevF(x.c,m); if(v!=null) tv+=v*k; if(p!=null) tp+=p*k; });
      if(tp&&tv){ const a=tv/tp; uf=`<section class="cm5-c cm5-m"><header><b>${esc(mL(m))}</b><small>mês fechado</small></header><div class="cm5-ac ${acTom(a)}"><b>${pcT(a)}</b><span>do previsto foi vendido<br>${tf(tv)} de ${tf(tp)}</span></div><button class="lnk" data-go="comfech">Ver como foi o mês ›</button></section>`; } }catch(e){}
    /* tipos que mais mudam contra o ano passado (pela previsão/sugestão) */
    let tm=''; if(z.a1){ const G={}; C.xs.forEach(r=>{ const k=kgIt(r), g=G[r.famN]||(G[r.famN]={t:r.famN,a:0,l:0}); const v=val(D,r); g.a+=(v!=null?v:r.s)*k; g.l+=N(vend(r.c,z.a1))*k; });
      const L=Object.values(G).filter(g=>g.l>0&&g.a>0&&g.a/g.l>=1/3&&g.a/g.l<=3).map(g=>Object.assign(g,{v:Math.round((g.a/g.l-1)*100)})).sort((a,b)=>Math.abs(b.v)-Math.abs(a.v)).slice(0,4);
      if(L.length) tm=`<section class="cm5-c"><header><b>O que mais muda</b><small>${esc(mC(cp))} × ${esc(mC(z.a1))}, por tipo</small></header><ul class="cm5-ls">${L.map(g=>`<li><span>${esc(g.t)}</span><small>${tf(g.l)} → ${tf(g.a)}</small><b class="${g.v>0?'up':g.v<0?'dn':''}">${g.v>0?'▲':g.v<0?'▼':''} ${Math.abs(g.v)}%</b></li>`).join('')}</ul></section>`; }
    /* pensado primeiro para o celular: faixa da situação, número grande com as comparações que rolam para o lado,
       resumo em cartões que deslizam (no computador ficam lado a lado) e a lista por tipo em linhas */
    const hero=`<section class="cm5-vez ${vez.c}" role="status"><i aria-hidden="true">${vez.c==='ag'?'!':vez.c==='ok'?'✓':vez.c==='w'?'↺':'…'}</i><div><b class="cm5-st">${esc(st==='enviada'?'Sua aprovação · '+z.stT:z.stT||vez.t)}</b><p>${vez.d}</p></div></section>
      <section class="cm5-hero"><div class="cm5-num"><small>${z.nV?'Previsão':'Sugestão do painel'} · ${esc(ml)}</small><b>${tf(z.tAlvo)}</b>${z.nV&&z.nAj?`<small>sugestão era ${tf(z.tSkg)}</small>`:''}</div>
        <div class="cm5-cmp">${z.vA!=null?`<div class="${z.vA>0?'up':z.vA<0?'dn':''}"><b>${fp(z.vA)}</b><small>que ${esc(mC(z.a1))}</small></div>`:''}${z.vB!=null?`<div class="${z.vB>0?'up':z.vB<0?'dn':''}"><b>${fp(z.vB)}</b><small>que ${esc(mC(C.bm))}<br>(por dia útil)</small></div>`:''}</div>
        ${['aprovada','lancada'].includes(st)?`<div class="cm2-sta">${stAcoes(D,cp,C,{})}</div>`:''}</section>`;
    /* 02/12 (noite, "o do gestor não precisa de tanto detalhe, só precisa visualizar e entender"): no lugar dos cartões, duas linhas simples */
    const li=[]; try{ const A=acomp(cur), kg=o=>kgIt({d:o.x.d}), tv=A.L.reduce((a,o)=>a+o.v*kg(o),0), tp=A.L.reduce((a,o)=>a+o.p*kg(o),0), R=A.R;
      if(tp&&cp!==cur||tp&&R.pas){ const pc=Math.round(tv/tp*100), esp=Math.round(R.fr*100), rt=R.fr?tv/(tp*R.fr):null;
        li.push(`<div class="cm5-li"><span><b>${esc(MESL[+cur.slice(5,7)-1])} até agora</b> ${tf(tv)} de ${tf(tp)}</span><span class="cm5-mb"><i style="width:${Math.min(100,pc)}%"></i><u style="left:${Math.min(100,esp)}%"></u></span><b class="${rt==null?'':rt>=1.15?'up':rt<=.85?'dn':'ok'}">${rt==null?pc+'%':rt>=1.15?'acima do ritmo':rt<=.85?'abaixo do ritmo':'no ritmo'}</b></div>`); } }catch(e){}
    try{ const m=addM(cur,-1), U=univ(); let tv=0,tp=0; U.its.forEach(x=>{ const k=kgIt({d:x.d}), v=vend(x.c,m), p=prevF(x.c,m); if(v!=null) tv+=v*k; if(p!=null) tp+=p*k; });
      if(tp&&tv){ const a=tv/tp; li.push(`<div class="cm5-li"><span><b>${esc(MESL[+m.slice(5,7)-1])}</b> vendeu ${pcT(a)} do previsto</span><span></span><b class="${acTom(a)==='ok'?'ok':acTom(a)==='warn'?'dn':'up'}">${a>=.85&&a<=1.15?'acertou':a>1.15?'vendeu mais':'vendeu menos'}</b></div>`); } }catch(e){}
    return hero+(li.length?`<section class="cm5-lis">${li.join('')}</section>`:'')+`<h2 class="cm5-h2">Por tipo <small>toque para ver os itens</small></h2>`; }
  function gestorCartoes(cp,D,C,xs){ const st=D.st||'', duA=duM(cp), ok=gestor()&&st==='enviada';
    const L=xs.map(z=>({...z,muda:z.r.vb?Math.abs(z.vv/(z.r.vb/duM(C.bm)*duA)-1)>.2:false}));
    const nAj=L.filter(z=>z.mud).length, nMu=L.filter(z=>z.muda).length, G=O.gf||'';
    const bars=(z)=>{ const a1=C.anos[0], va=a1?vend(z.r.c,a1):null, m=Math.max(N(z.r.vb),N(va),z.vv,1);
      return `<div class="cm3-hb"><span>${esc(mC(C.bm))}</span><s style="width:${N(z.r.vb)/m*100}%"></s><b>${fN(N(z.r.vb))}</b></div>${a1?`<div class="cm3-hb"><span>${esc(mC(a1))}</span><s style="width:${N(va)/m*100}%"></s><b>${va==null?'—':fN(va)}</b></div>`:''}<div class="cm3-hb cur ${z.mud?'aj':''}"><span>${esc(mC(cp))}</span><s style="width:${z.vv/m*100}%"></s><b>${fN(z.vv)}</b></div>`; };
    const card=z=>`<article class="cm3-gc ${z.mud?'aj':''}"><div class="cm3-gt"><div><b>${esc(z.r.d)}</b><small>${esc(z.r.c)}</small></div><div class="cm3-gv">${fN(z.vv)}<small>${z.v==null?'sugestão':'previsão'}</small></div></div>${bars(z)}
      ${z.mud?`<div class="cm3-mot">Ajustado: ${esc(z.o||'sem motivo')} (sugestão ${fN(z.r.s)})</div>`:`<div class="cm3-pq">Por quê: ${esc(z.r.como||'sem venda recente')}</div>`}</article>`;
    const tipos=[...new Set(L.map(z=>z.r.famN))];
    const chips=`<div class="cm2-chips cm3-ch"><button class="cm2-chip ${!G||G==='tipo'?'on':''}" data-act="cm3-gf" data-v="">Por tipo <b>${tipos.length}</b></button><button class="cm2-chip ${G==='aj'?'on':''}" data-act="cm3-gf" data-v="aj">Ajustados <b>${nAj}</b></button><button class="cm2-chip ${G==='muda'?'on':''}" data-act="cm3-gf" data-v="muda">Muda muito de ${esc(mC(C.bm))} <b>${nMu}</b></button></div>`;
    let corpo;
    if(!G&&vGestor()) corpo=`<div class="cm5-rows">${tipos.map(t=>{ const g=L.filter(z=>z.r.famN===t), a1=C.anos[0], kg=g.reduce((a,z)=>a+z.vv*kgIt(z.r),0), kr=g.reduce((a,z)=>a+N(a1?vend(z.r.c,a1):z.r.vb)*kgIt(z.r),0), na=g.filter(z=>z.mud).length, m=Math.max(kg,kr,1), dv=kr>0&&kg/kr>=1/3&&kg/kr<=3?Math.round((kg/kr-1)*100):null, rl=a1?mC(a1):mC(C.bm);
        return `<button class="cm5-row ${na?'aj':''}" data-act="cm3-gt" data-v="${esc(t)}" aria-label="Ver os itens de ${esc(t)}"><span class="cm5-rn"><b>${esc(t)}</b>${na?`<small><em>${na} ajustado${na>1?'s':''} pela analista</em></small>`:''}</span>
          <span class="cm5-rb" title="${esc(rl)}: ${tFmt(kr)} t · ${esc(mC(cp))}: ${tFmt(kg)} t"><s class="bm" style="width:${kr/m*100}%"></s><s class="al" style="width:${kg/m*100}%"></s></span><span class="cm5-rv"><b>${tFmt(kg)} t</b>${dv!=null?`<small class="${dv>0?'up':dv<0?'dn':''}">${dv>0?'▲':dv<0?'▼':''} ${Math.abs(dv)}% vs ${esc(rl)}</small>`:''}</span><span class="cm5-rc" aria-hidden="true">›</span></button>`; }).join('')}</div><p class="cm5-leg"><i class="bm"></i>${esc(C.anos[0]?mC(C.anos[0]):mC(C.bm))}<i class="al"></i>${esc(mC(cp))}</p>`;
    else if(!G) corpo=`<div class="cm3-gcs">${tipos.map(t=>{ const g=L.filter(z=>z.r.famN===t), u=g.reduce((a,z)=>a+z.vv,0), kg=g.reduce((a,z)=>a+z.vv*kgIt(z.r),0), pb=g.reduce((a,z)=>a+N(z.r.pb),0), vb=g.reduce((a,z)=>a+N(z.r.vb),0), na=g.filter(z=>z.mud).length, m=Math.max(u,vb,1);
        return `<button class="cm3-gc ${na?'aj':''}" data-act="cm3-gt" data-v="${esc(t)}"><div class="cm3-gt"><div><b>${esc(t)}</b><small>${g.length} ${g.length===1?'item':'itens'}${na?' · <em>'+na+' ajustado'+(na>1?'s':'')+'</em>':''}</small></div><div class="cm3-gv">${fN(u)}<small>${tFmt(kg)} t</small></div></div>
          <div class="cm3-hb"><span>${esc(mC(C.bm))}</span><s style="width:${vb/m*100}%"></s><b>${fN(vb)}</b></div><div class="cm3-hb cur"><span>${esc(mC(cp))}</span><s style="width:${u/m*100}%"></s><b>${fN(u)}</b></div>
          <div class="cm3-gf"><span>${esc(mC(C.bm))} acertou ${acPill(vb,pb)}</span><span>ver itens ›</span></div></button>`; }).join('')}</div>`;
    else { const sel=L.filter(z=>(G==='aj'&&z.mud)||(G==='muda'&&z.muda)||(G==='tipo'&&z.r.famN===O.gt));
      const tit=G==='tipo'?O.gt:G==='aj'?'Ajustados pela analista':'Mudam muito de '+mC(C.bm);
      corpo=vGestor()?`<div class="cm5-sh" role="dialog" aria-modal="true" aria-label="${esc(tit)}"><div class="cm5-shb" data-act="cm3-gf" data-v=""></div><div class="cm5-shc"><div class="cm5-shh"><span class="cm5-gr" aria-hidden="true"></span><button class="cm5-shx" data-act="cm3-gf" data-v="" aria-label="Fechar">‹ Voltar</button><b>${esc(tit)}</b><small>${sel.length} ${sel.length===1?'item':'itens'}</small></div><div class="cm3-gcs cm5-its">${sel.map(card).join('')||'<div class="empty">Nenhum item.</div>'}</div></div></div>`
        :(G==='tipo'?`<div class="cm2-bar"><button class="btn sec" data-act="cm3-gf" data-v="">‹ Todos os tipos</button><b>${esc(O.gt)}</b></div>`:'')+`<div class="cm3-gcs">${sel.map(card).join('')||'<div class="empty">Nenhum item.</div>'}</div>`; }
    const bar=ok?`<div class="cm3-bf"><span>${nAj} ajustado(s) pela analista</span>${P.ui.bt('Devolver','cm2-dev',{sec:true})}${P.ui.bt('Aprovar '+MESL[+cp.slice(5,7)-1],'cm2-apr')}</div>`:'';
    if(vGestor()){ const a1=C.anos[0]; const simples=z=>{ const r=a1?vend(z.r.c,a1):N(z.r.vb), m=Math.max(N(r),z.vv,1); return `<article class="cm3-gc cm5-it ${z.mud?'aj':''}"><div class="cm3-gt"><div><b>${esc(z.r.d)}</b><small>${esc(z.r.c)}</small></div><div class="cm3-gv">${fN(z.vv)}</div></div>
        <div class="cm3-hb"><span>${esc(a1?mC(a1):mC(C.bm))}</span><s style="width:${N(r)/m*100}%"></s><b>${r==null?'—':fN(r)}</b></div><div class="cm3-hb cur ${z.mud?'aj':''}"><span>${esc(mC(cp))}</span><s style="width:${z.vv/m*100}%"></s><b>${fN(z.vv)}</b></div>${z.mud?`<div class="cm3-mot">Ajustado pela analista: ${esc(z.o||'sem motivo')}</div>`:''}</article>`; };
      if(G) corpo=corpo.replace(/<div class="cm3-gcs cm5-its">[\s\S]*?<\/div><\/div><\/div>$/,'<div class="cm3-gcs cm5-its">'+(L.filter(z=>(G==='aj'&&z.mud)||(G==='muda'&&z.muda)||(G==='tipo'&&z.r.famN===O.gt)).map(simples).join('')||'<div class="empty">Nenhum item.</div>')+'</div></div></div>'); }
    if(vGestor()&&G){ const g0=O.gf; O.gf=''; const base=gestorCartoes(cp,D,C,xs); O.gf=g0; return base.replace('<!--sh-->',corpo); }
    return `${vGestor()?'':chips}${vGestor()&&!G?corpo+'<!--sh-->':corpo}${P.dono()?`<div class="cm2-bar"><button class="lnk" data-act="cm3-vg">voltar para a tabela da analista</button></div>`:''}${bar}`; }

  function vFechada(cp,D){ const its=univ().its, L=its.map(x=>{ const it=(D.itens||{})[x.c], p=it&&it.v!=null?N(it.v):prevF(x.c,cp), v=vend(x.c,cp); return {x,t:tipoDe(x.c,x.d),p,v}; }).filter(z=>N(z.p)||N(z.v));
    const tP=L.reduce((a,z)=>a+N(z.p),0), tV=L.reduce((a,z)=>a+N(z.v),0), du=duM(cp), cert=L.filter(z=>z.p&&N(z.v)/z.p>=.85&&N(z.v)/z.p<=1.15).length, comP=L.filter(z=>z.p).length;
    const tipos=[...new Set(L.map(z=>z.t))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
    const hero=`<section class="cm2-st cm3-hero ok"><div><div class="cm3-big">${fN(tV)}</div><div class="cm3-lb">vendido · a previsão era ${fN(tP)}</div><div class="cm3-tags"><span>acerto ${pcT(tP?tV/tP:null)}</span><span>${du} dias úteis</span><span>${cert} de ${comP} itens acertaram</span></div></div>
      <div class="cm3-dir"><div class="cm3-dots"><i class="on"></i><i class="on"></i><i class="on"></i><span>Mês fechado</span></div><div class="cm2-sta"><button class="btn sec" data-act="cm3-irf" data-v="${cp}">Ver o fechamento</button><button class="btn" data-act="cm2-mesv" data-v="${addM(hojeM(),0)}">Ir para ${esc(MESL[+hojeM().slice(5,7)-1])}</button></div></div></section>`;
    if(!L.length) return `<div class="cm2 cm3">${hero}${P.ui.vazio({tit:'Sem previsão nem venda em '+mL(cp),txt:'Importe a previsão (RPRE0301) e o Extrato em Importar do Focco.'})}</div>`;
    let corpo=''; tipos.forEach(t=>{ const g=L.filter(z=>z.t===t).sort((a,b)=>N(b.p)-N(a.p)), p=g.reduce((a,z)=>a+N(z.p),0), v=g.reduce((a,z)=>a+N(z.v),0);
      corpo+=`<tr class="cm2-fh"><td>${esc(t)} <small>${g.length} ${g.length===1?'item':'itens'}</small></td><td class="n">${fN(p)}</td><td class="n">${fN(v)}</td><td class="n cm3-me">${(v-p>0?'+':'')+fN(v-p)}</td><td class="n">${acPill(v,p)}</td></tr>`+
        g.map(z=>`<tr data-b="${esc((z.x.c+' '+z.x.d).toLowerCase())}"><td class="cm2-d"><code>${esc(z.x.c)}</code> ${esc(z.x.d)}</td><td class="n">${z.p?fN(z.p):'—'}</td><td class="n">${fN(N(z.v))}</td><td class="n cm3-me">${(N(z.v)-N(z.p)>0?'+':'')+fN(N(z.v)-N(z.p))}</td><td class="n">${acPill(N(z.v),z.p)}</td></tr>`).join(''); });
    return `<div class="cm2 cm3">${hero}<div class="cm2-tw"><table class="cm2-t cm2-ct cm3-it"><thead><tr><th>Produto</th><th class="n">Previsão</th><th class="n">Vendido</th><th class="n cm3-me">Diferença</th><th class="n">Acerto</th></tr></thead><tbody>${corpo}</tbody>
      <tfoot><tr><td>Total</td><td class="n">${fN(tP)}</td><td class="n">${fN(tV)}</td><td class="n cm3-me">${(tV-tP>0?'+':'')+fN(tV-tP)}</td><td class="n">${acPill(tV,tP)}</td></tr></tfoot></table></div>${leg3()}</div>`; }
  const leg3=()=>`<div class="cm3-leg"><span><i class="ok"></i>85% a 115%</span><span><i class="crit"></i>acima de 115%</span><span><i class="warn"></i>abaixo de 85%</span></div>`;

  /* ---------- Como foi o mês (fechamento) ---------- */
  function barras(series,cats,cores){ const W=760,H=220,pl=58,pr=8,pt=10,pb=26, mx=Math.max(1,...series.flat()), p10=Math.pow(10,Math.floor(Math.log10(mx))), top=Math.ceil(mx/p10)*p10, n=cats.length, gw=(W-pl-pr)/n, bw=Math.min(28,(gw-12)/series.length), y=v=>pt+(H-pt-pb)*(1-v/top);
    let g=''; for(let i=0;i<=4;i++){ const v=top*i/4; g+=`<line x1="${pl}" x2="${W-pr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line,#e3e8ec)"/><text x="${pl-8}" y="${y(v)+4}" text-anchor="end">${fN(v)}</text>`; }
    cats.forEach((c,i)=>{ const x0=pl+gw*i+(gw-bw*series.length-4*(series.length-1))/2; series.forEach((s,k)=>{ const v=N(s[i]); g+=`<rect x="${x0+k*(bw+4)}" y="${y(v)}" width="${bw}" height="${Math.max(0,H-pb-y(v))}" rx="3" fill="${cores[k]}"><title>${esc(c)}: ${fN(v)}</title></rect>`; }); g+=`<text x="${pl+gw*i+gw/2}" y="${H-8}" text-anchor="middle">${esc(c)}</text>`; });
    return `<svg class="cm3-gr" viewBox="0 0 ${W} ${H}" role="img">${g}</svg>`; }
  function vFech(){ liga(); const cur=hojeM(); if(!O.fm||O.fm>=cur) O.fm=addM(cur,-1); const m=O.fm;
    const topo=`<div class="head"><div><div class="eyebrow">COMERCIAL · FECHAMENTO</div><h1>Como foi ${esc(mL(m))}</h1></div>${mesNav(m,'cm3-fm','',addM(cur,-1))}</div>`;
    if(!(baseOk()&&O.histOk)) return topo+'<section class="card"><div class="empty">Carregando…</div></section>';
    const L=univ().its.map(x=>({x,t:tipoDe(x.c,x.d),p:prevF(x.c,m),v:N(vend(x.c,m)),pn:prevF(x.c,addM(m,1))})).filter(z=>z.p);
    if(!L.length) return topo+avisoDados()+P.ui.vazio({tit:'Sem a previsão de '+mL(m),txt:'Importe a previsão do Focco (RPRE0301) desse mês em Importar do Focco.',bts:[`<button class="btn" data-go="comimp">Importar do Focco</button>`]});
    const tP=L.reduce((a,z)=>a+z.p,0), tV=L.reduce((a,z)=>a+z.v,0), du=duM(m), ac=z=>z.v/z.p, em=L.reduce((a,z)=>a+Math.abs(z.v-z.p),0)/tP;
    const certo=L.filter(z=>ac(z)>=.85&&ac(z)<=1.15).length, ma=addM(m,-12), tA=L.reduce((a,z)=>a+N(vend(z.x.c,ma)),0);
    const acima=L.filter(z=>ac(z)>1.15).sort((a,b)=>(b.v-b.p)-(a.v-a.p)), abaixo=L.filter(z=>ac(z)<.85).sort((a,b)=>(a.v-a.p)-(b.v-b.p));
    const rep=L.filter(z=>z.pn!=null&&z.pn===z.p&&(ac(z)>1.5||ac(z)<.6)).sort((a,b)=>b.p-a.p);
    const li=z=>`<li><span class="cm3-nm"><b>${esc(z.x.d)}</b><small>${esc(z.x.c)} · ${fN(z.v)} de ${fN(z.p)}</small></span>${z.pn!=null&&z.pn===z.p&&(ac(z)>1.5||ac(z)<.6)?'<span class="cm3-rep" title="a previsão do mês seguinte repetiu o mesmo número">↻ repetiu</span>':''}${acPill(z.v,z.p)}</li>`;
    const lista=(xs,tit,tom)=>P.ui.cartao({tit,acoes:`<span class="cm3-pl ${tom}">${xs.length}</span>`,corpo:xs.length?`<ul class="cm3-ls">${xs.slice(0,6).map(li).join('')}</ul>${xs.length>6?`<button class="lnk" data-act="cm2-mesv" data-v="${m}" data-ir="1">ver os ${xs.length} na previsão de ${esc(mC(m))}</button>`:''}`:'<div class="empty">Nenhum.</div>'});
    const ms=[5,4,3,2,1,0].map(i=>addM(m,-i)), PM=((O.b.prev||{}).mes)||{};
    const sp=ms.map(x=>{ const pm=PM[x]||{}; let s=0; for(const c in pm){ const d=descDe(c); if(!ehInt(c,d)) s+=N(pm[c]); } return s; }), sv=ms.map(x=>univ().its.reduce((a,it)=>a+N(vend(it.c,x)),0));
    const nums=P.ui.nums([{r:'Acerto',v:pcT(tV/tP),s:'vendido ÷ previsto',tom:tV/tP<.85||tV/tP>1.15?'warn':''},{r:tV>tP?'Vendeu a mais':'Previu a mais',v:fN(Math.abs(tP-tV)),s:fN(tV)+' vendidos de '+fN(tP)},{r:'Itens que acertaram',v:certo+' de '+L.length,s:'entre 85% e 115%'},{r:'Por dia útil',v:tA?((tV/du)/(tA/duM(ma))-1>=0?'+':'')+Math.round(((tV/du)/(tA/duM(ma))-1)*100)+'%':'—',s:tA?'contra '+mC(ma):du+' dias úteis · sem '+mC(ma)}]);
    const vs=P.ui.cartao({tit:'No total × item a item',corpo:`<div class="cm3-vs"><div><u class="${acTom(tV/tP)}" style="height:${Math.min(70,Math.abs(tV/tP-1)*300+6)}px"></u><b class="${acTom(tV/tP)}">${pcT(tV/tP)}</b><small>acerto no total</small></div><div><u class="warn" style="height:${Math.min(70,em*220+6)}px"></u><b class="warn">${pcT(em)}</b><small>erro médio por item</small></div></div><small class="cm2-mu">Quando o total acerta e o item erra, um item compensa o outro (ex.: papel × plástico).</small>`});
    const rp=P.ui.cartao({tit:'Previsão repetida mesmo errando',acoes:`<span class="cm3-pl warn">${rep.length}</span>`,corpo:rep.length?`<ul class="cm3-ls">${rep.slice(0,6).map(z=>`<li><span class="cm3-nm"><b>${esc(z.x.d)}</b><small>previsto ${fN(z.p)} de novo · vendeu ${fN(z.v)}</small></span>${acPill(z.v,z.p)}</li>`).join('')}</ul>`:'<div class="empty">'+(PM[addM(m,1)]?'Nenhum item repetiu a previsão depois de errar muito.':'Importe a previsão de '+mC(addM(m,1))+' para conferir.')+'</div>'});
    const gr=P.ui.cartao({tit:'Previsão × venda',corpo:barras([sp,sv],ms.map(mC),['var(--cm3-prev,#c3cdd3)','var(--pc-crit,#b9423b)'])+`<div class="cm3-leg"><span><i style="background:var(--cm3-prev,#c3cdd3)"></i>Previsão</span><span><i style="background:var(--pc-crit,#b9423b)"></i>Vendido</span></div>`});
    return topo+avisoDados()+`<div class="cm2 cm3">${nums}<div class="cm3-g2">${vs}${rp}</div><div class="cm3-g2">${lista(acima,'Vendeu mais','crit')}${lista(abaixo,'Vendeu menos','warn')}</div>${gr}</div>`; }

  O.tf={}; O.gf=''; O.gt=''; O.vg=false; O.fm='';
  /* ---------- exportar ---------- */
  function linhasExp(cp){ const D=O.prev[cp]||{}, C=calc(cp); return C.xs.map(r=>({r,v:val(D,r),o:((D.itens||{})[r.c]||{}).o||''})); }
  async function xls(cp){ const L=linhasExp(cp), C=calc(cp), D=O.prev[cp]||{};
    await window.RHRel.xls('Previsao-venda-'+cp,[{nome:'Previsão',cab:['Tipo','Código','Produto'].concat(C.u3.map(mC)).concat(['Média 3 meses',C.anos[0]?mC(C.anos[0]):'Ano passado','Sugestão','Previsão','Observação']),
      linhas:L.map(({r,v,o})=>[r.famN,r.c,r.d].concat(r.v3.map(x=>x==null?'':x)).concat([Math.round(r.med),r.mesmos[0]?N(r.mesmos[0].v):'',r.s,v==null?'':v,o])),tipos:['txt','txt','txt','int','int','int','int','int','int','int','txt'],tot:[3,4,5,6,7,8,9]},
      {nome:'Para lançar no Focco',cab:['Código','Produto','Previsão'],linhas:L.filter(z=>z.v!=null).map(({r,v})=>[r.c,r.d,v]),tipos:['txt','txt','int'],tot:[2]}],
      {tit:'Previsão de venda · '+mL(cp),sub:(ST[D.st||'']||ST[''])[0]}); }
  /* 02/12/2026 (noite 2, "o PDF tem que ser só o código, descrição, previsão anterior e sugestão para poder copiar para o sistema"):
     uma tabela só, em ordem de código; a última coluna é o que vai para o Focco (a previsão ajustada, se houver; senão a sugestão; * = ajustado) */
  async function pdf(cp){ const L=linhasExp(cp).slice().sort((a,b)=>String(a.r.c).localeCompare(String(b.r.c))), C=calc(cp), D=O.prev[cp]||{}, bm=C.bm;
    const temAj=L.some(z=>z.v!=null&&z.v!==z.r.s);
    await window.RHRel.pdf({tit:'Previsão de venda · '+mL(cp),sub:(ST[D.st||'']||ST[''])[0]+(D.aprovada?' · aprovada por '+(D.aprovada.por||''):'')+(temAj?' · * = valor ajustado (diferente da sugestão)':''),
      partes:[{cols:[{t:'Código',w:16},{t:'Descrição',w:74},{t:'Previsão '+mC(bm),w:22,al:'r'},{t:'Sugestão '+mC(cp),w:24,al:'r'}],rows:L.map(({r,v})=>[r.c,r.d,r.pb!=null?fN(r.pb):'—',v!=null?fN(v)+(v!==r.s?' *':''):fN(r.s)])}],
      arq:'Previsao-venda-'+cp,assina:false,semFiltros:true}); }

  /* ---------- ações ---------- */
  document.addEventListener('click',async ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act^="cm2-"]'); if(!b) return; const a=b.dataset.act, cp=alvo(), D=O.prev[cp]||{}, C=O.lig?calc(cp):null;
    try{
      if(a==='cm2-aba'){ O.aba=b.dataset.v; P.render(); return; }
      if(a==='cm2-cs'){ O.cs=b.dataset.v; P.render(); return; }
      if(a==='cm2-mesv'){ O.cp=b.dataset.v; O.ed={}; if(b.dataset.ir||P.S.view!=='comprev') P.go('comprev'); else P.render(); return; } if(a==='cm2-acm'){ O.acp=b.dataset.v; P.render(); return; }
      if(a==='cm2-acpcp'){ O.acPcp=!O.acPcp; P.render(); return; } if(a==='cm2-af'){ O.af=b.dataset.v; P.render(); return; } if(a==='cm2-afam'){ O.afam=O.afam===b.dataset.v?'':b.dataset.v; P.render(); return; }
      if(a==='cm2-axls'){ await acXls(); return; } if(a==='cm2-guiax'){ try{ localStorage.setItem('cm2-guia-'+P.S.uid,'1'); }catch(e){} P.render(); return; }
      if(a==='cm2-irprev'){ O.cp=b.dataset.v; O.ed={}; P.go('comprev'); return; } if(a==='cm2-irac'){ O.acp=hojeM(); O.af=b.dataset.v; O.afam=''; P.go('compxf'); return; }
      if(a==='cm2-rel'){ P.go(b.dataset.v); return; }
      if(a==='cm2-cc'){ O.cc=b.dataset.v; if(b.dataset.ir){ O.cs='prod'; } O.cq=''; P.render(); try{ window.scrollTo(0,0); }catch(e){} return; }
      if(a==='cm2-cxls'){ await consXls(); return; } if(a==='cm2-mxls'){ await mesXls(); return; }
      if(a==='cm2-vdet'){ O.det=!detAgora(); P.render(); return; }
      if(a==='cm2-usa'){ O.ed[cp+'|'+b.dataset.v]=(C.xs.find(r=>r.c===b.dataset.v)||{}).s||0; salvaEd(cp); P.render(); return; }
      if(a==='cm2-usavaz'){ let n=0; C.xs.forEach(r=>{ if(val(D,r)==null){ O.ed[cp+'|'+r.c]=r.s; n++; } }); salvaEd(cp); P.toast(n?n+' item(ns) preenchidos com a sugestão.':'Nenhum item vazio.'); P.render(); return; }
      if(a==='cm2-env'){ const vz=C.xs.filter(r=>val(D,r)==null).length; if(vz&&!confirm(vz+' item(ns) estão sem previsão (contam como zero). Enviar assim mesmo?')) return;
        clearTimeout(tGr); await flush(cp); await grava(cp,{st:'enviada',enviada:{em:new Date().toISOString(),por:eu()},devolvida:null},'Enviada para aprovação'); P.toast('Enviada para o gestor comercial.'); return; }
      if(a==='cm2-apr'){ if(!confirm('Aprovar a previsão de '+mL(cp)+'?')) return; await flush(cp); await grava(cp,{st:'aprovada',aprovada:{em:new Date().toISOString(),por:eu()}},'Aprovada'); O.gAp=false; O.gApOk=cp; P.toast('Previsão aprovada.'); return; }
      if(a==='cm2-dev'){ const m=prompt('Por que está devolvendo? (a analista vê este motivo)'); if(!m) return; O.gAp=false; await flush(cp); await grava(cp,{st:'devolvida',devolvida:{em:new Date().toISOString(),por:eu(),mot:m}},'Devolvida: '+m); P.toast('Devolvida para a analista.'); return; }
      if(a==='cm2-lan'){ await grava(cp,{st:'lancada',lancada:{em:new Date().toISOString(),por:eu()}},'Lançada no Focco'); P.toast('Marcada como lançada no Focco.'); return; }
      if(a==='cm2-reab'){ if(!confirm('Reabrir a previsão de '+mL(cp)+' para a analista ajustar?')) return; await grava(cp,{st:'rascunho'},'Reaberta'); return; }
      if(a==='cm2-xls'){ await xls(cp); return; } if(a==='cm2-pdf'){ await pdf(cp); return; }
      if(a==='cm2-impok'){ await gravaHist(); return; } if(a==='cm2-impx'){ O.imp=null; P.render(); return; }
    }catch(e){ P.erro(e); } });
  document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act^="cm3-"]'); if(!b) return; const a=b.dataset.act, v=b.dataset.v;
    if(a==='cm3-tg'){ O.tf[v]=!O.tf[v]; P.render(); return; }
    if(a==='cm3-tga'){ if(v==='1') O.tf={}; else { const C=calc(alvo()); C.xs.forEach(r=>O.tf[r.famN]=true); } P.render(); return; }
    if(a==='cm3-vg'){ O.vg=!O.vg; O.gf=''; P.render(); try{ window.scrollTo(0,0); }catch(e){} return; }
    if(a==='cm3-gf'){ O.gf=v||''; P.render(); return; } if(a==='cm3-gt'){ O.gf='tipo'; O.gt=v; P.render(); try{ if(!vGestor()) window.scrollTo(0,0); }catch(e){} return; }
    if(a==='cm3-fm'){ O.fm=v; P.render(); return; } if(a==='cm3-irf'){ O.fm=v; P.go('comfech'); return; } });
  async function flush(cp){ clearTimeout(tGr); const tem=Object.keys(O.ed).some(k=>k.startsWith(cp+'|')); if(!tem) return; const D=O.prev[cp]||{}, it=Object.assign({},D.itens||{});
    for(const k in O.ed){ const [m,c]=k.split('|'); if(m!==cp) continue; const r=(calc(cp).xs.find(x=>x.c===c))||{}; it[c]=Object.assign({},it[c]||{},{v:O.ed[k],s:r.s}); delete O.ed[k]; } await grava(cp,{itens:it,st:D.st||'rascunho'},null); }
  document.addEventListener('input',ev=>{ const t=ev.target; if(!t||!t.classList) return; const cp=alvo();
    if(t.id==='cm2-cq'){ O.cq=t.value; const q=O.cq.trim().toLowerCase(); let n=0; document.querySelectorAll('#cm2-res button').forEach(b=>{ const ok=q&&b.dataset.b.includes(q)&&n<25; if(ok) n++; b.hidden=!ok; }); return; }
    if(t.id==='cm2-aq'){ O.aq=t.value; const q=O.aq.trim().toLowerCase(); document.querySelectorAll('.cm2-ac tbody tr[data-b]').forEach(r=>{ r.hidden=q?!r.dataset.b.includes(q):false; }); return; }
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
  const CNIC={cominicio:'grid',comprev:'grafico',comfech:'check',compxf:'lista',comcons:'lupa',comcom:'analise',comdia:'relogio',comimp:'baixar'};
  function navCom(){ const nl=document.getElementById('navlist'); if(!nl) return; const TL=(()=>{ const k=Object.keys(TELAS_C); if(!vGestor()) return k; const F=['comgest','comcarg','comprev','commeses']; return F.concat(k.filter(v=>!F.includes(v))); })(), aqui=TL.includes(P.S.view);
    const ms=P.modsVis?P.modsVis():[], solo=ms.length===1&&ms[0]==='comercial';
    document.body.classList.toggle('com-lat',aqui); if(!aqui){ nl.querySelectorAll('.com-sub').forEach(x=>x.remove()); return; }
    const cv=P.S.view==='comdia'?'comcom':P.S.view, itens=TL.filter(v=>P.viewOk(v)&&TELAS_C[v].menu!==false&&(!['comgest','comcarg','commeses'].includes(v)||vGestor())).map(v=>v==='comtv'?`<a class="navbtn ${solo?'':'gxg-si'}" href="${esc(location.pathname+'?tv=comercial')}" target="_blank" rel="noopener" title="Abre numa aba nova, em tela inteira, para levar à TV">${solo?P.ic(CNIC[v]||'grid',18):''}<span>${esc(TELAS_C[v].nome)} ↗</span></a>`:`<button class="navbtn ${solo?'':'gxg-si'}" data-go="${v}" ${cv===v?'aria-current="page"':''}>${solo?P.ic(CNIC[v]||'grid',18):''}<span>${esc(TELAS_C[v].nome)}</span></button>`).join(''); /* 03/12: a TV Comercial abre numa aba nova (?tv=comercial), como a TV do diário */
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
.cm5p .cm5-top{display:grid;grid-template-columns:minmax(220px,1fr) minmax(360px,520px) minmax(160px,1fr);gap:16px;align-items:start;margin-bottom:14px}
.cm5-dias{display:flex;flex-direction:column;gap:8px}.cm5-dias>div:not(.cm5-ac):not(.cm5-stx){display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid var(--line,#e1e7eb);padding:4px 0;max-width:260px}.cm5-dias span{font-size:12px;font-weight:700;color:var(--muted);letter-spacing:.04em}.cm5-dias b{font-size:20px}
.cm5-stx{border-radius:10px;padding:8px 12px;background:var(--surface-2,#f2f5f7);display:flex;flex-direction:column;gap:2px;margin-top:4px}.cm5-stx b{font-size:14px}.cm5-stx small{color:var(--muted);font-size:12px}.cm5-stx.warn{background:#fff4dc}.cm5-stx.crit{background:#fbe5e3}.cm5-stx.ok{background:#e3f3ea}
.cm5-ac{display:flex;flex-wrap:wrap;gap:6px}.cm5-ac .btn{min-height:36px;padding:6px 12px;font-size:13.5px}
.cm5-rs{border-collapse:collapse;width:100%;font-size:13px;background:var(--surface);border:1px solid #9aa7af}.cm5-rs caption{font-size:13px;font-weight:700;color:#c0392b;margin-bottom:4px;text-align:center}.cm5-rs caption small{color:var(--muted);font-weight:500}
.cm5-rs th,.cm5-rs td{border:1px solid #c9d3d9;padding:3px 8px;text-align:center}.cm5-rs thead th{background:#eef2f5;font-size:11.5px}.cm5-rs tbody th{text-align:right;font-weight:700;font-size:12px;white-space:nowrap}.cm5-rs tfoot th{color:#c0392b;text-align:right}.cm5-rs tfoot td{font-weight:700}
.cm5-lg{display:flex;flex-direction:column;gap:6px;font-size:13px}.cm5-lg span{display:flex;align-items:center;gap:8px}.cm5-lg i{width:16px;height:16px;border-radius:3px;display:inline-block}
.cm5-lg i.vm,.cm5-t td.pc.vm{background:#f4c7c3}.cm5-lg i.am,.cm5-t td.pc.am{background:#fde9a6}.cm5-lg i.vd,.cm5-t td.pc.vd{background:#c8e6c9}
.cm5-tw{max-height:72vh;overflow:auto;border:1px solid #9aa7af;border-radius:4px}
.cm5-t{border-collapse:collapse;width:100%;font-size:13px}.cm5-t th,.cm5-t td{border:1px solid #d3dbe0;padding:3px 7px}
.cm5-t thead th{position:sticky;background:#5f6b73;color:#fff;font-size:11.5px;font-weight:700;text-align:center;line-height:1.2}.cm5-t thead tr:first-child th{top:0;background:#fff;color:var(--ink,#143F54);border-color:#9aa7af}.cm5-t thead tr:nth-child(2) th{top:26px}
.cm5-t thead th.pv{background:#143F54}.cm5-t thead tr.g th:last-child{color:#c0392b}
.cm5-t td.c{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px;text-align:center;white-space:nowrap}.cm5-t td.t{text-align:center;font-size:12px;white-space:nowrap}.cm5-t td.p{font-size:12.5px;min-width:260px}
.cm5-t td.n{text-align:center;white-space:nowrap;font-variant-numeric:tabular-nums}.cm5-t td.pc{font-weight:700}
.cm5-t td.pv{background:#f3f7fa;min-width:120px}.cm5-t td.pv small{display:block;color:var(--muted);font-size:11px}.cm5-t td.pv small .lnk{font-size:11px;padding:0}
.cm5-t .cm2-in{width:100px;height:30px;text-align:center}.cm5-t .cm2-in::placeholder{color:#b3bec5}
.cm5-t tbody tr:hover td:not(.pc):not(.pv){background:#f7fafc}
.cm5-t tfoot td{font-weight:700;background:#eef2f5;position:sticky;bottom:0}
.cm5-nt{margin-top:8px}
@media (max-width:1100px){.cm5p .cm5-top{grid-template-columns:1fr}.cm5-t td.p{min-width:180px}}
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
.cm2-mn{display:flex;align-items:center;gap:4px;background:var(--surface);border:1px solid var(--line,#e3e8ec);border-radius:14px;padding:4px;align-self:center}.cm2-mn span{min-width:150px;text-align:center;font-weight:600}
.cm2-bar select,.cm2-bar input.txt{height:40px!important;border:1px solid var(--line,#d9e0e5);border-radius:10px;padding:0 12px;background:var(--surface);font:inherit;font-size:14px;color:var(--ink)}
.cm2-mnb{width:38px;height:38px;border:0;border-radius:10px;background:transparent;font-size:20px;cursor:pointer;color:var(--ink)}.cm2-mnb:hover:not(:disabled){background:var(--surface-2,#f1f4f6)}.cm2-mnb:disabled{opacity:.3;cursor:default}
.cm2-ad{display:flex;align-items:center;gap:10px;background:color-mix(in srgb,var(--warn,#d08a00) 10%,var(--surface));border:1px solid color-mix(in srgb,var(--warn,#d08a00) 45%,transparent);color:var(--ink);border-radius:12px;padding:9px 14px;margin:0 0 14px;font-size:13.5px}.cm2-ad.crit{background:color-mix(in srgb,var(--pc-crit,#c0392b) 9%,var(--surface));border-color:color-mix(in srgb,var(--pc-crit,#c0392b) 45%,transparent)}.cm2-ad span{flex:1}.cm2-ad svg{color:var(--warn,#d08a00);flex:none}.cm2-ad.crit svg{color:var(--pc-crit,#c0392b)}
.cm2-st{display:flex;gap:18px;align-items:center}.cm2-st>div:first-child{flex:1 1 auto}.cm2-oq{margin:8px 0 2px;font-size:14px}
.cm2-ps{list-style:none;display:flex;gap:0;margin:0;padding:0;flex-wrap:wrap}.cm2-ps li{display:flex;align-items:center;gap:7px;font-size:12.5px;color:var(--muted);padding-right:26px;position:relative}
.cm2-ps li:not(:last-child)::after{content:'';position:absolute;right:8px;top:50%;width:10px;height:1px;background:var(--line,#cfd8de)}
.cm2-ps li span{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:11.5px;font-weight:600;background:var(--surface-2,#eef2f4);color:var(--muted)}
.cm2-ps li.feito span{background:var(--pc-ok,#2e8b57);color:#fff}.cm2-ps li.agora{color:var(--ink);font-weight:600}.cm2-ps li.agora span{background:var(--teal-strong,#143f54);color:#fff}
.cm2-chips{display:flex;gap:6px;flex-wrap:wrap}.cm2-chip{border:1px solid var(--line,#dfe5ea);background:var(--surface);border-radius:999px;padding:7px 12px;font:inherit;font-size:13px;cursor:pointer;color:var(--ink)}.cm2-chip b{font-weight:600;margin-left:3px;color:var(--muted)}
.cm2-chip.on{background:var(--teal-strong,#143f54);border-color:var(--teal-strong,#143f54);color:#fff}.cm2-chip.on b{color:#fff}.cm2-chip.crit:not(.on){border-color:var(--pc-crit,#c0392b);color:var(--pc-crit,#c0392b)}.cm2-chip.crit b{color:inherit}
.cm2-fb{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:6px 22px;margin-bottom:6px}.cm2-fbi{display:grid;grid-template-columns:150px 1fr auto;gap:10px;align-items:center;border:0;background:transparent;padding:6px 8px;border-radius:10px;font:inherit;text-align:left;cursor:pointer;color:var(--ink)}
.cm2-fbi:hover,.cm2-fbi.on{background:var(--surface-2,#f1f4f6)}.cm2-fbn{font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cm2-fbb{position:relative;height:10px;border-radius:6px;background:var(--surface-2,#e9eef1)}.cm2-fbb i{position:absolute;inset:0 auto 0 0;border-radius:6px;background:var(--teal,#2a6f85)}.cm2-fbb i.w{background:var(--warn,#d08a00)}
.cm2-fbb em{position:absolute;top:-4px;bottom:-4px;width:2px;background:var(--ink,#1d2b33);border-radius:2px}.cm2-fbv{font-size:12.5px;white-space:nowrap}.cm2-fbv small{color:var(--muted)}.cm2-fbv b{font-weight:600;margin-left:4px}
.cm2-pb{display:inline-block;width:46px;height:6px;border-radius:4px;background:var(--surface-2,#e9eef1);margin-right:7px;vertical-align:middle;overflow:hidden}.cm2-pb i{display:block;height:100%;background:var(--teal,#2a6f85)}
.cm2-ac td small{display:block;font-size:11px}.cm2-rod{display:flex;justify-content:space-between;gap:14px;align-items:flex-start;margin-top:10px}.cm2-rod .lnk{white-space:nowrap}
.cm2-ini .card{margin:0}.cm2-ini{display:grid;gap:14px}.cm2-g2{display:grid;grid-template-columns:1.3fr 1fr;gap:14px}.cm2-g3{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.cm2-big{font-size:14px;color:var(--muted)}.cm2-big b{font-size:34px;font-weight:300;color:var(--ink);margin-right:4px}
.cm2-pg{position:relative;height:12px;border-radius:8px;background:var(--surface-2,#e9eef1);margin:12px 0 10px}.cm2-pg i{position:absolute;inset:0 auto 0 0;border-radius:8px;background:var(--teal,#2a6f85)}.cm2-pg em{position:absolute;top:-5px;bottom:-5px;width:3px;border-radius:2px;background:var(--ink,#1d2b33)}
.cm2-kv{display:flex;flex-wrap:wrap;gap:6px 22px;font-size:13px;color:var(--muted)}.cm2-kv b{color:var(--ink);font-weight:600}
.cm2-tl{list-style:none;margin:0;padding:0;display:grid;gap:2px}.cm2-tl li{display:grid;grid-template-columns:auto 1fr auto;gap:2px 10px;align-items:baseline;padding:7px 0;border-bottom:1px solid var(--line,#eef1f3);font-size:13px}.cm2-tl li span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cm2-tl li small{grid-column:2/-1;color:var(--muted);font-size:11.5px;margin-top:-2px}
.cm2-dl{list-style:none;margin:0;padding:0;display:grid;gap:10px}.cm2-dl li{display:flex;gap:10px;align-items:flex-start;font-size:13px}.cm2-dl li i{width:9px;height:9px;border-radius:50%;margin-top:5px;flex:none;background:var(--muted)}.cm2-dl li.ok i{background:var(--pc-ok,#2e8b57)}.cm2-dl li.warn i{background:var(--warn,#d08a00)}.cm2-dl li.crit i{background:var(--pc-crit,#c0392b)}.cm2-dl small{display:block;color:var(--muted)}
.cm2-tl2{grid-template-columns:repeat(auto-fill,minmax(380px,1fr));column-gap:28px}
.cm2-guia{background:var(--surface);border:1px solid var(--line,#e3e8ec);border-radius:16px;padding:16px 18px}.cm2-gh{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}.cm2-gh b{font-size:15px}
.cm2-guia ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(4,1fr);gap:14px}.cm2-guia li{display:flex;gap:10px;align-items:flex-start}.cm2-guia li>span{flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:var(--teal-strong,#143f54);color:#fff;font-weight:600;font-size:13px}
.cm2-guia li b{display:block;font-size:13.5px}.cm2-guia li small{display:block;color:var(--muted);font-size:12.5px;margin:2px 0 4px;line-height:1.4}.cm2-guia .lnk{padding:0;font-size:12.5px}
@media(max-width:1100px){.cm2-guia ol{grid-template-columns:1fr 1fr}}@media(max-width:600px){.cm2-guia ol{grid-template-columns:1fr}}
.cm2-relab{margin:0 0 14px;display:inline-flex}
.cm2-ab{display:inline-flex;gap:2px;background:var(--surface-2,#eef2f4);border-radius:12px;padding:3px}.cm2-ab button{border:0;background:transparent;padding:8px 14px;border-radius:9px;font:inherit;font-size:13.5px;cursor:pointer;color:var(--ink)}.cm2-ab button.on{background:var(--surface);color:var(--ink);font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,.08)}
@media(max-width:1100px){.cm2-g2,.cm2-g3{grid-template-columns:1fr}}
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
.cm2-prv tbody tr[data-b] td:nth-child(6)::before{content:'Sugestão'}.cm2-prv tbody tr[data-b] td:nth-child(7)::before{content:'Previsão'}.cm2-prv tbody tr[data-b] td:nth-child(8)::before{content:'vs. sugestão'}
.cm2-prv tbody tr[data-b] td:nth-child(9){grid-column:1/-1}.cm2-prv tbody tr[data-b] td:nth-child(9):empty{display:none}.cm2-prv .cm2-in{width:100%;height:40px;font-size:16px}.cm2-prv .cm2-ob{height:40px;font-size:16px}
.cm2-mes tbody tr[data-b] td:nth-child(3)::before{content:'Previsto'}.cm2-mes tbody tr[data-b] td:nth-child(4)::before{content:'Vendido'}.cm2-mes tbody tr[data-b] td:nth-child(5)::before{content:'Diferença'}.cm2-mes tbody tr[data-b] td:nth-child(6)::before{content:'% previsto'}.cm2-mes tbody tr[data-b]{grid-template-columns:1fr 1fr}
.cm2-t:not(.cm2-ct) tfoot{display:block}.cm2-t:not(.cm2-ct) tfoot tr{display:grid;grid-template-columns:1fr 1fr;gap:6px 14px;background:var(--surface);border:1px solid var(--line,#e3e8ec);border-radius:12px;padding:10px 12px}.cm2-t:not(.cm2-ct) tfoot td:first-child{grid-column:1/-1;font-size:13px}.cm2-t:not(.cm2-ct) tfoot td{border:0;padding:0}.cm2-t:not(.cm2-ct) tfoot td:empty{display:none}
.cm2-prv tfoot td:nth-child(2)::before{content:'Média ';color:var(--muted);font-weight:400}.cm2-prv tfoot td:nth-child(4)::before{content:'Sugestão ';color:var(--muted);font-weight:400}.cm2-prv tfoot td:nth-child(5)::before{content:'Previsão ';color:var(--muted);font-weight:400}.cm2-prv tfoot td:nth-child(3){display:none}
.cm2-ct{font-size:12px}.cm2-ct td,.cm2-ct th{padding:5px}.cm2-tw:has(.cm2-ct){overflow-x:auto;background:var(--surface);border:1px solid var(--line,#e3e8ec)}
.head:has(.cm2-ab){flex-wrap:wrap}.cm2-ab{width:100%}.cm2-ab button{flex:1}
.head:has(.cm2-mn){flex-wrap:wrap}.cm2-mn{width:100%}.cm2-mn span{flex:1}.cm2-st{flex-direction:column}.cm2-ps li{padding-right:14px;font-size:11.5px}.cm2-ps li:not(:last-child)::after{display:none}.cm2-fbi{grid-template-columns:90px 1fr}.cm2-fbv{grid-column:1/-1}.cm2-rod{flex-direction:column}
.cm2-tl2{grid-template-columns:1fr}.cm2-bar .cm2-chips{flex:1 1 100%;min-width:0;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.cm2-chip{flex:none}.cm2-bar #cm2-aq{flex:1 1 60%}
.cm2-ac tbody tr[data-b] td:nth-child(3)::before{content:'Previsto'}.cm2-ac tbody tr[data-b] td:nth-child(4)::before{content:'Vendido'}.cm2-ac tbody tr[data-b] td:nth-child(5)::before{content:'% previsto'}.cm2-ac tbody tr[data-b] td:nth-child(6){grid-column:1/-1}.cm2-ac tbody tr[data-b] td:nth-child(7)::before{content:'Se continuar'}.cm2-ac tbody tr[data-b] td:nth-child(8)::before{content:'Estoque'}.cm2-ac tbody tr[data-b] td:nth-child(9)::before{content:'Pedidos'}.cm2-ac tbody tr[data-b] td:empty{display:none}.cm2-ac tr.cm2-fh td:nth-child(n+2):not(:nth-child(4)){display:none}
}`;
  document.head.appendChild(css);
  /* 02/12: previsão nova (cm3-) */
  /* 02/12/2026 (noite) · previsão visual (cm4-) */
  const css4=document.createElement('style'); css4.id='cm4-css'; css4.textContent=`
  .cm4-hero{align-items:stretch}.cm4-k{font-size:14px;font-weight:700;opacity:.85;margin-bottom:2px}.cm4-hero .cm3-big{font-size:46px;line-height:1.05}
  .cm4-cmp{display:flex;gap:18px;flex-wrap:wrap;margin-top:12px}.cm4-cmp>div{display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.1);border-radius:12px;padding:8px 12px}
  .cm4-cmp b{font-size:20px;white-space:nowrap}.cm4-cmp span{font-size:12.5px;line-height:1.3;opacity:.85}.cm4-cmp .up b{color:#9be3b8}.cm4-cmp .dn b{color:#ffc39a}
  .cm4-stp{list-style:none;margin:0 0 10px;padding:0;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}.cm4-stp li{display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;opacity:.6}
  .cm4-stp li i{font-style:normal;width:22px;height:22px;border-radius:50%;display:inline-grid;place-items:center;border:1.5px solid rgba(255,255,255,.6);font-size:11.5px}
  .cm4-stp li.ok{opacity:.9}.cm4-stp li.ok i{background:#9be3b8;border-color:#9be3b8;color:#123}.cm4-stp li.ag{opacity:1}.cm4-stp li.ag i{background:#fff;color:#16323f;border-color:#fff}
  .cm4-stp li+li::before{content:'';width:14px;height:1.5px;background:rgba(255,255,255,.4);margin-right:2px}
  .cm4-ct{display:grid;grid-template-columns:1fr auto 1fr auto 1fr auto 1fr;align-items:stretch;gap:6px}.cm4-ct>div{min-width:0;background:color-mix(in srgb,var(--line) 35%,transparent);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:2px}
  .cm4-ct>div b{font-size:22px;color:var(--ink,#16323f)}.cm4-ct>div span{font-size:12.5px;color:var(--muted);line-height:1.3}.cm4-ct>div.tot{background:#16323f}.cm4-ct>div.tot b,.cm4-ct>div.tot span{color:#fff}
  .cm4-ct>i{font-style:normal;font-size:22px;font-weight:800;color:var(--muted);align-self:center}
  .cm4-fr{font-size:14.5px;line-height:1.45;margin:0 0 10px}.cm4-fr b.ok{color:var(--ok,#17694a)}.cm4-fr b.warn{color:#9a5b00}.cm4-fr b.crit{color:var(--crit,#b0322a)}
  .cm4-er{display:flex;flex-direction:column;gap:6px;margin-bottom:6px}.cm4-er>div{display:grid;grid-template-columns:130px 1fr 48px;gap:8px;align-items:center;font-size:13px}.cm4-er s{display:block;height:12px;border-radius:6px;text-decoration:none}
  .cm4-er s.ok{background:#3b9a6b}.cm4-er s.warn{background:#e0a33a}.cm4-er s.crit{background:#c4473f}.cm4-er b{text-align:right}
  .cm4-lg{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--muted);flex-wrap:wrap}.cm4-lg i{width:12px;height:8px;border-radius:3px;display:inline-block;margin-left:6px}
  .cm4-lg i.ly,.cm4-tb s.ly{background:#c9d4da}.cm4-lg i.bm,.cm4-tb s.bm{background:#7fa7c2}.cm4-lg i.al,.cm4-tb s.al{background:#16323f}
  .cm4-tp{display:flex;flex-direction:column;gap:10px}.cm4-tr{display:grid;grid-template-columns:minmax(120px,190px) minmax(0,1fr) 90px;gap:12px;align-items:center}
  .cm4-tn b{display:block;font-size:14px}.cm4-tn small{font-size:12px;color:var(--muted)}.cm4-tb{display:flex;flex-direction:column;gap:3px}.cm4-tb s{display:block;height:9px;border-radius:5px;text-decoration:none;min-width:2px}.cm4-tb s.al{height:12px}
  .cm4-tv{text-align:right}.cm4-tv small{display:block;font-size:11px;color:var(--muted)}
  .cm4-det{margin-top:12px}.cm4-det summary{cursor:pointer;font-weight:700;color:var(--teal-strong,#1f5f99);font-size:13.5px}
  .cm4-lin{display:flex;flex-wrap:wrap;gap:4px 22px;font-size:13px;color:var(--muted);background:var(--card,#fff);border:1px solid var(--line);border-radius:12px;padding:9px 14px;margin:10px 0}.cm4-lin b{color:var(--ink,#16323f)}
  .cm4-hero{padding-top:18px!important;padding-bottom:18px!important}.cm4-hero .cm3-big{font-size:38px!important}.cm4-cmp{margin-top:8px!important}
  .cm4-sub{margin-top:8px;font-size:12.5px;opacity:.8}.cm4-st{font-size:13px;font-weight:800;text-align:right;margin-bottom:6px;opacity:.9}
  .cm4-h2{font-size:18px;margin:22px 0 8px}.cm4-h2 small{display:block;font-size:13px;font-weight:500;color:var(--muted);margin-top:2px}
  @media (max-width:1100px){.cm4-ct{grid-template-columns:1fr 1fr}.cm4-ct>i{display:none}}
  @media (max-width:760px){.cm4-tr{grid-template-columns:1fr 70px}.cm4-tb{grid-column:1/-1;order:3}.cm4-ct>i{display:none}.cm4-er>div{grid-template-columns:110px 1fr 44px}.cm4-stp{justify-content:flex-start}}
  /* gestor comercial · celular primeiro (02/12 noite: "o layout do celular não pode ser uma cópia do computador") */
  body:has(.cm5) #view .head{margin-bottom:8px!important}body:has(.cm5) #view .head h1{font-size:20px!important}
  @media (max-width:899px){body:has(.cm5) #view .head{flex-direction:column!important;align-items:stretch!important;gap:6px!important}body:has(.cm5) #view .head>*{width:100%;max-width:100%}
    body:has(.cm5) #view .head h1{font-size:18px!important;line-height:24px!important}body:has(.cm5) .cm2-mn{min-height:40px;width:100%;justify-content:space-between}body:has(.cm5) .cm2-mn span{font-size:14.5px}}
  .cm5-vez{display:flex;gap:12px;align-items:flex-start;background:var(--card,#fff);border:1px solid var(--line);border-left:5px solid #93a1ad;border-radius:14px;padding:12px 14px;margin-bottom:10px}
  .cm5-vez>i{font-style:normal;flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-weight:900;background:#eef1f3;color:#5d6e77}
  .cm5-vez.ag{border-left-color:#f2a33a;background:#fff8ec}.cm5-vez.ag>i{background:#f2a33a;color:#3b2200}.cm5-vez.ok{border-left-color:#3b9a6b}.cm5-vez.ok>i{background:#3b9a6b;color:#fff}.cm5-vez.w{border-left-color:#c4473f}.cm5-vez.w>i{background:#c4473f;color:#fff}
  .cm5-st{font-size:14.5px}.cm5-vez p{margin:2px 0 0;font-size:13.5px;line-height:1.4;color:var(--muted)}
  .cm5-hero{background:linear-gradient(135deg,#163c52,#1f5f7a);color:#fff;border-radius:18px;padding:16px}
  .cm5-num small{display:block;font-size:12.5px;opacity:.8}.cm5-num b{display:block;font-size:42px;line-height:1.05;margin:2px 0 4px;letter-spacing:-.02em}
  .cm5-cmp{display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;margin:8px -16px 0;padding:0 16px}.cm5-cmp::-webkit-scrollbar{display:none}
  .cm5-cmp>div{flex:0 0 auto;scroll-snap-align:start;background:rgba(255,255,255,.12);border-radius:12px;padding:8px 12px}.cm5-cmp b{display:block;font-size:19px}.cm5-cmp small{font-size:11.5px;opacity:.85;line-height:1.25;display:block}
  .cm5-cmp .up b{color:#9be3b8}.cm5-cmp .dn b{color:#ffc39a}.cm5-hero .cm2-sta{margin-top:12px;display:flex;gap:8px;flex-wrap:wrap}
  .cm5-g{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;margin:12px -16px 4px;padding:2px 16px 6px}.cm5-g::-webkit-scrollbar{display:none}
  .cm5-g>.cm5-c{flex:0 0 86%;scroll-snap-align:center}
  .cm5-dots{display:flex;justify-content:center;gap:5px;margin-bottom:6px}.cm5-dots i{width:6px;height:6px;border-radius:50%;background:#c9d4da}
  .cm5-c{background:var(--card,#fff);border:1px solid var(--line);border-radius:16px;padding:14px 16px;box-shadow:0 1px 2px rgba(22,60,82,.05)}.cm5-c header{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:8px}.cm5-c header b{font-size:15px}.cm5-c header small{font-size:12px;color:var(--muted);text-align:right}
  .cm5-big b{display:block;font-size:28px;color:var(--ink,#16323f)}.cm5-big span{font-size:13px;color:var(--muted)}
  .cm5-pg{position:relative;height:12px;border-radius:6px;background:color-mix(in srgb,var(--line) 70%,transparent);margin:10px 0 4px}.cm5-pg i{position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:#1f5f7a}.cm5-pg u{position:absolute;top:-4px;bottom:-4px;width:2px;background:#f2a33a}
  .cm5-pgl{display:flex;justify-content:space-between;font-size:11.5px;color:var(--muted)}
  .cm5-kv{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:10px}.cm5-kv>div{background:color-mix(in srgb,var(--line) 35%,transparent);border-radius:10px;padding:7px 8px}.cm5-kv small{display:block;font-size:10.5px;color:var(--muted)}.cm5-kv b{font-size:14px}
  .cm5-kv .up b{color:#17694a}.cm5-kv .dn b{color:#b0322a}.cm5-kv .ok b{color:#1f5f7a}
  .cm5-ac{display:flex;align-items:center;gap:12px;margin:6px 0 10px}.cm5-ac b{font-size:34px}.cm5-ac span{font-size:13px;color:var(--muted);line-height:1.35}.cm5-ac.ok b{color:#17694a}.cm5-ac.warn b{color:#9a5b00}.cm5-ac.crit b{color:#b0322a}
  .cm5-ls{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}.cm5-ls li{display:grid;grid-template-columns:1fr auto;grid-template-areas:"t v" "s v";column-gap:10px}.cm5-ls li span{grid-area:t;font-weight:700;font-size:14px}.cm5-ls li small{grid-area:s;font-size:12px;color:var(--muted)}.cm5-ls li b{grid-area:v;align-self:center;font-size:15px}.cm5-ls b.up{color:#17694a}.cm5-ls b.dn{color:#b0322a}
  .cm5-lis{background:var(--card,#fff);border:1px solid var(--line);border-radius:14px;margin:10px 0 2px;overflow:hidden}
  .cm5-li{display:grid;grid-template-columns:1fr 70px auto;gap:10px;align-items:center;padding:10px 14px;font-size:13.5px;color:var(--muted)}.cm5-li+.cm5-li{border-top:1px solid color-mix(in srgb,var(--line) 70%,transparent)}
  .cm5-li b{color:var(--ink,#16323f)}.cm5-li>b{font-size:13px;white-space:nowrap}.cm5-li>b.up{color:#17694a}.cm5-li>b.dn{color:#b0322a}.cm5-li>b.ok{color:#1f5f7a}
  .cm5-mb{position:relative;height:8px;border-radius:4px;background:color-mix(in srgb,var(--line) 70%,transparent)}.cm5-mb i{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:#1f5f7a}.cm5-mb u{position:absolute;top:-3px;bottom:-3px;width:2px;background:#f2a33a}
  .cm5-leg{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--muted);margin:8px 2px 0}.cm5-leg i{width:12px;height:6px;border-radius:3px;display:inline-block;margin-left:6px}.cm5-leg i.bm{background:#c9d4da}.cm5-leg i.al{background:#1f5f7a}
  .cm5-h2{font-size:17px;margin:14px 0 8px;display:flex;align-items:baseline;gap:8px}.cm5-h2 small{font-size:12.5px;font-weight:500;color:var(--muted)}
  .cm5 .cm3-ch{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:0 -16px 8px;padding:0 16px}
  .cm5-rows{display:flex;flex-direction:column;background:var(--card,#fff);border:1px solid var(--line);border-radius:16px;overflow:hidden}
  .cm5-row{font:inherit;text-align:left;background:none;border:0;border-top:1px solid color-mix(in srgb,var(--line) 70%,transparent);display:grid;grid-template-columns:minmax(0,1fr) auto 14px;grid-template-areas:"n v c" "b b c";gap:6px 10px;align-items:center;padding:12px 14px;cursor:pointer;min-height:64px;color:inherit}
  .cm5-row:first-child{border-top:0}.cm5-row:active{background:color-mix(in srgb,var(--teal) 6%,transparent)}.cm5-row.aj{box-shadow:inset 4px 0 0 #f2a33a}
  .cm5-rn{grid-area:n;min-width:0}.cm5-rn b{display:block;font-size:15px}.cm5-rn small{font-size:12px;color:var(--muted)}.cm5-rn em{color:#9a5b00;font-style:normal;font-weight:700}
  .cm5-rb{grid-area:b;display:flex;flex-direction:column;gap:3px}.cm5-rb s{display:block;height:6px;border-radius:3px;text-decoration:none;min-width:2px}.cm5-rb s.bm{background:#c9d4da}.cm5-rb s.al{background:#1f5f7a}
  .cm5-rv{grid-area:v;text-align:right}.cm5-rv b{display:block;font-size:16px}.cm5-rv small{font-size:12px;font-weight:700;color:var(--muted)}.cm5-rv small.up{color:#17694a}.cm5-rv small.dn{color:#b0322a}.cm5-rc{grid-area:c;color:var(--muted);font-size:20px}
  .cm5-sh{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;justify-content:flex-end}.cm5-shb{position:absolute;inset:0;background:rgba(10,30,40,.45)}
  .cm5-shc{position:relative;background:var(--surface,#f4f6f8);border-radius:20px 20px 0 0;max-height:88vh;display:flex;flex-direction:column;box-shadow:0 -10px 30px rgba(0,0,0,.2);animation:cm5up .2s ease-out}
  @keyframes cm5up{from{transform:translateY(40px);opacity:.6}to{transform:none;opacity:1}}@media (prefers-reduced-motion:reduce){.cm5-shc{animation:none}}
  .cm5-shh{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:8px;padding:8px 14px 10px;border-bottom:1px solid var(--line);position:relative}.cm5-shh b{font-size:16px;text-align:center}.cm5-shh small{font-size:12px;color:var(--muted)}
  .cm5-gr{position:absolute;top:6px;left:50%;width:40px;height:4px;margin-left:-20px;border-radius:2px;background:#c9d4da}.cm5-shx{font:inherit;font-weight:700;font-size:14px;background:none;border:0;color:var(--teal-strong,#1f5f99);padding:10px 4px;cursor:pointer}
  .cm5-its{overflow-y:auto;padding:12px 14px calc(16px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:10px}
  @media (max-width:899px){.cm5 .cm3-bf{position:fixed;left:0;right:0;bottom:calc(60px + env(safe-area-inset-bottom,0px));margin:0;border-radius:16px 16px 0 0;z-index:40}.cm5{padding-bottom:150px}}
  @media (min-width:900px){
    .cm5-vez{align-items:center}.cm5-hero{display:grid;grid-template-columns:auto 1fr;gap:10px 28px;align-items:center;padding:18px 22px}.cm5-cmp{margin:0;padding:0;overflow:visible;justify-content:flex-end;flex-wrap:wrap}.cm5-hero .cm2-sta{grid-column:1/-1;justify-content:flex-end}
    .cm5-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));overflow:visible;margin:12px 0;padding:0}.cm5-g>.cm5-c{flex:none}.cm5-dots{display:none}
    .cm5 .cm3-ch{margin:0 0 8px;padding:0}
    .cm5-rows{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:10px;background:none;border:0;border-radius:0;overflow:visible}.cm5-row{border:1px solid var(--line);border-radius:14px;background:var(--card,#fff)}.cm5-row:hover{border-color:#b9cfe4}
    .cm5-sh{justify-content:center;align-items:flex-end;flex-direction:row}.cm5-shc{position:fixed;top:0;right:0;bottom:0;width:min(560px,92vw);max-height:none;border-radius:0;animation:cm5ld .2s ease-out}@keyframes cm5ld{from{transform:translateX(40px);opacity:.6}to{transform:none;opacity:1}}.cm5-gr{display:none}
  }
  `; document.head.appendChild(css4);
  const css3=document.createElement('style'); css3.id='cm3-css'; css3.textContent=`
.cm3{--cm3-prev:#c3cdd3}
.cm3-hero{background:linear-gradient(135deg,var(--teal-strong,#143f54),#1f5f7c)!important;color:#fff;border:0!important;border-radius:20px!important;padding:20px 24px!important;display:flex;gap:18px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.cm3-hero small,.cm3-hero .cm2-mu{color:rgba(255,255,255,.75)!important}.cm3-big{font-size:42px;font-weight:600;letter-spacing:-.03em;line-height:1;font-variant-numeric:tabular-nums}.cm3-lb{font-size:13px;opacity:.85;margin-top:4px}
.cm3-tags{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.cm3-tags span{background:rgba(255,255,255,.14);border-radius:999px;padding:5px 11px;font-size:13px}
.cm3-dir{display:flex;flex-direction:column;align-items:flex-end;gap:8px;flex:0 1 auto!important}.cm3-dots{display:flex;gap:6px;align-items:center;font-size:13px}.cm3-dots i{width:28px;height:5px;border-radius:5px;background:rgba(255,255,255,.25)}.cm3-dots i.on{background:#fff}.cm3-dots span{margin-left:6px}
.cm3-hero .btn{background:#fff;color:var(--teal-strong,#143f54);border-color:#fff}.cm3-hero .btn.sec{background:transparent;color:#fff;border-color:rgba(255,255,255,.5)}.cm3-hero .lnk{color:#fff}.cm3-hero .cm2-cf{background:rgba(255,255,255,.16);color:#fff}
.cm3-g2{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px}.cm3-g2>*{margin:0}
.cm3-db{display:grid;grid-template-columns:62px 1fr 30px;gap:8px;align-items:center;font-size:12.5px;color:var(--muted)}.cm3-db+.cm3-db{margin-top:7px}.cm3-db s{display:block;height:12px;border-radius:6px;background:var(--cm3-prev);text-decoration:none}.cm3-db.cur s{background:var(--teal,#2a6f85)}.cm3-db.cur{color:var(--ink);font-weight:600}.cm3-db b{text-align:right;font-variant-numeric:tabular-nums}
.cm3-vs{display:flex;gap:14px;align-items:flex-end;margin-bottom:8px}.cm3-vs div{flex:1;text-align:center}.cm3-vs u{display:block;margin:0 auto 6px;width:46px;border-radius:8px 8px 3px 3px;text-decoration:none}.cm3-vs b{font-size:24px;font-weight:600;display:block}.cm3-vs small{color:var(--muted);font-size:12px}
.cm3-vs .ok,.cm3-leg i.ok{background:var(--pc-ok,#2e8b57)}.cm3-vs .warn,.cm3-leg i.warn{background:var(--warn,#c99a2e)}.cm3-vs .crit,.cm3-leg i.crit{background:var(--pc-crit,#b9423b)}.cm3-vs b.ok{background:none;color:var(--pc-ok,#2e8b57)}.cm3-vs b.warn{background:none;color:var(--warn,#c99a2e)}.cm3-vs b.crit{background:none;color:var(--pc-crit,#b9423b)}
.cm3-pl{display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:600;border-radius:999px;padding:2px 9px;white-space:nowrap}.cm3-pl::before{content:'';width:6px;height:6px;border-radius:9px;background:currentColor}
.cm3-pl.ok{background:var(--pc-ok-bg,#e3f2e9);color:var(--pc-ok,#2e8b57)}.cm3-pl.warn{background:var(--pc-warn-bg,#fbf1dc);color:var(--pc-warn,#9a6b12)}.cm3-pl.crit{background:var(--pc-crit-bg,#f8e3e1);color:var(--pc-crit,#b9423b)}.cm3-pl.info{background:var(--teal-tint,#e3eef2);color:var(--teal-strong,#143f54)}
.cm3-tw{overflow-x:auto}.cm3-t{width:100%;border-collapse:collapse;font-size:13px}.cm3-t th{font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted);text-align:left;padding:7px 8px;border-bottom:1px solid var(--line,#e3e8ec)}.cm3-t td{padding:7px 8px;border-bottom:1px solid var(--line,#eef1f3)}.cm3-t .n{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.cm3-t tfoot td{font-weight:600;border-top:2px solid var(--line,#d9e0e5)}
.cm3-it.cm2-ct{font-size:13px}.cm3-it .cm2-d{min-width:220px}.cm3-it .cm2-d code{margin-right:4px}.cm3-it .cm2-ob{margin-top:6px;max-width:260px;height:30px;font-size:12.5px}.cm3-gh{cursor:pointer}.cm3-gh:hover td{filter:brightness(.98)}
.cm3-it .cm2-in.aj{border-color:var(--warn,#c99a2e);background:var(--pc-warn-bg,#fbf1dc)}.cm3-mot{display:block;color:var(--pc-warn,#9a6b12);font-size:12px;font-weight:600;margin-top:3px}
.cm3-leg{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--muted)}.cm3-leg span{display:inline-flex;align-items:center;gap:6px}.cm3-leg i{width:11px;height:11px;border-radius:3px;display:inline-block}
.cm3-ch{margin:2px 0}.cm3-gcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px}
.cm3-gc{background:var(--surface);border:1px solid var(--line,#e3e8ec);border-radius:16px;padding:14px 16px;display:flex;flex-direction:column;gap:9px;min-width:0;text-align:left;font:inherit;color:inherit}button.cm3-gc{cursor:pointer}button.cm3-gc:hover{border-color:var(--teal,#2a6f85)}
.cm3-gc.aj{border-color:var(--warn,#c99a2e);box-shadow:inset 3px 0 0 var(--warn,#c99a2e)}.cm3-gt{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}.cm3-gt b{display:block;font-weight:600;font-size:13.5px}.cm3-gt small{color:var(--muted);font-size:12px}.cm3-gt em{font-style:normal;color:var(--pc-warn,#9a6b12);font-weight:600}
.cm3-gv{font-size:24px;font-weight:600;letter-spacing:-.02em;text-align:right;line-height:1;white-space:nowrap;font-variant-numeric:tabular-nums}.cm3-gv small{display:block;font-size:11.5px;font-weight:400;color:var(--muted);letter-spacing:0;margin-top:3px}
.cm3-hb{display:grid;grid-template-columns:58px 1fr 64px;gap:8px;align-items:center;font-size:12px;color:var(--muted)}.cm3-hb s{display:block;height:9px;border-radius:5px;background:var(--cm3-prev);text-decoration:none}.cm3-hb.cur s{background:var(--teal,#2a6f85)}.cm3-hb.cur.aj s{background:var(--warn,#c99a2e)}.cm3-hb b{text-align:right;color:var(--ink);font-weight:500;font-variant-numeric:tabular-nums}
.cm3-pq{font-size:12.5px;color:var(--muted);background:var(--surface-2,#f4f6f8);border-radius:10px;padding:7px 10px}.cm3-gf{display:flex;justify-content:space-between;align-items:center;font-size:12.5px;color:var(--muted)}
.cm3-bf{position:sticky;bottom:0;z-index:5;display:flex;gap:10px;align-items:center;justify-content:flex-end;flex-wrap:wrap;background:var(--surface);border:1px solid var(--line,#e3e8ec);border-radius:16px 16px 0 0;padding:12px 14px calc(12px + env(safe-area-inset-bottom,0px));box-shadow:0 -8px 24px rgba(15,30,40,.08)}.cm3-bf span{margin-right:auto;font-size:13px;color:var(--muted)}
.cm3-ls{list-style:none;margin:0;padding:0}.cm3-ls li{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--line,#eef1f3)}.cm3-ls li:last-child{border:0}.cm3-nm{flex:1;min-width:0}.cm3-nm b{display:block;font-weight:500;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cm3-nm small{color:var(--muted);font-size:12px}
.cm3-rep{font-size:11.5px;color:var(--pc-warn,#9a6b12);font-weight:600;white-space:nowrap}.cm3-gr{width:100%;height:auto;max-height:300px}.cm3-gr text{fill:var(--muted);font-size:11px}
:root[data-theme="dark"] .cm3{--cm3-prev:#4a5a63}
@media(max-width:760px){
.cm3-hero{padding:18px!important;border-radius:18px!important}.cm3-big{font-size:36px}.cm3-dir{align-items:stretch;width:100%}.cm3-dir .cm2-sta .btn{flex:1 1 0}
.cm3-hero.tem-bf .cm2-sta{display:none}
body.com-lat .head:has(.cm2-mn) h1{display:none}body.com-lat .head:has(.cm2-mn) .eyebrow{margin-bottom:6px}
.cm3-it .cm3-me,.cm3-t .cm3-me{display:none}.cm3-it .cm2-d{min-width:0}.cm3-it .cm2-in{width:84px}
.cm3-gcs{grid-template-columns:1fr}.cm3-ch{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.cm3-bf{margin:0 -16px;border-radius:16px 16px 0 0}.cm3-bf .btn{flex:1 1 0;height:46px;font-size:15px}.cm3-bf span{flex:1 1 100%}
}`;
  document.head.appendChild(css3);

  const relAbas=v=>`<div class="cm2-ab cm2-relab">${[['comcom','Produção × Comercial (mês)'],['comdia','Como foi o dia']].map(([k,t])=>`<button class="${v===k?'on':''}" data-act="cm2-rel" data-v="${k}">${t}</button>`).join('')}</div>`;
  /* 02/12: a Previsão de venda é a primeira tela; "Como foi o mês" (fechamento) é nova; o Início antigo saiu da lateral */

  /* ---------- 29/12/2026 ("refazer o login do gestor comercial, mais fácil e bonito como o tablet do supervisor; ela vai usar mais no
     celular e no tablet; precisa ser fácil de entender"): tela inicial própria do gestor comercial (perfil comgestor), no jeito do tablet
     do supervisor (js/99f): números grandes no alto, uma faixa com o que é com ela (aprovar a previsão, com os botões grandes Aprovar /
     Devolver), um cartão por tipo com a barra do mês e o traço de onde deveria estar, e atalhos grandes. Abre sozinha no login dela.
     No celular e no tablet, a Previsão do gestor abre nos cartões por tipo (vPrev3) e não na planilha. ---------- */
  const vGestorPerfil=()=>perfil()==='comgestor'&&!P.dono();
  const gestMes=()=>{ const cur=hojeM(), prox=addM(cur,1); ligaPrev(cur); ligaPrev(prox); const Dc=O.prev[cur]; return Dc&&Dc.st==='enviada'?cur:prox; };
  const hrAgora=()=>{ const d=new Date(); return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); };
  function vGest(){ liga(); const nm=String(P.nomeDe(P.S.uid)||'').split(' ')[0], h=new Date().getHours(), oi=(h<12?'Bom dia':h<18?'Boa tarde':'Boa noite')+(nm?', '+nm:'');
    const topo=P.cgTopo?P.cgTopo(oi):`<div class="cmg-top"><h1>${esc(oi)}</h1></div>`, topoN=P.cgTopo?P.cgTopo(oi,{stats:true}):topo;
    /* a previsão: faixa fina quando a analista envia; tocar abre o cartão grande com Aprovar / Devolver */
    let vez='';
    if(baseOk()&&O.histOk){ const tm=gestMes(), D=O.prev[tm];
      if(D&&(D.st||'')==='enviada'&&gestor()){ const ml=MESL[+tm.slice(5,7)-1];
        if(O.gAp){ const C=calc(tm), tS=C.xs.reduce((a,r)=>{ const it=(D.itens||{})[r.c]; return a+(it&&it.v!=null?N(it.v):N(r.s)); },0);
          return `<div class="cmg">${topo}<button class="cmg-volta" data-act="cmg-apv" data-v="0">‹ Voltar</button><section class="cmg-vez ag" role="status"><small>PRECISA DE VOCÊ</small><h2>Aprovar a previsão de ${esc(ml)}</h2><p class="cmg-q"><b>${fN(tS)}</b> sacos</p>
            <div class="cmg-bts"><button class="cmg-bt ok" data-act="cm2-apr" data-cmg-cp="${tm}">✓ Aprovar</button><button class="cmg-bt no" data-act="cm2-dev" data-cmg-cp="${tm}">Devolver</button></div>
            <button class="cmg-bt sec" data-act="cmg-ver" data-v="${tm}">Ver os produtos antes</button></section></div>`; }
        vez=`<button class="cmg-fx" data-act="cmg-ver" data-v="${tm}"><span class="cmg-fxi" aria-hidden="true">${P.ic('calendario',22)}</span><span class="cmg-fxt"><b>Previsão de ${esc(ml)}</b><small>esperando você aprovar</small></span><span class="cmg-fxa">Abrir ›</span></button>`; }
      else if(D&&O.gApOk===tm){ vez=`<div class="cmg-fx ok" role="status"><span class="cmg-fxi" aria-hidden="true">✓</span><span class="cmg-fxt"><b>Previsão de ${esc(MESL[+tm.slice(5,7)-1])} aprovada</b><small>a analista lança no Focco</small></span></div>`; } }
    return `<div class="cmg">${topoN}${vez}${P.cgHoje?P.cgHoje():''}</div>`; }
  /* 29/12 ("pode ver os meses anteriores"): aba Meses — os 6 últimos meses fechados, vendido × previsto, em barras; tocar abre Como foi o mês */
  function vMeses(){ liga(); const cur=hojeM();
    const topo=`<div class="cmg">${P.cgTopo?P.cgTopo('Meses anteriores',{sub:'Quanto foi vendido do que estava previsto',live:false}):'<div class="cmg-top"><h1>Meses anteriores</h1></div>'}`;
    if(!(baseOk()&&O.histOk)) return topo+'<section class="cmg-vez"><h2>Carregando…</h2></section></div>';
    const ms=[6,5,4,3,2,1].map(k=>addM(cur,-k)).map(m=>{ let v=0,p=0; univ().its.forEach(x=>{ const a=vend(x.c,m), b=prevF(x.c,m); if(a!=null) v+=a; if(b!=null) p+=b; }); return {m,v,p,a:p?v/p:null}; }).filter(z=>z.v>0);
    if(!ms.length) return topo+'<section class="cmg-vez"><h2>Ainda sem meses fechados no painel.</h2></section></div>';
    const tom=a=>a==null?'':a>=1.15?'info':a<=.85?'warn':'ok', mx=Math.max(1.3,...ms.map(z=>z.a||0)), ml=m=>MES[+m.slice(5,7)-1];
    const graf=`<section class="cmg-gr" aria-label="Vendido do previsto por mês"><div class="cmg-grb">${ms.map(z=>`<button class="cmg-grc ${tom(z.a)}" data-act="cm3-irf" data-v="${z.m}" aria-label="${esc(MESL[+z.m.slice(5,7)-1])}: ${z.a==null?'sem previsão':Math.round(z.a*100)+'% do previsto'}"><b>${z.a==null?'—':Math.round(z.a*100)+'%'}</b><span><i style="height:${z.a==null?2:Math.max(4,z.a/mx*100)}%"></i></span><small>${esc(ml(z.m))}</small></button>`).join('')}<u style="bottom:${Math.round(24+150/mx)}px" aria-hidden="true"></u></div><p class="cmg-grl"><u></u> 100% do previsto</p></section>`;
    const lst=`<div class="cmg-fams" role="list">${ms.slice().reverse().map(z=>{ const c=tom(z.a), t=z.a==null?'Sem previsão':z.a>=1.15?'Vendeu mais que o previsto':z.a<=.85?'Vendeu menos que o previsto':'Vendeu o previsto';
      return `<button class="cmg-fam ${c}" data-act="cm3-irf" data-v="${z.m}"><span class="cmg-fn"><b>${esc(MESL[+z.m.slice(5,7)-1].replace(/^./,x=>x.toUpperCase()))}${z.m.slice(0,4)!==cur.slice(0,4)?' de '+z.m.slice(0,4):''}</b><em>${esc(t)}</em><small class="cmg-ms">${fN(z.v)} de ${z.p?fN(z.p):'—'} sacos</small></span><b class="cmg-fp">${z.a==null?'—':Math.round(z.a*100)+'%'}</b></button>`; }).join('')}</div>`;
    return topo+graf+lst+'</div>'; }
  document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-cmg-cp]'); if(b){ O.cp=b.dataset.cmgCp; O.ed={}; } },true);
  document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act^="cmg-"]'); if(!b) return; const a=b.dataset.act;
    if(a==='cmg-fam'){ O.acp=hojeM(); O.afam=b.dataset.v; O.af=''; O.aq=''; O.acPcp=false; P.go('compxf'); try{ window.scrollTo(0,0); }catch(e){} }
    if(a==='cmg-cards'){ O.gPl=false; O.det=null; P.render(); try{ window.scrollTo(0,0); }catch(e){} }
    if(a==='cmg-pl'){ O.gPl=true; O.det=false; P.render(); try{ window.scrollTo(0,0); }catch(e){} }
    if(a==='cmg-apv'){ O.gAp=b.dataset.v==='1'; P.render(); try{ window.scrollTo(0,0); }catch(e){} }
    if(a==='cmg-ver'){ O.gAp=false; O.gPl=false; O.cp=b.dataset.v; O.ed={}; O.det=null; O.gf=''; P.go('comprev'); try{ window.scrollTo(0,0); }catch(e){} } });
  /* o login dela abre aqui; a barra de baixo do celular fica Início · Previsão · Mês · Fechamento · Mais */
  /* a primeira tela e a barra de baixo do celular do gestor ficam em js/101-comgestor.js (as funções do painel não são globais) */
  { let n=0; const t=setInterval(()=>{ n++; try{ const A=P.S.acs; if(A&&A.doc){ clearInterval(t); if(vGestorPerfil()&&P.viewOk('comgest')&&(P.S.view==='modulos'||P.S.view==='comprev'||!P.viewOk(P.S.view))) P.go('comgest'); } }catch(e){} if(n>60) clearInterval(t); },500); }
  { const st=document.createElement('style'); st.id='cmg-css'; st.textContent=`
.cmg{--cg-ink:var(--ink,#1A1A1A);--cg-mu:var(--muted,#6B6558);--cg-ln:var(--line,#E5DFD0);--cg-ok:#2E8B62;--cg-no:#B3373A;--cg-in:#3A6EA5;display:flex;flex-direction:column;gap:18px;max-width:720px;margin:0 auto;font-size:17px;color:var(--cg-ink)}
.cmg-top{padding:4px 2px 0}.cmg-top small{font-size:12.5px;font-weight:700;letter-spacing:.2em;color:#8A9099}.cmg-top h1{margin:6px 0 0;font-size:31px;line-height:1.15;font-weight:600;letter-spacing:-.015em;color:var(--cg-ink)}
.cmg-mbar{display:block;width:48px;height:3px;border-radius:3px;background:#E3343A;margin:12px 0 10px}.cmg-top span{display:block;color:var(--cg-mu);font-size:17px}.cmg-top span::first-letter{text-transform:uppercase}
.cmg-vez,.cmg-mes,.cmg-fams{background:#fff;border:1px solid var(--cg-ln);border-radius:22px;box-shadow:0 14px 34px rgba(44,45,51,.07),0 1px 2px rgba(44,45,51,.04)}
.cmg-vez{padding:22px 24px;display:flex;flex-direction:column;gap:8px}.cmg-vez small{font-size:12.5px;font-weight:700;letter-spacing:.18em}.cmg-vez h2{margin:0;font-size:24px;line-height:1.25;font-weight:600;letter-spacing:-.01em}.cmg-vez p{margin:0;font-size:18px;color:var(--cg-mu)}
.cmg-vez.ag{background:linear-gradient(150deg,#1B5C7A 0%,#0F3446 100%);border-color:transparent;color:#fff;box-shadow:0 20px 44px rgba(20,63,84,.28)}.cmg-vez.ag small{color:#F2C46B}.cmg-vez.ag h2{color:#fff}
.cmg-q{font-size:20px!important;color:rgba(255,255,255,.78)!important;margin:4px 0 6px!important}.cmg-q b{font-size:46px;font-weight:700;color:#fff;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.cmg-bts{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.cmg-bt{min-height:68px;border:0;border-radius:16px;font:inherit;font-size:21px;font-weight:700;cursor:pointer;color:#fff;touch-action:manipulation;letter-spacing:.005em;transition:transform .08s,filter .15s}.cmg-bt:active{transform:scale(.98)}.cmg-bt:hover{filter:brightness(1.06)}
.cmg-bt.ok{background:var(--cg-ok);box-shadow:0 8px 20px rgba(46,139,98,.35)}.cmg-bt.no{background:var(--cg-no);box-shadow:0 8px 20px rgba(179,55,58,.3)}
.cmg-bt.sec{min-height:56px;margin-top:4px;background:transparent;color:#fff;border:1.5px solid rgba(255,255,255,.34);font-size:18px;font-weight:600}
.cmg-vez.ok{flex-direction:row;align-items:center;gap:16px}.cmg-ck{flex:0 0 52px;height:52px;border-radius:50%;display:grid;place-items:center;background:#E6F4EC;color:var(--cg-ok);font-size:26px;font-weight:700}.cmg-vez.ok h2{color:var(--cg-ok)}
.cmg-mes{display:flex;flex-direction:column;align-items:flex-start;gap:10px;text-align:left;padding:22px 24px 24px;font:inherit;color:inherit;cursor:pointer;touch-action:manipulation}
.cmg-mes small{font-size:12.5px;font-weight:700;letter-spacing:.18em;color:#8A9099}.cmg-pc{font-size:66px;line-height:1;font-weight:700;letter-spacing:-.03em;color:var(--cg-ink);font-variant-numeric:tabular-nums}
.cmg-l1{font-size:19px;color:var(--cg-mu)}.cmg-l1 b{color:var(--cg-ink);font-weight:700}.cmg-l2{font-size:15px;color:#8A9099}
.cmg-bar{display:block;width:100%;height:10px;border-radius:99px;background:#EDEFF2;overflow:hidden;margin:2px 0}.cmg-bar i{display:block;height:100%;border-radius:99px;background:#9AA0A8}
.cmg-j{display:inline-flex;align-items:center;gap:10px;font-size:19px;font-weight:700;border-radius:99px;padding:8px 16px 8px 12px;background:#F1F2F4;color:#4A4F57}.cmg-j::before{content:'';width:11px;height:11px;border-radius:50%;background:currentColor}
.cmg-mes.ok .cmg-bar i{background:var(--cg-ok)}.cmg-mes.ok .cmg-j{background:#E6F4EC;color:#21704D}
.cmg-mes.warn .cmg-bar i{background:var(--cg-no)}.cmg-mes.warn .cmg-j{background:#FBEAEA;color:#A42A2F}
.cmg-mes.info .cmg-bar i{background:var(--cg-in)}.cmg-mes.info .cmg-j{background:#E7EFF8;color:#2F5D8F}
.cmg-h2{margin:8px 2px -6px;font-size:13px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:#8A9099}
.cmg-fams{display:flex;flex-direction:column;overflow:hidden;padding:4px 0}
.cmg-fam{display:flex;align-items:center;gap:16px;min-height:88px;text-align:left;background:transparent;border:0;padding:12px 22px;font:inherit;color:inherit;cursor:pointer;touch-action:manipulation}.cmg-fam+.cmg-fam{border-top:1px solid #EEF0F2}.cmg-fam:active{background:#F7F8FA}
.cmg-ft{flex:0 0 64px;height:64px;border-radius:16px;background:#F5F6F8;display:grid;place-items:center;overflow:hidden}.cmg-ft img{width:60px;height:60px;object-fit:contain}
.cmg-mono{font-size:20px;font-weight:700;color:#5A616B;letter-spacing:.02em;background:linear-gradient(150deg,#F3F4F6,#E6E8EC)}
.cmg-fn{flex:1 1 auto;display:flex;flex-direction:column;gap:4px;min-width:0}.cmg-fn b{font-size:19px;font-weight:600;letter-spacing:-.005em}.cmg-fn em{font-style:normal;font-size:15.5px;font-weight:600;color:var(--cg-mu);display:flex;align-items:center;gap:8px}.cmg-fn em::before{content:'';flex:0 0 9px;height:9px;border-radius:50%;background:#B9BEC5}
.cmg-ms{font-size:14.5px;color:#8A9099}
.cmg-fp{font-size:28px;font-weight:700;letter-spacing:-.02em;color:var(--cg-ink);font-variant-numeric:tabular-nums}
.cmg-fam.ok em{color:#21704D}.cmg-fam.ok em::before{background:var(--cg-ok)}.cmg-fam.warn em{color:#A42A2F}.cmg-fam.warn em::before{background:var(--cg-no)}.cmg-fam.info em{color:#2F5D8F}.cmg-fam.info em::before{background:var(--cg-in)}
.cmg-pl{justify-content:flex-end;margin:-6px 0 8px}.cmg-pl .lnk{font-size:15px;font-weight:700}
body.cmg-on #tp-busca,body.cmg-on #tp-ajuste,body.cmg-on #tp-sino{display:none!important}
@media (max-width:520px){.cmg{gap:16px}.cmg-top h1{font-size:27px}.cmg-vez,.cmg-mes{padding:20px}.cmg-pc{font-size:58px}.cmg-bt{font-size:20px}.cmg-fam{padding:12px 16px;gap:14px}.cmg-ft{flex-basis:56px;height:56px}.cmg-ft img{width:52px;height:52px}.cmg-fn b{font-size:18px}.cmg-fp{font-size:25px}}
@media (prefers-color-scheme:dark){.cmg{--cg-ink:#EEF1F2;--cg-mu:#A9B1B6;--cg-ln:#333C41}.cmg-vez:not(.ag),.cmg-mes,.cmg-fams{background:var(--surface,#1E2427)}.cmg-bar{background:#333C41}.cmg-ft{background:#2A3236}.cmg-fam+.cmg-fam{border-top-color:#2A3236}.cmg-j{background:#2A3236;color:#CBD3D6}}`; document.head.appendChild(st); }

  const TELAS_C={ comprev:{ nome:'Previsão de venda', mob:'Previsão', render:vTela }, comfech:{ nome:'Como foi o mês', mob:'Fechamento', render:vFech },
    compxf:{ nome:'Como está o mês', mob:'Mês', render:vAcomp }, comcons:{ nome:'Consultar vendas', mob:'Consulta', render:vCons },
    comcom:{ nome:'Relatórios', mob:'Relatórios', render:()=>vAnl('anlcom',relAbas('comcom')) }, comdia:{ nome:'Como foi o dia', mob:'Dia', menu:false, render:()=>vAnl('anlcomdia',relAbas('comdia')) },
    comtv:{ nome:'TV Comercial (teste)', mob:'TV', render:()=>window.ComTV?window.ComTV.render():'<div class="empty">Carregando…</div>' },
    commeta:{ nome:'Metas', mob:'Metas', render:()=>window.ComTV?window.ComTV.renderMetas():'<div class="empty">Carregando…</div>' },
    comimp:{ nome:'Importar do Focco', mob:'Importar', render:vImp }, cominicio:{ nome:'Início', mob:'Início', menu:false, render:vInicio }, comgest:{ nome:'Hoje', mob:'Hoje', render:vGest }, comcarg:{ nome:'Cargas', mob:'Cargas', render:()=>P.cgCargas?P.cgCargas():'<div class="empty">Carregando…</div>' }, commeses:{ nome:'Meses anteriores', mob:'Meses', render:vMeses } };
  Object.values(TELAS_C).forEach(t=>{ const r=t.render; t.render=()=>{ queueMicrotask(navCom); return r(); }; });
  P.registrarModulo({ id:'comercial', nome:'Comercial', ic:'grafico', telas:TELAS_C, iniciar:()=>{} });
  window.__comercial={O,calc,lerArq,mesDe,alvo,frescor,univ,duM,tipoDe,sugNova,baseDe};
})();
