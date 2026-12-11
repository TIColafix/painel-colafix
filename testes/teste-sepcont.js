/* 11/12/2026 · Contagem da área de separação no tablet (inicial, do turno com contagem cega, palete aberto, estoque). Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,400):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), ONT=ymd(new Date(Date.now()-86400000));
 D['itens/AC0001']={codigo:'AC0001',descricao:'ARGAMASSA CINZA AC1 20 KG',un:'SC',palete:64};
 D['itens/RA0010']={codigo:'RA0010',descricao:'REJUNTE ACRILICO CHOCOLATE 1 KG',un:'BD'};
 D['itens/CF0002']={codigo:'CF0002',descricao:'COLA FLEX 5 KG',un:'CX'};
 const B=await H.abrir({viewport:{width:1280,height:800}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(2500);
 const srv=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs);
 await p.evaluate(()=>__T.go('bdsep')); await H.dorme(1500);
 ok('Botão de contagem pendente no topo', /Contagem do turno pendente/.test(await p.evaluate(()=>document.querySelector('.psep-cnt-b').innerText)));
 await p.click('[data-act="cnt-abrir"]'); await H.dorme(500);
 ok('Sem saldo: oferece a contagem inicial', !!(await p.$('[data-act="cnt-tipo"][data-v="inicial"]')));
 await p.click('[data-act="cnt-tipo"][data-v="inicial"]'); await H.dorme(400);
 for(const [q,c,v] of [['ac1','AC0001','40'],['chocolate','RA0010','16'],['flex','CF0002','60']]){ await p.fill('#pcnt-busca',q); await H.dorme(250); await p.click(`[data-act="cnt-add"][data-c="${c}"]`); await H.dorme(350); await p.fill('#pcnt-'+c,v); }
 ok('Unidade de cada item (sacos, baldes, caixas)', await p.evaluate(()=>{ const t=document.querySelector('.pcnt-ls').innerText; return /sacos/.test(t)&&/baldes/.test(t)&&/caixas/.test(t); }));
 await p.fill('#pcnt-quem','Ana'); await p.click('[data-act="cnt-salvar"]'); await H.dorme(900);
 let s=await srv(); const sal=s['sepestoque/saldo']||{};
 ok('Contagem inicial vira o saldo', sal.it&&sal.it.AC0001.q===40&&sal.it.RA0010.q===16&&sal.it.CF0002.q===60, JSON.stringify(sal));
 ok('Grava o histórico da contagem', Object.keys(s).some(k=>k.startsWith('sepcont/')&&s[k].tipo==='inicial'&&s[k].linhas.length===3));
 /* simula a contagem de ontem e as saídas + palete aberto depois dela */
 const ontem=new Date(Date.now()-20*3600000).toISOString(), dep=new Date(Date.now()-3*3600000).toISOString();
 await p.evaluate(async([ontem,dep,ONT,HJ])=>{ const db=Painel.db();
   await db.doc('sepestoque/saldo').set({it:{AC0001:{d:'ARGAMASSA CINZA AC1 20 KG',un:'SC',q:40,em:ontem},RA0010:{d:'REJUNTE ACRILICO CHOCOLATE 1 KG',un:'BD',q:16,em:ontem},CF0002:{d:'COLA FLEX 5 KG',un:'CX',q:60,em:ontem}},em:ontem,completaEm:ontem});
   const L=JSON.parse(localStorage.getItem('__srv')); Object.keys(L.docs).filter(k=>k.startsWith('sepcont/')).forEach(k=>{ L.docs[k].dia=ONT; L.docs[k].em=ontem; }); localStorage.setItem('__srv',JSON.stringify(L));
   await db.collection('bordosep').doc('x1').set({ent:'x1',dia:HJ,st:'pronta',okEm:dep,sai:{AC0001:{q:12,un:'SC',d:'ARGAMASSA CINZA AC1 20 KG'},RA0010:{q:4,un:'BD',d:'REJUNTE'}}});
   await db.collection('sepmov').add({dia:HJ,em:dep,c:'AC0001',d:'ARGAMASSA CINZA AC1 20 KG',un:'SC',q:64,quem:'Ana',tipo:'palete'}); },[ontem,dep,ONT,HJ]);
 await p.reload(); await H.entrar(p,'iasmyn','senha123').catch(()=>{}); await H.dorme(2500); await p.evaluate(()=>__T.go('bdsep')); await H.dorme(1500);
 await p.click('[data-act="cnt-abrir"]'); await H.dorme(1200);
 ok('Do turno: lista só os 2 itens que se mexeram', /2 itens/.test(await p.evaluate(()=>document.querySelector('[data-v="turno"]').innerText)), await p.evaluate(()=>document.querySelector('.pcnt').innerText));
 await p.click('[data-act="cnt-tipo"][data-v="turno"]'); await H.dorme(500);
 const cods=await p.$$eval('[data-pcnt]',xs=>xs.map(x=>x.dataset.pcnt));
 ok('Contagem do turno: AC0001 e RA0010, sem CF0002', cods.join()==='AC0001,RA0010', cods.join());
 ok('Contagem cega: o esperado não aparece antes de conferir', !/esperado/.test(await p.evaluate(()=>document.querySelector('.pcnt-ls').innerText)));
 await p.fill('#pcnt-AC0001','92'); await p.fill('#pcnt-RA0010','11'); await p.fill('#pcnt-quem','Ana');
 await p.click('[data-act="cnt-conferir"]'); await H.dorme(400);
 const tx=await p.evaluate(()=>document.querySelector('.pcnt-ls').innerText);
 ok('Conferência: AC0001 esperado 92 (40−12+64) bateu', /AC0001[\s\S]*esperado\s*92[\s\S]*bateu/.test(tx), tx);
 ok('RA0010 esperado 12, contou 11: diferença −1', /esperado\s*12[\s\S]*-1/.test(tx), tx);
 ok('Não salva sem motivo da diferença', await p.evaluate(()=>document.querySelector('[data-act="cnt-salvar"]').classList.contains('off')));
 await p.click('[data-act="cnt-mot"][data-c="RA0010"][data-v="Avaria / saco rasgado"]'); await H.dorme(300);
 await p.screenshot({path:'/home/claude/shots/sepcont-conferir.png'});
 await p.click('[data-act="cnt-salvar"]'); await H.dorme(900); s=await srv();
 const ct=Object.values(s).find(x=>x.tipo==='turno'&&x.linhas);
 ok('Salva a contagem do turno com diferença e motivo', ct&&ct.linhas.find(l=>l.c==='RA0010').dif===-1&&ct.linhas.find(l=>l.c==='RA0010').mot==='Avaria / saco rasgado', JSON.stringify(ct));
 ok('Saldo atualizado com o contado', s['sepestoque/saldo'].it.RA0010.q===11&&s['sepestoque/saldo'].it.AC0001.q===92&&s['sepestoque/saldo'].it.CF0002.q===60);
 ok('Depois de contar, botão deixa de piscar', /^Contagem$/.test(await p.evaluate(()=>document.querySelector('.psep-cnt-b').innerText.trim())));
 /* palete aberto */
 await p.click('[data-act="cnt-abrir"]'); await H.dorme(400); await p.click('[data-act="cnt-palete"]'); await H.dorme(400);
 await p.click('[data-act="cnt-psel"][data-c="AC0001"]'); await H.dorme(300);
 ok('Palete sugere os sacos do palete (64)', await p.$eval('#pcnt-pq',i=>i.value)==='64');
 await p.click('[data-act="cnt-pgrava"]'); await H.dorme(700); s=await srv();
 ok('Registra o palete aberto', Object.keys(s).filter(k=>k.startsWith('sepmov/')).length===2);
 /* pronto da carga grava o que saiu */
 await p.evaluate(()=>{ __sep.tela=null; Painel.render(); });
 /* estoque */
 await p.evaluate(()=>__T.go('bdsepcont')); await H.dorme(1200);
 const et=await p.evaluate(()=>document.querySelector('.pcnt-est').innerText);
 ok('Tela Estoque da separação: saldo e esperado (AC0001 92+64=156)', /AC0001[\s\S]*156/.test(et), et.slice(0,600));
 ok('Histórico mostra a diferença', /1 com diferença/.test(et));
 await p.screenshot({path:'/home/claude/shots/sepcont-estoque.png'});
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
