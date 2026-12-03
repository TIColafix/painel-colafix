/* TV Comercial · 03/12/2026 · LAYOUT DE TESTE
   Pedido da Iasmyn: "tela de TV para o gestor e a analista comercial, com o layout do diário de carga; listagem com os representantes,
   a meta em R$, o valor em pedido do dia, o valor faturado e a projeção. Ainda não temos os dados do Focco: montar como teste."
   - Números INVENTADOS (gerados aqui, iguais o dia todo) e representantes fictícios: a tela avisa isso em cima.
   - Quando houver acesso ao Focco, os dados entram em window.ComTV.dados(lista) no formato
       [{ rep:'Nome', reg:'Região', meta:450000, pedHoje:23000, fat:210000 }]  (R$; fat = faturado no mês até hoje)
     e o aviso de teste some sozinho.
   - Projeção do mês = faturado ÷ dias úteis passados × dias úteis do mês (seg–sex, sem feriados).
   03/12 (tarde, "deixar mais impressionante · é para o gestor analisar"): termômetro do mês no topo, "falta por dia" de cada um,
   últimos 7 dias úteis em minigráfico, alerta de quem está sem pedido, faixa com os pedidos de hoje entrando e, tocando no
   representante, um painel com os detalhes. Campos extras opcionais nos dados reais: ped7:[7 valores, o último é hoje],
   semPed:dias sem pedido, peds:[{h:'14:12',cli:'Cliente',v:18400}] (pedidos de hoje). */
(function(){ 'use strict';
  const P=window.Painel; if(!P) return; const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const T={ real:null, cheia:false, sel:null };
  const brl=v=>'R$ '+Math.round(v).toLocaleString('pt-BR'), mil=v=>v>=1e6?'R$ '+(v/1e6).toLocaleString('pt-BR',{maximumFractionDigits:2})+' mi':v>=1e3?'R$ '+Math.round(v/1e3).toLocaleString('pt-BR')+' mil':brl(v);
  const pad=n=>String(n).padStart(2,'0'), MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  function diasUteis(){ const h=new Date(), a=h.getFullYear(), m=h.getMonth(), ult=new Date(a,m+1,0).getDate(); let tot=0, pas=0;
    for(let d=1; d<=ult; d++){ const w=new Date(a,m,d).getDay(); if(w===0||w===6) continue; tot++; if(d<=h.getDate()) pas++; } return {tot,pas:Math.max(1,pas)}; }
  /* números de teste: os mesmos durante o dia (semente = data) */
  function demo(){ const h=new Date(); let s=h.getFullYear()*372+h.getMonth()*31+h.getDate(); const rnd=()=>{ s=(s*9301+49297)%233280; return s/233280; };
    const du=diasUteis(), fr=du.pas/du.tot;
    /* 03/12 ("pode usar os representantes que já estão cadastrados"): nomes do cadastro e meta de verdade; só as vendas são inventadas */
    const MD=(MT.docs[hojeM()]||{}).reps||{}, cad=(MT.reps||[]).map(r=>[r.nome,r.reg||'',r.id]).concat(Object.entries(MD).filter(([id,x])=>!(MT.reps||[]).some(r=>r.id===id)&&+x.meta>0).map(([id,x])=>[x.nome,x.reg||'',id]));
    const base=cad.length?cad:[['Representante A','Região 1'],['Representante B','Região 2'],['Representante C','Região 3'],['Representante D','Região 1'],['Representante E','Região 4'],['Representante F','Região 2'],['Representante G','Região 5'],['Representante H','Região 3'],['Representante I','Região 4'],['Representante J','Região 5']];
    const CLI=['Cliente Alfa','Cliente Beta','Cliente Gama','Cliente Delta','Cliente Épsilon','Cliente Zeta','Cliente Eta','Cliente Teta','Cliente Iota','Cliente Kapa','Cliente Lambda','Cliente Mi'];
    return base.map(([rep,reg,id],i)=>{ const mc=id&&MD[id]?+MD[id].meta||0:0, meta=mc||Math.round((150+rnd()*450))*1000, ritmo=.6+rnd()*.7, fat=Math.round(meta*fr*ritmo/100)*100, parado=i===7||i===9&&rnd()<.6;
      const ped7=Array.from({length:7},(_,k)=>parado&&k>=4?0:rnd()<.12?0:Math.round(meta/du.tot*(.4+rnd()*1.4)/1000)*1000); const pedHoje=ped7[6];
      const n=pedHoje?1+Math.floor(rnd()*3):0, peds=[]; let rest=pedHoje; for(let k=0;k<n;k++){ const v=k===n-1?rest:Math.round(rest*(.3+rnd()*.4)/100)*100; rest-=v; const hh=8+Math.floor(rnd()*Math.max(1,new Date().getHours()-7)), mm=Math.floor(rnd()*60); peds.push({h:pad(Math.min(hh,new Date().getHours()))+':'+pad(mm),cli:CLI[Math.floor(rnd()*CLI.length)],v}); }
      let semPed=0; for(let k=6;k>=0&&!ped7[k];k--) semPed++;
      return {rep,reg,meta,pedHoje,fat,ped7,semPed,peds,metaReal:!!mc}; }); }
  function linhas(){ const du=diasUteis(), rest=Math.max(0,du.tot-du.pas), MD=(MT.docs[hojeM()]||{}).reps||{}, mPor=nm=>{ const x=Object.values(MD).find(v=>String(v.nome).trim().toLowerCase()===String(nm).trim().toLowerCase()); return x?+x.meta||0:0; };
    return (T.real?T.real.map(r=>Object.assign({},r,{meta:r.meta||mPor(r.rep)})):demo()).map(r=>{ const proj=r.fat/du.pas*du.tot, pm=r.meta?proj/r.meta:0, fm=r.meta?r.fat/r.meta:0, falta=Math.max(0,r.meta-r.fat), fdia=rest?falta/rest:falta, rdia=r.fat/du.pas;
    return Object.assign({},r,{proj,pm,fm,falta,fdia,rdia,bateu:r.fat>=r.meta}); }).sort((a,b)=>b.pm-a.pm); }
  /* minigráfico dos últimos 7 dias úteis (o último é hoje) */
  function spark(v,cl){ if(!v||!v.length) return '<span class="mut">—</span>'; const m=Math.max(...v,1), w=96, h=26, bw=w/v.length;
    return `<svg class="ctv-sp" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${v.map((x,i)=>{ const bh=x?Math.max(2,x/m*(h-2)):1; return `<rect x="${i*bw+1}" y="${h-bh}" width="${bw-2}" height="${bh}" rx="1.5" class="${i===v.length-1?'hj':x?cl:'z'}"/>`; }).join('')}</svg>`; }
  function grande(v){ if(!v||!v.length) return ''; const m=Math.max(...v,1), w=320, h=110, bw=w/v.length, hj=new Date(); const lb=[]; let d=new Date(hj); while(lb.length<v.length){ const w2=d.getDay(); if(w2!==0&&w2!==6) lb.unshift(pad(d.getDate())+'/'+pad(d.getMonth()+1)); d.setDate(d.getDate()-1); }
    return `<svg class="ctv-gr" viewBox="0 0 ${w} ${h+30}" width="100%" role="img" aria-label="Pedidos dos últimos 7 dias úteis">${v.map((x,i)=>{ const bh=x?Math.max(3,x/m*(h-18)):2; return `<rect x="${i*bw+6}" y="${h-bh}" width="${bw-12}" height="${bh}" rx="4" class="${i===v.length-1?'hj':x?'ok':'z'}"/><text x="${i*bw+bw/2}" y="${h-bh-5}" text-anchor="middle" class="v">${x?Math.round(x/1000)+'k':'0'}</text><text x="${i*bw+bw/2}" y="${h+18}" text-anchor="middle" class="d">${lb[i]}</text>`; }).join('')}</svg>`; }
  const tom=pm=>pm>=1?'ok':pm>=.85?'at':'ba', tomT=pm=>pm>=1?'Vai bater':pm>=.85?'Perto':'Abaixo';
  const mob=()=>innerWidth<760;
  const solo=()=>/[?&]tv=comercial\b/.test(location.search);
  function render(){ try{ document.body.classList.toggle('ctv-on',solo()); }catch(e){} carregaReps(); carregaMes(hojeM()); const L=linhas(), du=diasUteis(), h=new Date(), tot=L.reduce((a,r)=>({meta:a.meta+r.meta,ped:a.ped+r.pedHoje,fat:a.fat+r.fat,proj:a.proj+r.proj}),{meta:0,ped:0,fat:0,proj:0}), pmT=tot.meta?tot.proj/tot.meta:0, esp=du.pas/du.tot;
    const kpi=`<span>Meta <b>${mil(tot.meta)}</b></span><span>Pedidos hoje <b>${mil(tot.ped)}</b></span><span>Faturado <b>${mil(tot.fat)}</b></span><span>Projeção <b class="${tom(pmT)}">${mil(tot.proj)} · ${Math.round(pmT*100)}%</b></span>`;
    const barra=r=>`<div class="ctv-bar" title="Faturado ${Math.round(r.fm*100)}% da meta · esperado hoje ${Math.round(esp*100)}%"><i class="${tom(r.pm)}" style="width:${Math.min(100,r.fm*100)}%"></i><u style="left:${Math.min(100,esp*100)}%"></u></div>`;
    const alerta=r=>r.semPed>=3?`<span class="ctv-al" title="Sem pedido nos últimos ${r.semPed} dias úteis">⚠ ${r.semPed} dias sem pedido</span>`:r.bateu?'<span class="ctv-ok">✓ bateu a meta</span>':'';
    const fdT=r=>r.bateu?'<span class="ctv-ok">meta batida</span>':`${mil(r.fdia)}<small>${r.rdia?(r.fdia>r.rdia*1.15?'▲ precisa acelerar':r.fdia<r.rdia*.85?'folga no ritmo atual':'mantendo o ritmo'):'precisa começar'}</small>`;
    const corpo=mob()?`<div class="ctv-cards">${L.map((r,i)=>`<article class="ctv-cd ${tom(r.pm)}" data-act="ctv-sel" data-v="${esc(r.rep)}" role="button" tabindex="0"><header><span class="n">${i+1}</span><div><b>${esc(r.rep)}</b><small>${esc(r.reg||'')}</small></div><span class="ctv-st ${tom(r.pm)}">${tomT(r.pm)} · ${Math.round(r.pm*100)}%</span></header>${alerta(r)?`<div>${alerta(r)}</div>`:''}
        <div class="ctv-g"><div><small>Meta</small><b>${mil(r.meta)}</b></div><div><small>Pedidos hoje</small><b>${r.pedHoje?mil(r.pedHoje):'—'}</b></div><div><small>Faturado</small><b>${mil(r.fat)}</b></div><div><small>Projeção</small><b>${mil(r.proj)}</b></div><div><small>Falta por dia útil</small><b>${r.bateu?'meta batida':mil(r.fdia)}</b></div><div><small>Últimos 7 dias</small>${spark(r.ped7,tom(r.pm))}</div></div>${barra(r)}</article>`).join('')}</div>`
      :`<table class="ctv-tab"><colgroup><col style="width:3.5%"><col style="width:17%"><col style="width:10%"><col style="width:9%"><col style="width:9.5%"><col style="width:17%"><col style="width:10.5%"><col style="width:12.5%"><col style="width:11%"></colgroup>
        <thead><tr><th>Nº</th><th class="l">Representante</th><th>Meta do mês</th><th>Pedidos hoje</th><th class="c">Últimos 7 dias</th><th class="l">Faturado no mês</th><th>Projeção</th><th>Falta por dia útil</th><th>Situação</th></tr></thead>
        <tbody>${L.map((r,i)=>`<tr class="${tom(r.pm)}${T.sel===r.rep?' sel':''}" data-act="ctv-sel" data-v="${esc(r.rep)}" tabindex="0" title="Ver os detalhes de ${esc(r.rep)}"><td class="b">${i+1}</td><td class="l"><b>${esc(r.rep)}</b><small>${esc(r.reg||'')}${alerta(r)?' · '+alerta(r):''}</small></td><td>${brl(r.meta)}${T.real||r.metaReal?'':'<small class="ctv-inv">meta inventada</small>'}</td><td class="${r.pedHoje?'':'mut'}">${r.pedHoje?brl(r.pedHoje):'—'}</td><td class="c">${spark(r.ped7,tom(r.pm))}</td>
          <td class="l"><div class="ctv-fv"><b>${brl(r.fat)}</b><span>${Math.round(r.fm*100)}%</span></div>${barra(r)}</td><td class="b">${brl(r.proj)}</td><td class="fd">${fdT(r)}</td><td><span class="ctv-st ${tom(r.pm)}">${tomT(r.pm)} · ${Math.round(r.pm*100)}%</span></td></tr>`).join('')}</tbody>
        <tfoot><tr><td></td><td class="l"><b>Total</b></td><td>${brl(tot.meta)}</td><td>${brl(tot.ped)}</td><td></td><td class="l"><div class="ctv-fv"><b>${brl(tot.fat)}</b><span>${tot.meta?Math.round(tot.fat/tot.meta*100):0}%</span></div>${barra({fm:tot.meta?tot.fat/tot.meta:0,pm:pmT})}</td><td class="b">${brl(tot.proj)}</td><td class="fd">${mil(Math.max(0,tot.meta-tot.fat)/Math.max(1,du.tot-du.pas))}</td><td><span class="ctv-st ${tom(pmT)}">${Math.round(pmT*100)}%</span></td></tr></tfoot></table>`;
    /* termômetro do mês: faturado (cheio), projeção (listrado), meta (fim da escala) e onde deveria estar hoje */
    const esc100=Math.max(tot.meta,tot.proj)*1.04||1, rest=Math.max(0,du.tot-du.pas), fdiaT=rest?Math.max(0,tot.meta-tot.fat)/rest:0, rdiaT=tot.fat/du.pas;
    const hero=`<section class="ctv-hero" aria-label="Termômetro do mês"><div class="ctv-hv"><small>Faturado no mês</small><b>${mil(tot.fat)}</b><span>${Math.round(tot.meta?tot.fat/tot.meta*100:0)}% da meta de ${mil(tot.meta)}</span></div>
      <div class="ctv-ht"><div class="ctv-term"><i class="pj ${tom(pmT)}" style="width:${tot.proj/esc100*100}%"></i><i class="ft" style="width:${tot.fat/esc100*100}%"></i><u class="mt" style="left:${tot.meta/esc100*100}%"><em>Meta</em></u><u class="hj" style="left:${tot.meta*esp/esc100*100}%"><em>Hoje deveria</em></u></div>
        <div class="ctv-tl"><span><i class="ft"></i>Faturado</span><span><i class="pj ${tom(pmT)}"></i>Projeção ${mil(tot.proj)} (${Math.round(pmT*100)}%)</span></div></div>
      <div class="ctv-hv r"><small>Para bater a meta</small><b>${fdiaT?mil(fdiaT):'✓ batida'}</b><span>${fdiaT?'por dia útil · faltam '+rest+' dias úteis'+(rdiaT?' · hoje o ritmo é '+mil(rdiaT):''):''}</span></div></section>`;
    const pedsHoje=L.flatMap(r=>(r.peds||[]).map(x=>Object.assign({rep:r.rep},x))).sort((a,b)=>String(b.h).localeCompare(String(a.h)));
    const tick=pedsHoje.length?`<div class="ctv-tk" aria-label="Pedidos de hoje"><span class="ctv-tkt">Pedidos de hoje</span><div class="ctv-tkw"><div class="ctv-tkm">${[0,1].map(k=>`<span${k?' aria-hidden="true"':''}>${pedsHoje.map(x=>`<b>${esc(x.h)}</b> ${esc(x.rep)} · ${esc(x.cli)} · <b>${brl(x.v)}</b>`).join('<i>•</i>')}<i>•</i></span>`).join('')}</div></div></div>`:'';
    const S0=T.sel&&L.find(r=>r.rep===T.sel);
    const sheet=S0?`<div class="ctv-shw" data-act="ctv-sel" data-v=""><aside class="ctv-sh" role="dialog" aria-modal="true" aria-label="${esc(S0.rep)}" data-act="ctv-in"><div class="ctv-shh"><div><b>${esc(S0.rep)}</b><small>${esc(S0.reg||'')} · ${L.indexOf(S0)+1}º na projeção</small></div><button type="button" data-act="ctv-sel" data-v="" aria-label="Fechar">✕</button></div>
      <span class="ctv-st ${tom(S0.pm)}">${tomT(S0.pm)} · projeção ${Math.round(S0.pm*100)}% da meta</span>${alerta(S0)?`<p>${alerta(S0)}</p>`:''}
      <div class="ctv-shg"><div><small>Meta do mês</small><b>${brl(S0.meta)}</b></div><div><small>Faturado</small><b>${brl(S0.fat)}</b><span>${Math.round(S0.fm*100)}%</span></div><div><small>Projeção</small><b>${brl(S0.proj)}</b></div><div><small>Falta</small><b>${brl(S0.falta)}</b></div>
        <div><small>Precisa por dia útil</small><b>${S0.bateu?'—':brl(S0.fdia)}</b></div><div><small>Ritmo até hoje</small><b>${brl(S0.rdia)}</b><span>por dia útil</span></div></div>
      ${barra(S0)}<h3>Pedidos nos últimos 7 dias úteis</h3>${grande(S0.ped7)}
      <h3>Pedidos de hoje</h3>${(S0.peds||[]).length?`<ul class="ctv-shp">${S0.peds.map(x=>`<li><b>${esc(x.h)}</b><span>${esc(x.cli)}</span><b>${brl(x.v)}</b></li>`).join('')}</ul>`:'<p class="mut">Nenhum pedido hoje.</p>'}</aside></div>`:'';
    return `<div class="ctv${T.cheia||solo()?' cheia':''}" id="ctv">
      <div class="ctv-h"><img src="icons/logo-colafix-escuro.png" alt="Colafix"><div class="ctv-ti"><b>Comercial</b><small>${esc(MES[h.getMonth()])} · dia útil ${du.pas} de ${du.tot}</small></div>
        <div class="ctv-k">${kpi}</div><div class="ctv-c">${pad(h.getHours())}:${pad(h.getMinutes())}</div><button type="button" class="ctv-fs" data-act="ctv-fs">${document.fullscreenElement?'Sair da tela cheia':'⛶ Tela cheia'}</button></div>
      ${T.real?'':(()=>{ carregaMes(hojeM()); const D=MT.docs[hojeM()], n=D&&D.reps?Object.values(D.reps).filter(x=>+x.meta>0).length:0; const cad=(MT.reps||[]).length; return `<div class="ctv-teste" role="note"><b>Layout de teste.</b> ${cad?'Representantes do cadastro, mas pedidos, faturado e projeção <b>inventados</b>':'Representantes e valores <b>inventados</b>'}: ainda falta o acesso aos dados do Focco.${n?` Metas de verdade: ${n} representante${n>1?'s':''} (${brl(Object.values(D.reps).reduce((a,x)=>a+(+x.meta||0),0))}); quem não tem meta cadastrada aparece com meta inventada.`:' As metas também são inventadas: cadastre em Comercial › Metas.'}</div>`; })()}
      ${hero}<div class="ctv-b">${corpo}</div>${tick}${sheet}
      <div class="ctv-f"><span><i class="ok"></i>Vai bater a meta (projeção ≥ 100%)</span><span><i class="at"></i>Perto (85% a 99%)</span><span><i class="ba"></i>Abaixo de 85%</span><span><u></u>onde o faturado deveria estar hoje</span><span>toque no representante para ver os detalhes</span><span class="r">Projeção = faturado ÷ dias úteis passados × dias úteis do mês</span></div></div>
    <style>
    .ctv{background:#f3f6f8;border:1px solid #d5dfe5;border-radius:16px;overflow:hidden;font-size:16px;color:#16323f;display:flex;flex-direction:column;min-height:calc(100vh - 140px)}
    body.ctv-on .side,body.ctv-on header.top,body.ctv-on .bottomnav,body.ctv-on nav.tabs,body.ctv-on .mob-top,body.ctv-on .crumbs,body.ctv-on .head{display:none!important}body.ctv-on .content{padding:0!important;max-width:none!important}body.ctv-on .main{margin:0!important}
    .ctv.cheia,.ctv:fullscreen{border-radius:0;min-height:100vh;font-size:clamp(12px,.86vw,20px)}.ctv.cheia .ctv-tab td,.ctv:fullscreen .ctv-tab td{padding:.55em .5em}.ctv.cheia .ctv-hero,.ctv:fullscreen .ctv-hero{padding:.7em 1.4em}.ctv.cheia .ctv-b,.ctv:fullscreen .ctv-b{padding:.7em 1.4em}
    .ctv-h{display:flex;align-items:center;gap:20px;background:#163c52;color:#fff;padding:14px 22px}.ctv-h img{height:40px}.ctv-logo{font-size:30px;font-weight:900;color:#fff}
    .ctv-ti{display:flex;flex-direction:column}.ctv-ti b{font-size:1.5em}.ctv-ti small{opacity:.8}
    .ctv-k{display:flex;gap:22px;margin-left:auto;font-size:1.05em;flex-wrap:wrap}.ctv-k b{font-weight:800}.ctv-k b.ok{color:#8ef0b7}.ctv-k b.at{color:#ffd27a}.ctv-k b.ba{color:#ff9b93}
    .ctv-c{font-size:2.2em;font-weight:800;font-variant-numeric:tabular-nums}.ctv-fs{font:inherit;font-size:.85em;color:#fff;background:transparent;border:1px solid rgba(255,255,255,.5);border-radius:8px;padding:6px 12px;cursor:pointer}
    .ctv-teste{background:#fff4dc;color:#7a4b00;border-bottom:1px solid #f0d9a6;padding:8px 22px;font-size:.9em}
    .ctv-b{flex:1;padding:14px 22px}
    .ctv-tab{width:100%;border-collapse:collapse;table-layout:fixed;background:#fff;border:1px solid #d5dfe5}
    .ctv-tab th{font-size:.72em;color:#5d6e77;font-weight:700;padding:10px 8px;border-bottom:1px solid #d5dfe5;background:#f8fafb;text-align:right}.ctv-tab th.l,.ctv-tab td.l{text-align:left}
    .ctv-tab td{padding:10px 8px;border-bottom:1px solid #e5ecf0;text-align:right;font-variant-numeric:tabular-nums;font-weight:600}.ctv-tab td.b{font-weight:800}.ctv-tab td:first-child,.ctv-tab th:first-child{text-align:center}
    .ctv-tab td.l b{display:block;font-size:1em}.ctv-tab td.l small{display:block;font-size:.72em;color:#6b7780;font-weight:600}.ctv-tab td.mut{color:#9aa9b1}.ctv-inv{display:block;font-size:.62em;color:#a86400;font-weight:700}
    .ctv-tab tbody tr.ba td:first-child{box-shadow:inset 6px 0 0 #b0322a}.ctv-tab tbody tr.at td:first-child{box-shadow:inset 6px 0 0 #e0a21f}.ctv-tab tbody tr.ok td:first-child{box-shadow:inset 6px 0 0 #17694a}
    .ctv-tab tfoot td{background:#eef3f6;font-weight:800;border-top:2px solid #c9d4da}
    .ctv-pc{display:flex;align-items:center;gap:8px}.ctv-pc span{width:3.2em;text-align:right;flex:none}.ctv-pc .ctv-bar{flex:1}
    .ctv-bar{position:relative;height:12px;border-radius:6px;background:#e3e9ed}.ctv-bar i{position:absolute;left:0;top:0;bottom:0;border-radius:6px}.ctv-bar i.ok{background:#17694a}.ctv-bar i.at{background:#e0a21f}.ctv-bar i.ba{background:#b0322a}
    .ctv-bar u{position:absolute;top:-4px;bottom:-4px;width:3px;background:#163c52;border-radius:2px}
    .ctv-st{display:inline-block;font-size:.8em;font-weight:800;border-radius:999px;padding:4px 10px;white-space:nowrap}.ctv-st.ok{background:#17694a;color:#fff}.ctv-st.at{background:#ffe6a8;color:#6b4300}.ctv-st.ba{background:#b0322a;color:#fff}
    .ctv-f{display:flex;flex-wrap:wrap;gap:8px 22px;align-items:center;padding:10px 22px 16px;font-size:.8em;color:#41535d}.ctv-f i{display:inline-block;width:14px;height:14px;border-radius:4px;margin-right:6px;vertical-align:-2px}.ctv-f i.ok{background:#17694a}.ctv-f i.at{background:#e0a21f}.ctv-f i.ba{background:#b0322a}
    .ctv-f u{display:inline-block;width:3px;height:14px;background:#163c52;margin-right:6px;vertical-align:-2px}.ctv-f .r{margin-left:auto}
    .ctv-cards{display:flex;flex-direction:column;gap:10px}.ctv-cd{background:#fff;border:1px solid #d5dfe5;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:10px}
    .ctv-cd.ba{border-left:6px solid #b0322a}.ctv-cd.at{border-left:6px solid #e0a21f}.ctv-cd.ok{border-left:6px solid #17694a}
    .ctv-cd header{display:flex;align-items:center;gap:10px}.ctv-cd .n{width:30px;height:30px;border-radius:50%;background:#163c52;color:#fff;display:grid;place-items:center;font-weight:800;flex:none}
    .ctv-cd header div{flex:1;min-width:0;display:flex;flex-direction:column}.ctv-cd header small{color:#6b7780;font-size:12px}
    .ctv-g{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ctv-g div{display:flex;flex-direction:column}.ctv-g small{font-size:11.5px;color:#6b7780}.ctv-g b{font-size:15px;font-variant-numeric:tabular-nums}
    .ctv-tab tbody tr{cursor:pointer}.ctv-tab tbody tr:hover td,.ctv-tab tbody tr.sel td{background:#f2f7fb}.ctv-tab th.c,.ctv-tab td.c{text-align:center}
    .ctv-fv{display:flex;justify-content:space-between;gap:8px;margin-bottom:5px}.ctv-fv span{color:#5d6e77}
    .ctv-tab td.fd{line-height:1.15}.ctv-tab td.fd small{display:block;font-size:.66em;color:#6b7780;font-weight:600}
    .ctv-al{color:#b0322a;font-weight:800;white-space:nowrap}.ctv-ok{color:#17694a;font-weight:800;white-space:nowrap}
    .ctv-sp{display:inline-block;vertical-align:middle}.ctv-sp rect.ok{fill:#7fb79b}.ctv-sp rect.at{fill:#e9c46a}.ctv-sp rect.ba{fill:#e09790}.ctv-sp rect.z{fill:#d5dde2}.ctv-sp rect.hj{fill:#163c52}
    .ctv-hero{display:grid;grid-template-columns:auto 1fr auto;gap:28px;align-items:center;background:#fff;border-bottom:1px solid #d5dfe5;padding:16px 22px}
    .ctv-hv{display:flex;flex-direction:column}.ctv-hv.r{text-align:right}.ctv-hv small{font-size:.75em;color:#5d6e77;font-weight:700}.ctv-hv b{font-size:2em;font-weight:900;line-height:1.1;font-variant-numeric:tabular-nums}.ctv-hv span{font-size:.8em;color:#41535d}
    .ctv-term{position:relative;height:30px;border-radius:15px;background:#e7edf1;margin-top:18px}.ctv-term i{position:absolute;left:0;top:0;bottom:0;border-radius:15px}
    .ctv-term i.ft{background:#163c52}.ctv-term i.pj{background:repeating-linear-gradient(-45deg,#9fd1b5 0 8px,#c6e6d3 8px 16px)}.ctv-term i.pj.at{background:repeating-linear-gradient(-45deg,#f0cf7f 0 8px,#f7e2ad 8px 16px)}.ctv-term i.pj.ba{background:repeating-linear-gradient(-45deg,#e8a29b 0 8px,#f3c9c4 8px 16px)}
    .ctv-term u{position:absolute;top:-6px;bottom:-6px;width:3px;border-radius:2px}.ctv-term u em{position:absolute;bottom:100%;left:50%;transform:translateX(-50%);font-style:normal;font-size:.62em;font-weight:800;white-space:nowrap;padding-bottom:2px}
    .ctv-term u.mt{background:#16323f}.ctv-term u.hj{background:#f2a33a}.ctv-term u.hj em{color:#a86400}
    .ctv-tl{display:flex;gap:18px;font-size:.75em;color:#41535d;margin-top:8px}.ctv-tl i{display:inline-block;width:14px;height:10px;border-radius:3px;margin-right:5px;vertical-align:0}.ctv-tl i.ft{background:#163c52}.ctv-tl i.pj{background:#9fd1b5}.ctv-tl i.pj.at{background:#f0cf7f}.ctv-tl i.pj.ba{background:#e8a29b}
    .ctv-tk{display:flex;align-items:center;background:#163c52;color:#fff;font-size:.85em;overflow:hidden}.ctv-tkt{flex:none;background:#f2a33a;color:#2b1a00;font-weight:800;padding:8px 14px}
    .ctv-tkw{overflow:hidden;flex:1}.ctv-tkm{display:flex;width:max-content;animation:ctvtk 60s linear infinite}.ctv-tkm span{white-space:nowrap;padding:8px 0}.ctv-tkm i{font-style:normal;opacity:.5;margin:0 16px}
    @keyframes ctvtk{from{transform:translateX(0)}to{transform:translateX(-50%)}} @media (prefers-reduced-motion:reduce){.ctv-tkm{animation:none}}
    .ctv-shw{position:fixed;inset:0;background:rgba(14,32,43,.35);z-index:60;display:flex;justify-content:flex-end}
    .ctv-sh{width:min(440px,100%);height:100%;overflow:auto;background:#fff;padding:18px 20px;display:flex;flex-direction:column;gap:12px;font-size:15px;box-shadow:-8px 0 24px rgba(14,32,43,.18)}
    .ctv-shh{display:flex;justify-content:space-between;gap:10px}.ctv-shh b{font-size:20px}.ctv-shh small{display:block;color:#6b7780}.ctv-shh button{font:inherit;width:40px;height:40px;border-radius:10px;border:1px solid #d5dfe5;background:#fff;cursor:pointer}
    .ctv-sh .ctv-st{align-self:flex-start}.ctv-sh h3{margin:8px 0 0;font-size:14px;color:#41535d}.ctv-sh p{margin:0}
    .ctv-shg{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ctv-shg div{background:#f5f8fa;border-radius:10px;padding:8px 10px;display:flex;flex-direction:column}.ctv-shg small{font-size:11.5px;color:#6b7780;font-weight:700}.ctv-shg b{font-size:17px;font-variant-numeric:tabular-nums}.ctv-shg span{font-size:12px;color:#6b7780}
    .ctv-gr rect.ok{fill:#7fb79b}.ctv-gr rect.z{fill:#d5dde2}.ctv-gr rect.hj{fill:#163c52}.ctv-gr text{font-size:11px;fill:#41535d}.ctv-gr text.v{font-weight:700}
    .ctv-shp{list-style:none;margin:0;padding:0}.ctv-shp li{display:grid;grid-template-columns:52px 1fr auto;gap:8px;padding:8px 0;border-bottom:1px solid #e5ecf0}
    .mut{color:#9aa9b1}.ctv-inv{display:block;font-size:.62em;color:#a86400;font-weight:700}
    @media (max-width:759px){ .ctv-hero{grid-template-columns:1fr 1fr;gap:12px;padding:12px}.ctv-ht{grid-column:1/-1;order:3}.ctv-hv b{font-size:1.5em}.ctv-tk{font-size:12.5px}.ctv-g{grid-template-columns:1fr 1fr} }
    @media (max-width:759px){ .ctv{font-size:14px;border-radius:0;border:0;min-height:0}.ctv-h{flex-wrap:wrap;gap:8px 12px;padding:10px 12px}.ctv-h img{height:26px}.ctv-k{order:5;width:100%;margin:0;gap:6px 14px;font-size:12.5px}.ctv-c{margin-left:auto;font-size:22px}.ctv-fs{display:none}.ctv-b{padding:10px}.ctv-teste{padding:8px 12px}.ctv-f{padding:8px 12px 12px}.ctv-f .r{margin-left:0} }
    </style>`; }
  document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act="ctv-fs"]'); if(!b) return; const el=document.getElementById('ctv'); if(!el) return;
    if(document.fullscreenElement) document.exitFullscreen().catch(()=>{}); else if(el.requestFullscreen) el.requestFullscreen().catch(()=>{ T.cheia=!T.cheia; P.render(); }); });
  document.addEventListener('fullscreenchange',()=>{ if(P.S&&P.S.view==='comtv') P.render(); });
  document.addEventListener('click',ev=>{ if(!(P.S&&P.S.view==='comtv')) return; const x=ev.target.closest&&ev.target.closest('[data-act="ctv-sel"]'); if(!x) return; const inn=ev.target.closest('[data-act="ctv-in"]'); if(inn&&x.contains(inn)) return; /* clique dentro do painel não fecha */
    T.sel=x.dataset.v||null; P.rerender(); });
  document.addEventListener('keydown',ev=>{ if(!(P.S&&P.S.view==='comtv')) return; if(ev.key==='Escape'&&T.sel){ T.sel=null; P.rerender(); } else if(ev.key==='Enter'&&ev.target.matches&&ev.target.matches('[data-act="ctv-sel"]')){ T.sel=ev.target.dataset.v||null; P.rerender(); } });
  setInterval(()=>{ try{ if(P.S&&P.S.view==='comtv'&&!document.querySelector('.ctv input:focus')) P.rerender(); }catch(e){} },30000);
  /* aba própria da TV: ?tv=comercial abre direto na TV, sem menu; ao sair da TV, o menu volta */
  { let foi=false; const t=setInterval(()=>{ try{ const A=P.S&&P.S.acs; if(!A||!A.pronto) return; clearInterval(t); if(!foi&&solo()&&P.viewOk('comtv')){ foi=true; P.go('comtv'); } }catch(e){ clearInterval(t); } },400); }
  setInterval(()=>{ try{ if(P.S&&P.S.view!=='comtv'&&document.body.classList.contains('ctv-on')) document.body.classList.remove('ctv-on'); }catch(e){} },1500);
  let _m=null; window.addEventListener('resize',()=>{ const m=mob(); if(_m!==null&&m!==_m&&P.S&&P.S.view==='comtv') P.rerender(); _m=m; });
  /* ---------- Metas dos representantes (03/12: "a meta vai ser cadastrada no login do gestor e do analista comercial") ----------
     Doc comercial/metas-AAAA-MM: { mes, reps:{ id:{nome,reg,meta} }, em, por, hist:[{em,por,t}] }.
     A lista vem dos representantes do Diário de bordo (config/bordo.reps, ativos) e pode ganhar nomes avulsos. */
  const MT={ m:null, docs:{}, reps:null, ed:{}, novo:'', ok:'', carregando:{} };
  const hojeM=()=>{ const h=new Date(); return h.getFullYear()+'-'+pad(h.getMonth()+1); }, addM=(m,k)=>{ let y=+m.slice(0,4), mo=+m.slice(5,7)-1+k; y+=Math.floor(mo/12); mo=((mo%12)+12)%12; return y+'-'+pad(mo+1); };
  const mLab=m=>MES[+m.slice(5,7)-1]+' de '+m.slice(0,4);
  const eu=()=>{ try{ return P.nomeDe(P.S.uid)||(P.S.user&&P.S.user.nome)||''; }catch(e){ return ''; } };
  const podeMeta=()=>{ try{ const pf=(P.S.acs&&P.S.acs.doc&&P.S.acs.doc.perfil)||''; return P.dono()||pf==='comercial'||pf==='comgestor'; }catch(e){ return false; } };
  async function carregaMes(m){ if(MT.docs[m]!==undefined||MT.carregando[m]) return; MT.carregando[m]=1; try{ const g=await P.db().collection('comercial').doc('metas-'+m).get(); MT.docs[m]=g.exists?g.data():null; }catch(e){ MT.docs[m]=null; } MT.carregando[m]=0; if(P.S.view==='commeta'||P.S.view==='comtv') P.rerender(); }
  async function carregaReps(){ if(MT.reps) return; MT.reps=[]; try{ const g=await P.db().collection('config').doc('bordo').get(); MT.reps=((g.exists&&g.data().reps)||[]).filter(r=>r&&r.nome&&r.ativo!==false).map(r=>({id:String(r.id),nome:r.nome,reg:r.reg||''})); }catch(e){} if(P.S.view==='commeta'||P.S.view==='comtv') P.rerender(); }
  const slug=t=>'x-'+String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40);
  function listaMes(m){ const D=MT.docs[m]||{}, R=D.reps||{}, ids=new Set(); const out=[];
    (MT.reps||[]).forEach(r=>{ ids.add(r.id); out.push({id:r.id,nome:(R[r.id]&&R[r.id].nome)||r.nome,reg:r.reg||(R[r.id]&&R[r.id].reg)||'',meta:R[r.id]?+R[r.id].meta||0:0}); });
    Object.entries(R).forEach(([id,x])=>{ if(!ids.has(id)) out.push({id,nome:x.nome,reg:x.reg||'',meta:+x.meta||0,avulso:true}); });
    return out.sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR')); }
  const num=v=>{ const t=String(v||'').replace(/[^\d,.]/g,''); if(!t) return 0; const n=+(t.includes(',')?t.replace(/\./g,'').replace(',','.'):t.replace(/\.(?=\d{3}(\D|$))/g,'')); return isFinite(n)?Math.round(n):0; };
  function renderMetas(){ const m=MT.m||(MT.m=hojeM()), ant=addM(m,-1); carregaReps(); carregaMes(m); carregaMes(ant);
    const pronto=MT.docs[m]!==undefined&&MT.reps; const ed=podeMeta();
    const L=pronto?listaMes(m):[], LA=MT.docs[ant]?listaMes(ant):[], A={}; LA.forEach(r=>A[r.id]=r.meta);
    const val=r=>MT.ed[r.id]!=null?MT.ed[r.id]:r.meta, mud=Object.keys(MT.ed).filter(id=>{ const r=L.find(x=>x.id===id); return r&&num(MT.ed[id])!==r.meta; }).length;
    const tot=L.reduce((a,r)=>a+num(val(r)),0), totA=LA.reduce((a,r)=>a+r.meta,0), D=MT.docs[m];
    const head=`<div class="head"><div><div class="eyebrow">COMERCIAL</div><h1>Metas dos representantes</h1><div class="sub">Meta de venda em R$ de cada representante, por mês. Aparece na TV Comercial.</div></div>
      <div class="cmt-mes"><button type="button" class="btn sec" data-act="cmt-mes" data-v="-1" aria-label="Mês anterior">‹</button><b>${esc(mLab(m))}</b><button type="button" class="btn sec" data-act="cmt-mes" data-v="1" aria-label="Próximo mês">›</button></div></div>`;
    if(!pronto) return head+'<section class="card"><div class="empty">Carregando…</div></section>';
    const linhas=L.map(r=>{ const v=val(r), a=A[r.id]; return `<div class="cmt-row"><div class="cmt-n"><b>${esc(r.nome)}</b><small>${esc([r.reg,r.avulso?'fora da lista do Diário':''].filter(Boolean).join(' · '))}</small></div>
      <label class="cmt-in"><span>R$</span><input inputmode="numeric" data-cmt="${esc(r.id)}" value="${v?Number(num(v)).toLocaleString('pt-BR'):''}" placeholder="0" ${ed?'':'disabled'} aria-label="Meta de ${esc(r.nome)}"></label>
      <div class="cmt-a">${a?`<small>${esc(MES[+ant.slice(5,7)-1])}</small>${brl(a)}`:'<small>sem meta no mês anterior</small>'}</div></div>`; }).join('');
    return head+`<section class="card cmt">
      <div class="cmt-top"><div><small>Total da meta de ${esc(mLab(m))}</small><b>${brl(tot)}</b>${totA?`<span>${tot>=totA?'▲':'▼'} ${Math.abs(Math.round((tot/totA-1)*100))}% em relação a ${esc(MES[+ant.slice(5,7)-1])} (${brl(totA)})</span>`:''}</div>
        ${ed&&LA.some(r=>r.meta)?`<button type="button" class="btn sec" data-act="cmt-copia">Copiar as metas de ${esc(MES[+ant.slice(5,7)-1])}</button>`:''}</div>
      ${L.length?`<div class="cmt-list">${linhas}</div>`:'<div class="empty">Nenhum representante cadastrado no Diário de bordo. Adicione abaixo.</div>'}
      ${ed?`<div class="cmt-add"><input id="cmt-novo" class="txt" placeholder="Outro representante (nome)" value="${esc(MT.novo)}" maxlength="60"><button type="button" class="btn sec" data-act="cmt-add">+ Adicionar</button></div>
      <div class="cmt-sv"><span>${MT.ok?esc(MT.ok):D&&D.em?'Salvo por '+esc(D.por||'')+' em '+esc(new Date(D.em).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})):'Ainda não salvo'}</span><button type="button" class="btn" data-act="cmt-salva" ${mud?'':'disabled'}>Salvar metas${mud?' ('+mud+')':''}</button></div>`:'<p class="sub">Só o gestor e a analista comercial cadastram as metas.</p>'}</section>
      <style>.cmt-mes{display:flex;align-items:center;gap:10px}.cmt-mes b{min-width:150px;text-align:center;font-size:17px}
      .cmt{padding:16px 18px}.cmt-top{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;margin-bottom:12px}.cmt-top small{display:block;color:var(--muted);font-size:13px}.cmt-top b{font-size:28px;font-variant-numeric:tabular-nums}.cmt-top span{display:block;font-size:13px;color:var(--muted)}
      .cmt-row{display:grid;grid-template-columns:minmax(0,1fr) 220px 170px;gap:14px;align-items:center;padding:10px 0;border-top:1px solid var(--line)}.cmt-n b{display:block}.cmt-n small{color:var(--muted)}
      .cmt-in{display:flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:10px;padding:0 10px;background:var(--card,#fff)}.cmt-in span{color:var(--muted);font-weight:700}.cmt-in input{border:0;outline:0;background:transparent;font:inherit;font-size:17px;font-weight:700;width:100%;padding:10px 0;text-align:right;font-variant-numeric:tabular-nums}
      .cmt-in:focus-within{border-color:#1f5f99;box-shadow:0 0 0 3px rgba(31,95,153,.15)}.cmt-a{text-align:right;font-variant-numeric:tabular-nums;color:var(--muted)}.cmt-a small{display:block;font-size:12px}
      .cmt-add{display:flex;gap:10px;margin-top:14px;flex-wrap:wrap}.cmt-add input{flex:1;min-width:200px}.cmt-sv{display:flex;justify-content:flex-end;align-items:center;gap:14px;margin-top:14px;flex-wrap:wrap}.cmt-sv span{color:var(--muted);font-size:13px}
      @media (max-width:640px){.cmt-row{grid-template-columns:1fr 1fr}.cmt-n{grid-column:1/-1}.cmt-a{text-align:left}}</style>`; }
  document.addEventListener('input',ev=>{ const t=ev.target; if(t&&t.dataset&&t.dataset.cmt!=null){ MT.ed[t.dataset.cmt]=t.value; MT.ok='';
      const b=document.querySelector('[data-act="cmt-salva"]'); if(b){ const L=listaMes(MT.m), n=Object.keys(MT.ed).filter(id=>{ const r=L.find(x=>x.id===id); return r&&num(MT.ed[id])!==r.meta; }).length; b.disabled=!n; b.textContent='Salvar metas'+(n?' ('+n+')':''); } const tb=document.querySelector('.cmt-top b'); if(tb){ let t=0; document.querySelectorAll('[data-cmt]').forEach(i=>t+=num(i.value)); tb.textContent=brl(t); } }
    if(t&&t.id==='cmt-novo') MT.novo=t.value; });
  document.addEventListener('focusout',ev=>{ const t=ev.target; if(t&&t.dataset&&t.dataset.cmt!=null&&t.value) t.value=Number(num(t.value)).toLocaleString('pt-BR'); });
  document.addEventListener('click',async ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act^="cmt-"]'); if(!b) return; const a=b.dataset.act;
    if(a==='cmt-mes'){ if(Object.keys(MT.ed).length&&!confirm('Há metas alteradas e não salvas. Trocar de mês mesmo assim?')) return; MT.ed={}; MT.ok=''; MT.m=addM(MT.m||hojeM(),+b.dataset.v); P.render(); return; }
    if(a==='cmt-copia'){ const ant=listaMes(addM(MT.m,-1)); ant.forEach(r=>{ if(r.meta) MT.ed[r.id]=String(r.meta); }); MT.ok=''; P.rerender(); return; }
    if(a==='cmt-add'){ const n=(MT.novo||'').trim(); if(n.length<2) return; const id=slug(n); const D=MT.docs[MT.m]||(MT.docs[MT.m]={mes:MT.m,reps:{}}); D.reps=D.reps||{}; if(!D.reps[id]) D.reps[id]={nome:n,reg:'',meta:0}; MT.ed[id]=MT.ed[id]||''; MT.novo=''; P.rerender(); setTimeout(()=>{ const i=document.querySelector(`[data-cmt="${id}"]`); i&&i.focus(); },50); return; }
    if(a==='cmt-salva'){ if(!podeMeta()) return; const m=MT.m, L=listaMes(m), D=MT.docs[m]||{}, reps={}; let n=0;
      L.forEach(r=>{ const v=MT.ed[r.id]!=null?num(MT.ed[r.id]):r.meta; if(v!==r.meta) n++; if(v||r.avulso) reps[r.id]={nome:r.nome,reg:r.reg||'',meta:v}; });
      const em=new Date().toISOString(), hist=(D.hist||[]).slice(-40).concat([{em,por:eu(),t:n+' meta'+(n>1?'s':'')+' alterada'+(n>1?'s':'')}]);
      b.disabled=true; try{ await P.db().collection('comercial').doc('metas-'+m).set({mes:m,reps,em,por:eu(),hist}); MT.docs[m]={mes:m,reps,em,por:eu(),hist}; MT.ed={}; MT.ok='Metas de '+mLab(m)+' salvas.'; P.toast&&P.toast(MT.ok); }catch(e){ P.erro?P.erro(e):alert('Não foi possível salvar.'); b.disabled=false; } P.rerender(); return; } });
  window.ComTV={ render, renderMetas, metasDe:m=>MT.docs[m]||null, dados(lista){ T.real=Array.isArray(lista)&&lista.length?lista:null; if(P.S&&P.S.view==='comtv') P.rerender(); } };
})();
