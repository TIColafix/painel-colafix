/* TV Comercial · 03/12/2026 · LAYOUT DE TESTE · 08/12/2026: refeita no layout aprovado no canvas "TV Comercial · novo layout"
   (Representante · Meta · Pedidos dia/projeção · Faturamento dia/mês/projeção · % da meta); saíram o termômetro, a faixa de pedidos e o minigráfico.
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
    const CLI=['Cliente Alfa','Cliente Beta','Cliente Gama','Cliente Delta','Cliente Épsilon','Cliente Zeta','Cliente Eta','Cliente Teta','Cliente Iota','Cliente Kapa'];
    return base.map(([rep,reg,id],i)=>{ const mc=id&&MD[id]?+MD[id].meta||0:0, meta=mc||Math.round((150+rnd()*450))*1000, ritmo=.6+rnd()*.7;
      const fatMes=Math.round(meta*fr*ritmo/100)*100, pedMes=Math.round(fatMes*(1+rnd()*.3)/100)*100, pedHoje=rnd()<.2?0:Math.round(meta/du.tot*(.4+rnd()*1.4)/100)*100, fatHoje=rnd()<.25?0:Math.round(meta/du.tot*(.3+rnd()*1.2)/100)*100;
      const n=pedHoje?1+Math.floor(rnd()*3):0, peds=[]; let rest=pedHoje; for(let k=0;k<n;k++){ const v=k===n-1?rest:Math.round(rest*(.3+rnd()*.4)/100)*100; rest-=v; peds.push({h:pad(8+Math.floor(rnd()*Math.max(1,new Date().getHours()-7)))+':'+pad(Math.floor(rnd()*60)),cli:CLI[Math.floor(rnd()*CLI.length)],v}); }
      return {rep,reg,meta,pedHoje,pedMes,fatHoje,fatMes,peds,metaReal:!!mc}; }); }
  /* 08/12/2026 (TV nova, aprovada no canvas): Representante · Meta · Pedidos (dia · projeção do mês) · Faturamento (dia · mês · projeção) · % da meta.
     Dados reais: window.ComTV.dados([{rep,reg,meta,pedHoje,pedMes,fatHoje,fatMes}]) (R$). Compatível com o formato antigo: fat = faturado no mês.
     Projeção = valor do mês ÷ dias úteis passados × dias úteis do mês. % da meta = projeção do faturamento ÷ meta. */
  function linhas(){ const du=diasUteis(), rest=Math.max(0,du.tot-du.pas), MD=(MT.docs[hojeM()]||{}).reps||{}, mPor=nm=>{ const x=Object.values(MD).find(v=>String(v.nome).trim().toLowerCase()===String(nm).trim().toLowerCase()); return x?+x.meta||0:0; };
    return (T.real?T.real.map(r=>Object.assign({},r,{meta:r.meta||mPor(r.rep),fatMes:r.fatMes!=null?+r.fatMes:+r.fat||0,pedMes:+r.pedMes||0,pedHoje:+r.pedHoje||0,fatHoje:+r.fatHoje||0})):demo()).map(r=>{
      const proj=r.fatMes/du.pas*du.tot, projPed=r.pedMes/du.pas*du.tot, pm=r.meta?proj/r.meta:0, falta=Math.max(0,r.meta-r.fatMes), fdia=rest?falta/rest:falta, rdia=r.fatMes/du.pas;
      return Object.assign({},r,{proj,projPed,pm,falta,fdia,rdia,bateu:r.fatMes>=r.meta}); }).sort((a,b)=>b.pm-a.pm); }
  const tom=pm=>pm>=1?'ok':pm>=.85?'at':'ba', tomT=pm=>pm>=1?'Vai bater':pm>=.85?'Perto':'Abaixo';
  const mob=()=>innerWidth<760;
  const solo=()=>/[?&]tv=comercial\b/.test(location.search);
  function render(){ try{ document.body.classList.toggle('ctv-on',solo()); }catch(e){} carregaReps(); carregaMes(hojeM()); const L=linhas(), du=diasUteis(), h=new Date();
    const tot=L.reduce((a,r)=>({meta:a.meta+r.meta,ped:a.ped+r.pedHoje,pedM:a.pedM+r.pedMes,fatD:a.fatD+r.fatHoje,fat:a.fat+r.fatMes}),{meta:0,ped:0,pedM:0,fatD:0,fat:0});
    tot.proj=tot.fat/du.pas*du.tot; tot.projPed=tot.pedM/du.pas*du.tot; const pmT=tot.meta?tot.proj/tot.meta:0;
    /* 08/12 tarde (canvas "Proposta visual", aprovada): valores abreviados sem R$ na tabela, Projeção e % em destaque, linha da meta,
       bloco Pedidos com fundo, barra por representante (escuro = faturado, claro = projeção, traço = meta, traço fraco = ritmo de hoje),
       barra grande do mês e 3 destaques (o 3º, "Mais perto de bater" = o primeiro abaixo da linha da meta; ela trocou o "Precisa de atenção" para não expor ninguém). */
    const ab=v=>v>=1e6?(v/1e6).toLocaleString('pt-BR',{maximumFractionDigits:2})+' mi':v>=1e4?Math.round(v/1e3).toLocaleString('pt-BR')+' mil':(v/1e3).toLocaleString('pt-BR',{maximumFractionDigits:1})+' mil';
    const v0=v=>v?ab(v):'<span class="mut">—</span>', pct=pm=>Math.round(pm*100)+'%';
    const ESC=1.3, ex=x=>(Math.min(ESC,Math.max(0,x||0))/ESC*100).toFixed(1)+'%', RIT=ex(du.pas/du.tot), MET=ex(1);
    const barra=(fr,pm,gr)=>`<span class="ctv-bl${gr?' gr':''}"><i class="xcl ${tom(pm)}" style="width:${ex(pm)}"></i><i class="xfo ${tom(pm)}" style="width:${ex(fr)}"></i><i class="xmt" style="left:${MET}"></i><i class="xrt" style="left:${RIT}"></i></span>`;
    const pc=(pm,fr)=>`<div class="ctv-pc"><i class="ctv-dot ${tom(pm)}"></i><b class="${tom(pm)}">${pct(pm)}</b>${fr!=null?barra(fr,pm):''}</div>`;
    const kp=(t,v,x)=>`<div class="ctv-kp"><span>${t}</span><b>${v}${x||''}</b></div>`;
    const kpi=kp('Meta do mês',mil(tot.meta))+kp('Pedidos hoje',mil(tot.ped))+kp('Faturado hoje',mil(tot.fatD))+kp('Faturado no mês',mil(tot.fat))+kp('Projeção do mês',mil(tot.proj),` <em class="${tom(pmT)}">· ${pct(pmT)}</em>`);
    const corte=L.findIndex(r=>r.pm<1);
    const byPed=L.slice().sort((a,b)=>b.pedHoje-a.pedHoje), falta=Math.max(0,tot.meta-tot.fat), restam=Math.max(1,du.tot-du.pas);
    const dc=(cls,t,nm,v,vc)=>`<div class="ctv-dc ${cls}"><span>${t}</span><b class="xnm">${esc(nm)}</b><b class="xv ${vc||''}">${v}</b></div>`;
    const hero=!L.length?'':`<section class="ctv-hero"><div class="ctv-mes"><div class="ctv-mpc"><span>Projeção do mês</span><b class="${tom(pmT)}">${pct(pmT)}</b><small>da meta da equipe</small></div>
        <div class="ctv-mb"><span class="ctv-bl xbig"><i class="xcl ${tom(pmT)}" style="width:${ex(pmT)}"></i><i class="xfo ${tom(pmT)}" style="width:${ex(tot.meta?tot.fat/tot.meta:0)}"></i><i class="xmt" style="left:${MET}"></i><i class="xrt" style="left:${RIT}"></i><em style="left:${MET}">META</em></span>
          <div class="ctv-ml"><span><i class="xq xfo ${tom(pmT)}"></i>Faturado <b>${ab(tot.fat)}</b></span><span><i class="xq xcl ${tom(pmT)}"></i>Projeção <b>${ab(tot.proj)}</b></span><span>Meta <b>${ab(tot.meta)}</b></span><span>${falta?`Falta <b>${ab(falta)}</b> · precisa <b>${ab(falta/restam)}</b> por dia útil`:'<b>Meta do mês batida</b>'}</span></div></div></div>
      <div class="ctv-dcs">${dc('ok','Melhor projeção',L[0].rep,pct(L[0].pm),tom(L[0].pm))}${dc('pe','Mais pedidos hoje',byPed[0].pedHoje?byPed[0].rep:'ninguém ainda',byPed[0].pedHoje?ab(byPed[0].pedHoje):'—')}${corte>=0?dc('at','Mais perto de bater',L[corte].rep,pct(L[corte].pm)+`<small> · falta ${ab(Math.max(0,L[corte].meta-L[corte].proj))}</small>`,tom(L[corte].pm)):dc('ok','Mais perto de bater','todos vão bater a meta','✓','ok')}</div></section>`;
    const corpo=mob()?`<div class="ctv-cards">${L.map((r,i)=>`<article class="ctv-cd" data-act="ctv-sel" data-v="${esc(r.rep)}" role="button" tabindex="0"><header><span class="n">${pad(i+1)}</span><div><b>${esc(r.rep)}</b><small>${esc(r.reg||'')}</small></div>${pc(r.pm)}</header>
        <div class="ctv-g"><div><small>Meta</small><b>${brl(r.meta)}</b></div><div><small>Pedidos hoje</small><b>${v0(r.pedHoje)}</b></div><div><small>Projeção pedidos</small><b>${brl(r.projPed)}</b></div><div><small>Faturado hoje</small><b>${v0(r.fatHoje)}</b></div><div><small>Faturado no mês</small><b>${brl(r.fatMes)}</b></div><div><small>Projeção</small><b>${brl(r.proj)}</b></div></div></article>`).join('')}</div>`
      :`<table class="ctv-tab"><colgroup><col style="width:2.8%"><col style="width:17.5%"><col><col><col><col><col><col><col style="width:18.5%"></colgroup>
        <thead><tr class="gr"><th colspan="3"></th><th colspan="2" class="g xpd">Pedidos <span class="xu">(R$)</span></th><th colspan="3" class="g xdv">Faturamento <span class="xu">(R$)</span></th><th></th></tr>
        <tr><th class="l nn">#</th><th class="l">Representante</th><th>Meta <span class="xu">(R$)</span></th><th class="xpd xdv">Dia</th><th class="xpd">Projeção mês</th><th class="xdv">Dia</th><th>Mês</th><th class="xfx">Projeção</th><th class="l pcx xfx">% da meta</th></tr></thead>
        <tbody>${L.map((r,i)=>`<tr class="${T.sel===r.rep?'sel':''}${i===corte?' corte':''}" data-act="ctv-sel" data-v="${esc(r.rep)}" tabindex="0" title="Ver os detalhes de ${esc(r.rep)}"><td class="l nn">${pad(i+1)}</td><td class="l"><b class="rp">${esc(r.rep)}</b><small>${esc(r.reg||'')}${T.real||r.metaReal?'':' · <span class="ctv-inv">meta inventada</span>'}</small></td>
          <td class="xmt">${i===corte?'<span class="ctv-lm" title="Daqui para baixo, pela projeção, não bate a meta">Linha da meta</span>':''}${ab(r.meta)}</td><td class="xpd xdv xsc">${v0(r.pedHoje)}</td><td class="xpd xsc">${ab(r.projPed)}</td><td class="xdv xsc">${v0(r.fatHoje)}</td><td class="b6">${ab(r.fatMes)}</td><td class="xpj">${ab(r.proj)}</td><td class="l pcx">${pc(r.pm,r.meta?r.fatMes/r.meta:0)}</td></tr>`).join('')}</tbody>
        <tfoot><tr><td></td><td class="l ctv-tt">Total</td><td>${ab(tot.meta)}</td><td class="xdv">${ab(tot.ped)}</td><td>${ab(tot.projPed)}</td><td class="xdv">${ab(tot.fatD)}</td><td>${ab(tot.fat)}</td><td class="xpj">${ab(tot.proj)}</td><td class="l pcx">${pc(pmT)}</td></tr></tfoot></table>`;
    const S0=T.sel&&L.find(r=>r.rep===T.sel);
    const sheet=S0?`<div class="ctv-shw" data-act="ctv-sel" data-v=""><aside class="ctv-sh" role="dialog" aria-modal="true" aria-label="${esc(S0.rep)}" data-act="ctv-in"><div class="ctv-shh"><div><b>${esc(S0.rep)}</b><small>${esc(S0.reg||'')} · ${L.indexOf(S0)+1}º na projeção</small></div><button type="button" data-act="ctv-sel" data-v="" aria-label="Fechar">✕</button></div>
      <span class="ctv-st ${tom(S0.pm)}">${tomT(S0.pm)} · projeção ${pct(S0.pm)} da meta</span>
      <h3>Pedidos</h3><div class="ctv-shg"><div><small>Hoje</small><b>${brl(S0.pedHoje)}</b></div><div><small>No mês</small><b>${brl(S0.pedMes)}</b></div><div><small>Projeção do mês</small><b>${brl(S0.projPed)}</b></div><div><small>Meta</small><b>${brl(S0.meta)}</b></div></div>
      <h3>Faturamento</h3><div class="ctv-shg"><div><small>Hoje</small><b>${brl(S0.fatHoje)}</b></div><div><small>No mês</small><b>${brl(S0.fatMes)}</b><span>${S0.meta?Math.round(S0.fatMes/S0.meta*100):0}% da meta</span></div><div><small>Projeção</small><b>${brl(S0.proj)}</b></div><div><small>Falta para a meta</small><b>${S0.bateu?'meta batida':brl(S0.falta)}</b></div>
        <div><small>Precisa por dia útil</small><b>${S0.bateu?'—':brl(S0.fdia)}</b></div><div><small>Ritmo até hoje</small><b>${brl(S0.rdia)}</b><span>por dia útil</span></div></div>
      <h3>Pedidos de hoje</h3>${(S0.peds||[]).length?`<ul class="ctv-shp">${S0.peds.map(x=>`<li><b>${esc(x.h)}</b><span>${esc(x.cli)}</span><b>${brl(x.xv)}</b></li>`).join('')}</ul>`:'<p class="mut">Nenhum pedido hoje.</p>'}</aside></div>`:'';
    const aviso=T.real?'':(()=>{ const D=MT.docs[hojeM()], n=D&&D.reps?Object.values(D.reps).filter(x=>+x.meta>0).length:0, cad=(MT.reps||[]).length;
      return `<div class="ctv-teste" role="note">Layout de teste: ${cad?'representantes do cadastro, mas pedidos e faturamento <b>inventados</b>':'representantes e valores <b>inventados</b>'} até ligar os dados do Focco.${n?` Metas de verdade: ${n} representante${n>1?'s':''}; quem não tem meta cadastrada aparece com meta inventada.`:' As metas também são inventadas: cadastre em Comercial › Metas.'}</div>`; })();
    return `<div class="ctv${T.cheia||solo()?' cheia':''}" id="ctv">
      <div class="ctv-h"><div class="ctv-id"><img src="icons/logo-colafix-escuro.png" alt="Colafix"><div class="ctv-ti"><b>Comercial</b><small>${esc(MES[h.getMonth()].replace(/^./,c=>c.toUpperCase()))} · dia útil ${du.pas} de ${du.tot}</small></div></div>
        <div class="ctv-k">${kpi}<div class="ctv-c">${pad(h.getHours())}:${pad(h.getMinutes())}</div></div><button type="button" class="ctv-fs" data-act="ctv-fs">${document.fullscreenElement?'Sair da tela cheia':'⛶ Tela cheia'}</button></div>
      ${aviso}${hero}<div class="ctv-b">${corpo}</div>${sheet}
      <div class="ctv-f"><span><i class="ctv-dot ok"></i>Vai bater (100% ou mais)</span><span><i class="ctv-dot at"></i>Perto (85% a 99%)</span><span><i class="ctv-dot ba"></i>Abaixo de 85%</span><span><i class="ctv-lmk"></i>linha da meta: daqui para baixo não bate</span><span><i class="ctv-sw f"></i>faturado <i class="ctv-sw c"></i>projeção</span><span><i class="ctv-tr"></i>traço forte = meta · traço fraco = onde deveria estar hoje (${Math.round(du.pas/du.tot*100)}% da meta)</span><span>toque no representante para ver os detalhes</span><span class="r">Projeção = valor do mês ÷ ${du.pas} dia${du.pas>1?'s':''} út${du.pas>1?'eis':'il'} passado${du.pas>1?'s':''} × ${du.tot} dias úteis · % da meta = projeção do faturamento ÷ meta</span></div></div>
    <style>
    .ctv{background:#f2f4f6;border:1px solid #d6dee4;border-radius:16px;overflow:hidden;font-size:16px;color:#1b2b34;display:flex;flex-direction:column;min-height:calc(100vh - 140px);font-variant-numeric:tabular-nums}
    body.ctv-on .side,body.ctv-on header.top,body.ctv-on .bottomnav,body.ctv-on nav.tabs,body.ctv-on .mob-top,body.ctv-on .crumbs,body.ctv-on .head{display:none!important}body.ctv-on .content{padding:0!important;max-width:none!important}body.ctv-on .main{margin:0!important}
    .ctv.cheia,.ctv:fullscreen{border-radius:0;border:0;min-height:100vh;font-size:clamp(12px,1.15vw,26px)}
    .ctv-h{display:flex;align-items:center;background:#14344a;color:#fff;padding:0 2.3em;min-height:4.7em;gap:0 1em}
    .ctv-id{display:flex;align-items:center;gap:1.3em;padding-right:1.8em;border-right:1px solid #2e5168;min-height:2.6em}.ctv-id img{height:1.9em}
    .ctv-ti{display:flex;flex-direction:column}.ctv-ti b{font-size:1.27em;font-weight:700;line-height:1.1}.ctv-ti small{font-size:.73em;color:#a9c0cd;font-weight:500}
    .ctv-k{display:flex;margin-left:auto;align-items:stretch;min-height:2.6em;flex-wrap:wrap}
    .ctv-kp{display:flex;flex-direction:column;justify-content:center;padding:0 1.35em;border-right:1px solid #2e5168}.ctv-kp span{font-size:.6em;color:#a9c0cd;font-weight:600;text-transform:uppercase;letter-spacing:.6px}.ctv-kp b{font-size:1.14em;font-weight:700;white-space:nowrap}
    .ctv-kp em{font-style:normal;font-weight:600}.ctv-kp em.ok{color:#8fd9b3}.ctv-kp em.at{color:#f2cf84}.ctv-kp em.ba{color:#f2a39b}
    .ctv-c{display:flex;align-items:center;padding-left:1.35em;font-size:1.8em;font-weight:600;letter-spacing:-.5px}
    .ctv-fs{font:inherit;font-size:.7em;color:#fff;background:transparent;border:1px solid rgba(255,255,255,.45);border-radius:8px;padding:6px 12px;cursor:pointer;margin-left:1em}.ctv.cheia .ctv-fs{opacity:.35}
    .ctv-teste{background:#e7ecf0;color:#4f616b;padding:.4em 2.3em;font-size:.7em;border-bottom:1px solid #d6dee4}
    .ctv-b{flex:1;padding:.9em 2.3em 0}
    .ctv-tab{width:100%;border-collapse:collapse;table-layout:fixed;background:#fff;border:1px solid #d6dee4}
    .ctv-tab th{font-size:.64em;color:#4f616b;font-weight:700;padding:.85em .85em;border-bottom:1px solid #b9c6ce;text-align:right;text-transform:uppercase;letter-spacing:.5px}
    .ctv-tab tr.gr th{border-bottom:0;padding:.75em .85em 0}.ctv-tab tr.gr th.g{text-align:center;font-size:.6em;color:#6b7c85;letter-spacing:.8px;border-bottom:1px solid #c3ced5;padding-bottom:.45em}
    .ctv-tab th.l,.ctv-tab td.l{text-align:left}.ctv-tab .nn{padding-left:1em;padding-right:.3em}.ctv-tab .pcx{padding-left:1.3em;padding-right:1.1em}
    .ctv-tab tbody tr,.ctv-tab tfoot tr{height:2.55em}
    .ctv-tab td{line-height:1.2;padding:0 .55em;border-bottom:1px solid #e6ebef;text-align:right;font-weight:500;white-space:nowrap}
    .ctv-tab td.nn{font-size:.78em;font-weight:600;color:#7b8c95;position:relative}.ctv-tab td.xmt{color:#6b7c85;font-size:.91em}.ctv-tab td.xsc{font-size:.91em;color:#4f616b}.ctv-tab td.b6{font-weight:600}
    .ctv-tab td.xpj{font-size:1.23em;font-weight:800;color:#14344a}.ctv-tab .xpd{background:#f3f6f8}.ctv-tab td.xpd{background:#f7f9fb}.ctv-tab .xdv{border-left:1px solid #e1e7eb}.ctv-tab th.xfx{color:#1b2b34;font-weight:800}
    .ctv-tab .xu{font-weight:500;letter-spacing:0;text-transform:none;color:#6b7c85}.ctv-tab tr.corte td{border-top:3px solid #a8483f}
    .ctv-tab td.xmt{position:relative}.ctv-lm{position:absolute;left:.6em;top:-.85em;z-index:1;background:#a8483f;color:#fff;font-size:.72em;font-weight:700;letter-spacing:.4px;text-transform:uppercase;border-radius:4px;padding:2px 8px;white-space:nowrap}
    .ctv-tab td .rp{display:block;font-weight:600;overflow:hidden;text-overflow:ellipsis}.ctv-tab td small{display:block;font-size:.64em;color:#6b7c85;font-weight:500;overflow:hidden;text-overflow:ellipsis}
    .ctv-tab tbody tr{cursor:pointer}.ctv-tab tbody tr:hover td,.ctv-tab tbody tr.sel td{background:#f4f8fb}
    .ctv-tab tfoot td{background:#edf1f4;border-top:1px solid #b9c6ce;font-weight:700}.ctv-tab tfoot td.ctv-tt{font-size:.9em;text-transform:uppercase;letter-spacing:.6px}
    .ctv-pc{display:flex;align-items:center;gap:.64em}.ctv-pc b{min-width:2.9em;text-align:right;font-weight:800;font-size:1.23em}.ctv-pc b.ok{color:#1f6b4b}.ctv-pc b.at{color:#80560a}.ctv-pc b.ba{color:#9e3a31}
    .ctv-dot{flex:none;display:inline-block;width:.46em;height:.46em;border-radius:50%}.ctv-dot.ok,.ctv-br i.ok{background:#2f7a5a}.ctv-dot.at,.ctv-br i.at{background:#c99a3a}.ctv-dot.ba,.ctv-br i.ba{background:#a8483f}
    .ctv-bl{position:relative;flex:1;height:.64em;border-radius:3px;background:#e9eef1;display:block}.ctv-bl i{position:absolute;left:0;top:0;bottom:0;border-radius:3px}
    .ctv-bl i.xfo.ok,.xq.xfo.ok{background:#2f7a5a}.ctv-bl i.xfo.at,.xq.xfo.at{background:#c99a3a}.ctv-bl i.xfo.ba,.xq.xfo.ba{background:#a8483f}.ctv-bl i.xcl.ok,.xq.xcl.ok{background:#b9e0cb}.ctv-bl i.xcl.at,.xq.xcl.at{background:#f0dcae}.ctv-bl i.xcl.ba,.xq.xcl.ba{background:#ebc3be}
    .ctv-bl i.xfo{border-radius:3px 0 0 3px}.ctv-bl i.xmt{width:2px;top:-.23em;bottom:-.23em;background:#14344a;border-radius:0}.ctv-bl i.xrt{width:2px;top:-.1em;bottom:-.1em;background:#14344a;opacity:.5;border-radius:0}
    .ctv-bl.xbig{flex:none;height:1.55em;border-radius:6px}.ctv-bl.xbig i.xmt{width:3px;top:-.36em;bottom:-.36em}.ctv-bl.xbig i.xrt{top:-.18em;bottom:-.18em}.ctv-bl.xbig em{position:absolute;top:-1.25em;transform:translateX(-50%);font-style:normal;font-size:.6em;font-weight:800;color:#14344a}
    .ctv-hero{display:flex;gap:.8em;padding:.8em 2.3em 0}.ctv-mes{flex:1.75;background:#fff;border:1px solid #d6dee4;border-radius:10px;padding:.7em 1.1em;display:flex;gap:1.3em;align-items:center;min-width:0}
    .ctv-mpc{display:flex;flex-direction:column;min-width:8.6em}.ctv-mpc span,.ctv-dc span{font-size:.6em;color:#6b7c85;font-weight:700;text-transform:uppercase;letter-spacing:.6px}.ctv-mpc b{font-size:2.9em;font-weight:800;line-height:1}.ctv-mpc b.ok{color:#1f6b4b}.ctv-mpc b.at{color:#80560a}.ctv-mpc b.ba{color:#9e3a31}.ctv-mpc small{font-size:.68em;color:#4f616b;font-weight:600}
    .ctv-mb{flex:1;display:flex;flex-direction:column;gap:.5em;padding-top:.6em;min-width:0}.ctv-ml{display:flex;gap:.4em 1.2em;flex-wrap:wrap;font-size:.73em;color:#4f616b}.ctv-ml b{color:#1b2b34}.ctv-ml .xq{display:inline-block;width:.75em;height:.75em;border-radius:3px;margin-right:6px;vertical-align:-1px}
    .ctv-dcs{flex:1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.55em}.ctv-dc{background:#fff;border:1px solid #d6dee4;border-top:4px solid #14344a;border-radius:10px;padding:.55em .75em;display:flex;flex-direction:column;gap:.15em;min-width:0}
    .ctv-dc.ok{border-top-color:#2f7a5a}.ctv-dc.ba{border-top-color:#a8483f}.ctv-dc.at{border-top-color:#c99a3a}.ctv-dc .xv small{font-size:.42em;font-weight:600;color:#6b7c85}.ctv-dc .xnm{font-size:.86em;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ctv-dc .xv{font-size:1.55em;font-weight:800;line-height:1.05;color:#14344a}.ctv-dc .xv.ok{color:#1f6b4b}.ctv-dc .xv.at{color:#80560a}.ctv-dc .xv.ba{color:#9e3a31}
    .ctv-lmk{display:inline-block;width:1.4em;height:3px;background:#a8483f}.ctv-tr{display:inline-block;width:2px;height:1em;background:#14344a}.ctv-sw{display:inline-block;width:.9em;height:.9em;border-radius:3px}.ctv-sw.f{background:#4f616b}.ctv-sw.c{background:#c9d3d9}
    .ctv-st{display:inline-block;font-size:.8em;font-weight:800;border-radius:999px;padding:4px 10px;white-space:nowrap}.ctv-st.ok{background:#2f7a5a;color:#fff}.ctv-st.at{background:#f6e3b5;color:#6b4300}.ctv-st.ba{background:#a8483f;color:#fff}
    .ctv-f{display:flex;flex-wrap:wrap;gap:8px 28px;align-items:center;padding:.65em 2.3em .8em;font-size:.68em;color:#4f616b}.ctv-f span{display:flex;align-items:center;gap:8px}.ctv-f .r{margin-left:auto}
    .mut{color:#9aa9b1}.ctv-inv{color:#a86400;font-weight:700}
    .ctv-cards{display:flex;flex-direction:column;gap:10px}.ctv-cd{background:#fff;border:1px solid #d6dee4;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:10px;cursor:pointer}
    .ctv-cd header{display:flex;align-items:center;gap:10px}.ctv-cd .n{font-weight:700;color:#7b8c95;flex:none}.ctv-cd header div{flex:1;min-width:0;display:flex;flex-direction:column}.ctv-cd header small{color:#6b7c85;font-size:12px}
    .ctv-g{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ctv-g div{display:flex;flex-direction:column}.ctv-g small{font-size:11.5px;color:#6b7c85}.ctv-g b{font-size:15px}
    .ctv-shw{position:fixed;inset:0;background:rgba(14,32,43,.35);z-index:60;display:flex;justify-content:flex-end}
    .ctv-sh{width:min(440px,100%);height:100%;overflow:auto;background:#fff;padding:18px 20px;display:flex;flex-direction:column;gap:12px;font-size:15px;box-shadow:-8px 0 24px rgba(14,32,43,.18)}
    .ctv-shh{display:flex;justify-content:space-between;gap:10px}.ctv-shh b{font-size:20px}.ctv-shh small{display:block;color:#6b7c85}.ctv-shh button{font:inherit;width:40px;height:40px;border-radius:10px;border:1px solid #d6dee4;background:#fff;cursor:pointer}
    .ctv-sh .ctv-st{align-self:flex-start}.ctv-sh h3{margin:8px 0 0;font-size:13px;color:#4f616b;text-transform:uppercase;letter-spacing:.6px}.ctv-sh p{margin:0}
    .ctv-shg{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ctv-shg div{background:#f4f7f9;border-radius:10px;padding:8px 10px;display:flex;flex-direction:column}.ctv-shg small{font-size:11.5px;color:#6b7c85;font-weight:700}.ctv-shg b{font-size:17px}.ctv-shg span{font-size:12px;color:#6b7c85}
    .ctv-shp{list-style:none;margin:0;padding:0}.ctv-shp li{display:grid;grid-template-columns:52px 1fr auto;gap:8px;padding:8px 0;border-bottom:1px solid #e6ebef}
    @media (max-width:1300px){ .ctv:not(.cheia) .ctv-kp{padding:0 .8em} .ctv:not(.cheia) .ctv-kp b{font-size:1em} }
    @media (max-width:1100px){ .ctv:not(.cheia) .ctv-hero{flex-direction:column} }
    @media (max-width:759px){ .ctv-hero{padding:10px} .ctv-mes{flex-direction:column;align-items:stretch} .ctv-dcs{grid-template-columns:1fr} .ctv{font-size:14px;border-radius:0;border:0;min-height:0}.ctv-h{flex-wrap:wrap;gap:8px 12px;padding:10px 12px}.ctv-id{border:0;padding:0}.ctv-k{width:100%;margin:0;gap:6px 0}.ctv-kp{padding:0 10px 0 0;border:0}.ctv-kp b{font-size:14px}.ctv-c{display:none}.ctv-fs{display:none}.ctv-b{padding:10px}.ctv-teste{padding:8px 12px}.ctv-f{padding:8px 12px 12px}.ctv-f .r{margin-left:0} }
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
