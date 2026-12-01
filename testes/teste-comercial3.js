/* Comercial (01/12/2026, 2ª parte): abas Previsto × faturado, Consulta (por produto e por mês), Produção × Comercial, Como foi o dia,
   Importar do Focco (a analista sobe o Extrato/previsão) e o aviso de quando foi importado. Dados inventados. */
const H=require('./harness'); const fs=require('fs'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=H.seed(); const D=d.docs;
  d.users['ana@painel-colafix.app']={uid:'uANA',pass:'ana123',nome:'Ana Comercial'}; D['perfis/uANA']={nome:'Ana Comercial',usuario:'ana'}; D['acessos/uANA']={perfil:'comercial',mods:['comercial'],locais:[],ativo:true};
  const hj=new Date(), add=k=>{ const x=new Date(hj.getFullYear(),hj.getMonth()+k,1); return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0'); };
  const u3=[add(-3),add(-2),add(-1)], ano=add(-12);
  D['pcpbase/itens']={l:{RA9001:{d:'REJUNTE ACRILICO TESTE 5 KG'},AC9002:{d:'ARGAMASSA AC2 TESTE 20 KG'}},atual:{}};
  const vm={RA9001:{},AC9002:{}}; [100,200,300].forEach((v,i)=>vm.RA9001[u3[i]]=[0,v]); u3.forEach(m=>{ vm.AC9002[m]=[0,1000]; });
  D['pcpbase/vendas']={mensal:vm,ate:u3[0]+'-20',atual:u3[0]+'-21T08:00'}; D['pcpbase/prev']={mes:{[u3[1]]:{RA9001:250,AC9002:1000}},mesEm:{[u3[1]]:u3[1]+'-02'}};
  D['comercial/hist']={l:{RA9001:{[ano]:90,[add(-13)]:80}},d:{},imp:[],em:'x'};
  // Extrato com venda (NFS) no último dia útil antes de hoje
  let u=new Date(hj); do{ u.setDate(u.getDate()-1); }while(u.getDay()===0||u.getDay()===6); const dd=String(u.getDate()).padStart(2,'0')+'/'+String(u.getMonth()+1).padStart(2,'0')+'/'+u.getFullYear();
  const td=x=>'<td><font>'+x+'</font></td>', lin=a=>'<TR>\r\n'+a.map(td).join('\r\n')+'</TR>\r\n';
  const H0=['LCTO','DT','NRO DOC','SIGLA','ENT SAI','QTDE','VALOR','COD ALMOX','COD ALMOX','CUSTO MED','VALOR MOVTO','PLAN','COD ITEM'];
  const R=[[1,dd+' 00:00:00','192048','NFS','S','77','10','3','','1','1','P01','RA9001']];
  const arq='/tmp/claude-0/Extrato_com.xls'; fs.mkdirSync('/tmp/claude-0',{recursive:true}); fs.writeFileSync(arq,'<HTML><BODY><h1>EXTRATO DE ITEM</h1><table border="1">'+lin(H0)+R.map(lin).join('')+'</table></BODY></HTML>','latin1');
  const B=await H.abrir({viewport:{width:1440,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message)); p.on('dialog',x=>x.accept());
  await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'ana','ana123'); await H.dorme(3000);
  await p.evaluate(()=>__T.go('comprev')); await H.dorme(2500);
  const tabs=await p.evaluate(()=>document.body.innerText);
  ok('Abas do Comercial', ['Previsão de venda','Previsto × faturado','Consulta','Produção × Comercial','Como foi o dia','Importar do Focco'].every(t=>tabs.includes(t)), '');
  const lat=await p.evaluate(()=>[...document.querySelectorAll('#navlist [data-go]')].map(b=>b.dataset.go).join());
  ok('As telas ficam na lateral, embaixo de Comercial', lat==='comprev,compxf,comcons,comcom,comdia,comimp', lat);
  let fx=await p.evaluate(()=>(document.querySelector('.cm2-fx')||{}).innerText||'');
  ok('Faixa mostra o faturamento atrasado e o botão de importar', /Faturamento \(Extrato\)/.test(fx)&&/Importar do Focco/.test(fx), fx.replace(/\s+/g,' '));
  const av=await p.evaluate(()=>__comercial.frescor().map(x=>x.k+':'+x.tom).join(','));
  ok('Extrato velho = vermelho; previsão do mês atual não importada = atenção', /ext:crit/.test(av)&&/prev:warn/.test(av), av);
  await p.evaluate(()=>__T.go('comimp')); await H.dorme(1500);
  const im=await p.evaluate(()=>document.getElementById('view').innerText);
  ok('Importar do Focco: situação de cada arquivo e o lugar para arrastar', /Faturamento \(Extrato\)/i.test(im)&&/Arraste aqui/i.test(im)&&/Histórico dos anos anteriores/i.test(im), im.slice(0,200));
  await p.setInputFiles('#anl-arq',arq); await H.dorme(2500);
  await p.click('[data-act="anl-gravar"]'); await H.dorme(3500);
  const V=await p.evaluate(async()=>{ const g=await Painel.db().doc('pcpbase/vendas').get(); return g.exists?g.data():null; });
  ok('A analista importa o Extrato: faturamento atualizado no painel', V&&V.ate&&V.ate>='2026'&&V.mensal&&V.mensal.RA9001, V&&V.ate);
  fx=await p.evaluate(()=>__comercial.frescor().find(x=>x.k==='ext'));
  ok('Depois de importar, o faturamento fica em dia', fx&&fx.tom==='ok', JSON.stringify(fx));
  await p.evaluate(()=>{ __comercial.O.cs='prod'; __comercial.O.cc='RA9001'; __T.go('comcons'); }); await H.dorme(1500);
  const cp=await p.evaluate(()=>document.getElementById('view').innerText.replace(/\s+/g,' '));
  ok('Consulta por produto: ano a ano com o previsto e os últimos 24 meses', /RA9001/.test(cp)&&/Últimos 24 meses/i.test(cp)&&/previsto \(Focco\)/.test(cp)&&/Melhor mês/.test(cp), cp.slice(0,300));
  await p.fill('#cm2-cq','acrilico'); await H.dorme(300);
  const rs=await p.evaluate(()=>[...document.querySelectorAll('#cm2-res button')].filter(b=>!b.hidden).map(b=>b.dataset.v).join());
  ok('Procurar produto pelo nome', rs==='RA9001', rs);
  await p.click('[data-act="cm2-cs"][data-v="mes"]'); await H.dorme(800);
  await p.selectOption('#cm2-cm',u3[1]); await H.dorme(800);
  const pm=await p.evaluate(()=>document.getElementById('view').innerText.replace(/\s+/g,' '));
  ok('Consulta por mês: previsto × vendido de cada item', /Previsto \(Focco\)/.test(pm)&&/1\.200/.test(pm)&&/1\.250/.test(pm)&&/80%/.test(pm), pm.slice(pm.indexOf('Vendido em'),pm.indexOf('Vendido em')+600));
  await p.fill('#cm2-mq','ac2'); await H.dorme(300);
  const vis=await p.evaluate(()=>[...document.querySelectorAll('.cm2-t tbody tr[data-b]')].filter(r=>!r.hidden).length);
  ok('Procurar item dentro do mês', vis===1, vis);
  for(const [v,t] of [['compxf',/Previsão Mensal/],['comcom',/Produção × Comercial/],['comdia',/Como foi o dia/]]){ await p.evaluate(v=>__T.go(v),v); await H.dorme(2000);
    const h=await p.evaluate(()=>document.getElementById('view').innerText); ok('Abre '+v+' dentro do Comercial', t.test(h)&&!/Não foi possível|Sem acesso/.test(h)&&!/ANÁLISE PCP/.test(h), h.slice(0,160).replace(/\s+/g,' ')); }
  if(process.env.SHOT){ await p.evaluate(()=>__T.go('comimp')); await H.dorme(800); await p.screenshot({path:'/tmp/com-imp.png',fullPage:true}); await p.evaluate(()=>{ __comercial.O.cs='prod'; __T.go('comcons'); }); await H.dorme(1000); await p.screenshot({path:'/tmp/com-cons.png',fullPage:true}); await p.evaluate(()=>__T.go('compxf')); await H.dorme(1500); await p.screenshot({path:'/tmp/com-pxf.png',fullPage:true}); }
  ok('Sem erros', !er.length, er.join(' | '));
  console.log(res.every(Boolean)?'TODOS PASSARAM ('+res.length+')':'FALHARAM '+res.filter(x=>!x).length); await B.browser.close(); process.exit(0);
})().catch(e=>{ console.error(e); process.exit(1); });
