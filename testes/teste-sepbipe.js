/* 11/12/2026 · Tablet da separação: bipar o código de barras do saco marca o item ("daí marca sozinho"). Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,400):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), TF=new Date(Date.now()-10*60000).toISOString();
 D['config/agendamentos']={pp:{AC0001:96,AC0005:96,AC0009:96}};
 D['config/sepEan']={map:{'7898000000051':'AC0005'}};
 D['agendamentos/a1']={pedido:'700001',carga:'1112202601',empresa:{cod:'2',nome:'FIXCOL'},cliente:'CLIENTE',status:'agendado',aberto:true,data:HJ,hist:[],
   itens:[{cod:'AC0001',desc:'ARGAMASSA CINZA AC1 20 KG',un:'SC',qtd:3,pend:3},{cod:'AC0005',desc:'ARGAMASSA CINZA AC3 20 KG',un:'SC',qtd:98,pend:98},{cod:'AC0009',desc:'ARGAMASSA PIC',un:'SC',qtd:96,pend:96}]};
 D['bordo/e1']={dia:HJ,ord:1,placa:'ABC1D23',mot:'TESTE',cli:'CLIENTE',peds:['700001'],agIds:['a1'],cheg:TF,et:{fat:TF},tipo:'carrega'};
 const B=await H.abrir({viewport:{width:1280,height:800}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('bdsep')); await H.dorme(1500);
 const srv=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs['bordosep/e1']||{});
 const bipa=async c=>{ await p.keyboard.type(c,{delay:8}); await p.keyboard.press('Enter'); await H.dorme(700); };
 await p.click('.psep-q'); await H.dorme(400);
 await bipa('7898000000051'); ok('Antes de começar, bipe não marca nada', !Object.keys((await srv()).ok||{}).length);
 await p.fill('#sp-nome','Ana'); await p.click('[data-act="sp-comecar"]'); await H.dorme(700);
 ok('Barra "Pode bipar o saco" aparece ao separar', /Pode bipar o saco/.test(await p.evaluate(()=>document.querySelector('.psep-bb').innerText)));
 /* modo confirmar, EAN conhecido */
 
 await bipa('7898000000051'); let s=await srv();
 ok('Bipe de EAN conhecido marca o item (AC0005)', (s.ok||{}).AC0005===true&&!(s.ok||{}).AC0001, JSON.stringify(s.ok));
 ok('Mostra a confirmação verde', await p.evaluate(()=>document.querySelector('.psep-bb').classList.contains('ok')&&/AC0005 ✓/.test(document.querySelector('.psep-bb').innerText)));
 /* EAN novo: aprende */
 await bipa('7898000000013'); ok('Código desconhecido pergunta de qual item é', /Código novo: 7898000000013/.test(await p.evaluate(()=>document.querySelector('.psep-det').innerText)));
 await p.click('[data-act="sp-apr"][data-v="AC0001"]'); await H.dorme(900); s=await srv();
 const ean=await p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs['config/sepEan'].map);
 ok('Guarda o código aprendido e já marca o item', ean['7898000000013']==='AC0001'&&(s.ok||{}).AC0001===true, JSON.stringify({ean,ok:s.ok}));
 /* produto de palete fechado (AC0009 = 96 = 1 palete, sem picado) */
 await p.evaluate(()=>{ const m=JSON.parse(localStorage.getItem('__srv')); return m; });
 await bipa('AC0009'); ok('Produto que não está nos picados apita e avisa', await p.evaluate(()=>document.querySelector('.psep-bb').classList.contains('erro')&&/palete fechado|não é desta carga/.test(document.querySelector('.psep-bb').innerText)));
 /* conversa: bipe com o foco no campo não escreve o código */
 await p.click('#sp-txt'); await p.keyboard.type('oi',{delay:120}); await bipa('7898000000051');
 ok('Bipe com o campo da conversa aberto não suja a mensagem', await p.$eval('#sp-txt',i=>i.value)==='oi', await p.$eval('#sp-txt',i=>i.value));
 /* modo contar */
 await p.evaluate(()=>{ const x=JSON.parse(localStorage.getItem('__srv')); }); 
 await p.click('[data-act="sp-modo"][data-v="contar"]'); await H.dorme(300);
 await p.evaluate(async()=>{ const x=Object.assign({},__sep.D.e1); delete x._id; x.ok={}; x.cont={}; await Painel.db().collection('bordosep').doc('e1').set(x); }); await H.dorme(800);
 await p.evaluate(()=>{ __sep.D.e1.ok={}; Painel.render(); }); await H.dorme(300);
 await bipa('7898000000013'); await bipa('7898000000013'); s=await srv();
 ok('Modo contar: 2 bipes = 2 de 3, ainda não marcado', (s.cont||{}).AC0001===2&&!(s.ok||{}).AC0001, JSON.stringify({c:s.cont,ok:s.ok}));
 ok('Mostra a contagem no item', /2 de/.test(await p.evaluate(()=>document.querySelector('.psep-it').innerText)));
 await bipa('7898000000013'); s=await srv(); ok('Terceiro bipe completa e marca', (s.ok||{}).AC0001===true, JSON.stringify(s.ok));
 await p.evaluate(()=>{ history.replaceState(null,'',location.pathname+'?tablet=sep'+location.hash); Painel.render(); }); await H.dorme(600);
 await p.screenshot({path:'/home/claude/shots/sep-bipe.png'});
 ok('Botão da câmera disponível', !!(await p.$('[data-act="sp-cam"]')));
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
