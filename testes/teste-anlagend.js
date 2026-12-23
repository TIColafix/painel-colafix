/* 07/12/2026 · Análise PCP: o agendado entra como pedido no dia dele e sai da carteira do Perfil (sem contar duas vezes). Exemplo da usuária:
   AC0005 com 17.651 na carteira e 8.536 agendado para amanhã. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,400):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, now=new Date(), t=now.toISOString(), HJ=ymd(now), cp=HJ.slice(0,7);
 D['config/geral']=D['config/geral']||{}; D['config/geral'].analise=Object.assign({},D['config/geral'].analise||{},{dem:'cart'}); /* 22/12: este teste é do modo carteira + venda média */
 const ut=[HJ]; let x=new Date(now); while(ut.length<12){ x=new Date(x.getTime()+864e5); if(![0,6].includes(x.getDay())) ut.push(ymd(x)); }
 const ant=ymd(new Date(now.getTime()-2*864e5));
 Object.keys(D).filter(k=>k.startsWith('ordens/')||k.startsWith('agendamentos/')).forEach(k=>delete D[k]);
 const IT={AC0005:{d:'ARGAMASSA CINZA AC3 EMB PAPEL 20 KG',a3:1568,seg:5808},AC0009:{d:'ARGAMASSA CINZA PIC EMB PAPEL 20 KG',a3:3000,seg:100},AC0019:{d:'ARGAMASSA CINZA AC3 QUERO QUERO EMB PAPEL 20 KG',a3:116,seg:0}};
 const l={}; for(const c in IT) l[c]=Object.assign({sal:1,a30:0,ln:['Linha 1']},IT[c]);
 D['pcpbase/itens']={l,atual:{SALDO:t},em:t}; D['pcpbase/meta']={em:t,hist:[]};
 D['pcpbase/perfil']={atual:t,l:[['AC0005','DC',ant,-4000],['AC0005','DC',ut[3],-6000],['AC0005','DC',ut[8],-7651],['AC0009','DC',ut[2],-1000],['AC0019','DC',ut[4],-6452]]};
 D['pcpbase/vendas']={mensal:{AC0005:{[cp]:[100000,100000]},AC0009:{[cp]:[500,500]},AC0019:{[cp]:[3000,3000]}}};
 const it=(c,q)=>({cod:c,desc:'ARGAMASSA '+c,un:'SC',qtd:q,pend:q});
 const ag=(id,data,its,st)=>{ D['agendamentos/'+id]={pedido:id,carga:'0'+id,empresa:{cod:'1',nome:'COLAFIX'},cliente:'CLIENTE '+id,status:st||'agendado',aberto:true,data,itens:its,hist:[]}; };
 ag('171001',ut[1],[it('AC0005',5000)]); ag('171002',ut[1],[it('AC0005',3536),it('AC0009',1500)]);
 ag('171003','',[it('AC0019',9999)],'aguardando'); /* esperando data: não conta */
 const B=await H.abrir({viewport:{width:1600,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('anlest')); await H.dorme(2000);
 const I=c=>p.evaluate(c=>Painel.anl.item(c),c);
 const a5=await I('AC0005'), a9=await I('AC0009'), a19=await I('AC0019');
 ok('AC0005: total de pedidos continua 17.651 (o maior dos dois, não a soma)', a5&&Math.round(a5.cart)===17651&&Math.round(a5.cartPerfil)===17651, JSON.stringify(a5&&{cart:a5.cart,perfil:a5.cartPerfil}));
 ok('AC0005: agendado 8.536 e sem agenda 9.115', a5&&a5.ag&&a5.ag.tot===8536&&Math.round(a5.ag.semAg)===9115&&!(a5.ag.acima>0), JSON.stringify(a5&&a5.ag));
 ok('AC0005: dia a dia = hoje 0 · amanhã 8.536 · 3º dia útil 1.464 · 8º 7.651 (o agendado saiu das datas mais antigas do Perfil)', a5&&a5.proj[0]===0&&a5.proj[1]===8536&&a5.proj[3]===1464&&a5.proj[8]===7651, JSON.stringify(a5&&a5.proj.slice(0,10)));
 ok('AC0009: agendado 1.500 maior que a carteira 1.000 → pedidos 1.500 e 500 acima do Perfil', a9&&Math.round(a9.cart)===1500&&Math.round(a9.ag.acima)===500&&a9.proj[1]===1500&&a9.proj[2]===0, JSON.stringify(a9&&{cart:a9.cart,ag:a9.ag,proj:a9.proj.slice(0,4)}));
 ok('AC0019: sem agendamento com data → igual ao Perfil (esperando data não conta)', a19&&Math.round(a19.cart)===6452&&a19.ag===null&&a19.proj[4]===6452, JSON.stringify(a19&&{cart:a19.cart,ag:a19.ag}));
 /* tela */
 const cel=c=>p.evaluate(c=>{ const r=document.querySelector('table.anl-t tr[data-c="'+c+'"]'); if(!r) return null; const td=[...r.children].find(x=>x.title&&/^Carteira do Perfil/.test(x.title))||[...r.children][5]; const cab=[...document.querySelectorAll('table.anl-t thead th')].map(h=>h.textContent.trim()).find(t=>/^Pedidos/.test(t))||''; return {txt:td.innerText.replace(/\s+/g,' '),tit:td.title||'',cab}; },c);
 await p.evaluate(()=>{ Painel.S.esw.sit='todas'; Painel.render(); }); await H.dorme(600);
 const c5=await cel('AC0005'), c9=await cel('AC0009');
 ok('Coluna "Pedidos": 17.651 e uma linha "amanhã 8.536" (o "sem agenda" fica no title e na janela)', c5&&c5.cab.startsWith('Pedidos')&&/^17\.651 amanhã 8\.536$/.test(c5.txt), JSON.stringify(c5));
 ok('Passando o mouse: carteira do Perfil, agendado e sem agendamento', c5&&/Carteira do Perfil 17\.651 · agendado 8\.536 \(amanhã 8\.536\) · sem agendamento 9\.115/.test(c5.tit), c5&&c5.tit);
 ok('AC0009: ⚠ na coluna e "500 acima do Perfil" no title', c9&&/⚠/.test(c9.txt)&&/500 acima do Perfil/.test(c9.tit), JSON.stringify(c9));
 ok('Sem erros', !er.length, er.join(' | '));
 await p.screenshot({path:__dirname+'/anlagend.png'});
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
