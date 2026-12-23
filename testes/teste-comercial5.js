/* Comercial · previsão como a planilha "TABELA PREVISÃO DE VENDAS" (23/12/2026): dias úteis e semanas, resumo por tipo,
   uma linha por item com o mês anterior (previsto, realizado, % com cor, produção, estoque, % produção) e a previsão do mês.
   Mesmo seed do teste-comercial4. Números inventados. */
const H=require('./harness'); const fs=require('fs'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=H.seed(); const D=d.docs;
  d.users['ana@painel-colafix.app']={uid:'uANA',pass:'ana123',nome:'Ana Comercial'}; D['perfis/uANA']={nome:'Ana Comercial',usuario:'ana'}; D['acessos/uANA']={perfil:'comercial',mods:['comercial'],locais:[],ativo:true};
  d.users['gil@painel-colafix.app']={uid:'uGIL',pass:'gil123',nome:'Gil Gestor'}; D['perfis/uGIL']={nome:'Gil Gestor',usuario:'gil'}; D['acessos/uGIL']={perfil:'comgestor',mods:['comercial'],locais:[],ativo:true};
  const hj=new Date(), add=k=>{ const x=new Date(hj.getFullYear(),hj.getMonth()+k,1); return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0'); };
  const cur=add(0), bm=add(-1), m2=add(-2), ly=add(-12), lyb=add(-13);
  D['pcpbase/itens']={l:{AC0001:{d:'ARGAMASSA CINZA AC1 EMB PAPEL 20 KG',a3:3000,a30:366},AC0002:{d:'ARGAMASSA CINZA AC1 EMB PLASTICA 20 KG',a3:800,a30:15},RF0001:{d:'REJUNTE FLEXIVEL BRANCO 20X1',a3:90},XX9999:{d:'ARGAMASSA TESTE NOVA 20 KG',a3:10}}};
  D['pcpbase/vendas']={mensal:{AC0001:{[bm]:[17284,17744],[m2]:[16000,17000]},AC0002:{[bm]:[9030,9689],[m2]:[9100,9000]},RF0001:{[bm]:[800,200],[m2]:[300,210]},XX9999:{[bm]:[0,400]}},ate:bm+'-28'};
  D['pcpbase/prev']={mes:{[m2]:{AC0001:8000,AC0002:18000,RF0001:210},[bm]:{AC0001:8000,AC0002:18000,RF0001:210}}};
  /* 23/12: o mês logo antes da previsão (o atual), até hoje */
  D['pcpbase/vendas'].mensal.AC0001[cur]=[1200,674]; D['pcpbase/vendas'].ate=cur+'-22'; D['pcpbase/prev'].mes[cur]={AC0001:2000,AC0002:5000}; D['pcpbase/prev'].est={[cur]:{AC0001:1057}};
  const B=await H.abrir({viewport:{width:1440,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message)); p.on('dialog',x=>x.accept('ok'));
  await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'ana','ana123'); await H.dorme(3000);
  await p.evaluate(()=>{ window.__comercial.O.cp=null; __T.go('comprev'); }); await H.dorme(2500);
  await p.evaluate(nx=>{ window.__comercial.O.cp=nx; window.Painel.render(); },add(1)); await H.dorme(1500);
  const tem=await p.evaluate(()=>({pl:!!document.querySelector('.cm5-t'),hero:!!document.querySelector('.cm4-hero'),top:(document.querySelector('.cm5-top')||{}).innerText||''}));
  ok('Abre como a planilha (sem o quadro grande, os gráficos e a conta)', tem.pl&&!tem.hero, JSON.stringify(tem).slice(0,200));
  const tp=tem.top.replace(/\s+/g,' ');
  ok('No alto: dias úteis e semanas do mês, previsão resumida por tipo (unid, ton, prod dia ton) com TOTAL e a legenda das cores', /DIAS ÚTEIS [A-ZÇ]+ \d+/.test(tp)&&/SEMANAS \d/.test(tp)&&/Previsão de vendas resumida/.test(tp)&&/UNID TON PROD DIA TON/.test(tp)&&/ARG CINZA/.test(tp)&&/TOTAL/.test(tp)&&/< 85% vermelho/.test(tp)&&/> 115% amarelo/.test(tp), tp.slice(0,400));
  const g0=await p.evaluate(()=>(document.querySelector('.cm5-t thead tr.g')||{}).innerText||'');
  ok('O bloco do meio é o mês logo antes da previsão, "até" a última importação', /\(at[ée] 22\//i.test(g0), g0.replace(/\s+/g,' '));
  const cab=await p.evaluate(()=>[...document.querySelectorAll('.cm5-t thead tr:nth-child(2) th')].map(x=>x.innerText.replace(/\s+/g,' ')).join('|'));
  ok('Colunas como a planilha', /^COD\|TIPO\|PRODUTO\|PREVISTO\|REALIZADO\|% REALIZ FATURADO\|PRODUÇÃO\|ESTOQUE 1º DIA\|% REALIZ PRODUÇÃO\|PREVISÃO [A-ZÇ]+$/.test(cab), cab);
  const r1=await p.evaluate(()=>{ const r=[...document.querySelectorAll('.cm5-t tbody tr[data-b]')].find(t=>t.dataset.b.startsWith('ac0001')); return r?{t:r.innerText.replace(/\s+/g,' '),c:r.querySelectorAll('td.pc')[0].className}:null; });
  ok('Linha do AC0001 com o mês logo antes da previsão (o atual, até hoje): previsto 2.000, realizado 674, 34% em vermelho, produção 1.200, estoque do 1º dia 1.057 e % produção (1.057+1.200)÷2.000 = 113%', r1&&/AC0001 ARG CINZA/.test(r1.t)&&/2\.000 674 34% 1\.200 1\.057 113%/.test(r1.t)&&/\bvm\b/.test(r1.c)&&/sug\. [\d.]+/.test(r1.t), JSON.stringify(r1));
  await p.fill('.cm5-t input.cm2-in[data-c="AC0001"]','18000'); await p.keyboard.press('Tab'); await H.dorme(1500);
  const sv=await p.evaluate(m=>{ const x=JSON.parse(localStorage.getItem('__srv')).docs['comercial/prev-'+m]; return x&&x.itens&&x.itens.AC0001; },add(1));
  ok('Digitar a previsão grava (comercial/prev-mês)', sv&&sv.v===18000, JSON.stringify(sv));
  const rs=await p.evaluate(()=>(document.querySelector('.cm5-rs')||{}).innerText.replace(/\s+/g,' '));
  ok('O resumo passa a somar o que foi preenchido (ARG CINZA 18.000 unid · 360 t)', /ARG CINZA 18\.000 360/.test(rs), rs);
  await p.click('.cm5-t tbody tr[data-b^="ac0002"] [data-act="cm2-usa"]'); await H.dorme(1500);
  const sv2=await p.evaluate(m=>{ const x=JSON.parse(localStorage.getItem('__srv')).docs['comercial/prev-'+m]; return x&&x.itens&&x.itens.AC0002; },add(1));
  ok('Tocar na sugestão em cinza usa a sugestão', sv2&&sv2.v>0, JSON.stringify(sv2));
  await p.screenshot({path:'/tmp/com5.png'});
  await p.click('[data-act="cm2-vdet"]'); await H.dorme(1200);
  ok('"ver detalhes da sugestão" abre a tela antiga (com a conta e os gráficos)', !!(await p.$('.cm4-hero'))&&!(await p.$('.cm5-t')), '');
  ok('Sem erros', !er.length, er.join(' | '));
  await B.browser.close(); const f=res.filter(x=>!x).length; console.log(f?f+' FALHARAM':'TODOS PASSARAM'); process.exit(f?1:0); })();
