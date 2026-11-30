/* Agendamentos (30/11): carga do Focco sem agendamento, com pedido num caminhão de hoje no Diário de bordo, entra nos totais do dia como "não agendado". */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), t=new Date().toISOString();
 D['bordo/b1']={dia:HJ,ord:1,placa:'ABC1D23',mot:'ALISSON TESTE',peds:['170172'],et:{}};
 D['cargasfocco/gerenciar']={lido:t,em:t,cargas:{'2711202602':{dia:HJ,emp:'Empresa 9',sit:'Fechada',fat:'Faturada totalmente',peds:[{n:'170172',cli:'CLIENTE DO DIARIO',it:[{c:'AA0001',d:'ARGAMASSA TESTE 20 KG',um:'SC',q:192,at:0,sd:192,ca:0,kg:3840}]}]},
   '2711202603':{dia:HJ,emp:'Empresa 9',sit:'Aberta',peds:[{n:'170999',cli:'CLIENTE SEM CAMINHAO',it:[{c:'AA0001',d:'ARGAMASSA TESTE 20 KG',um:'SC',q:96,at:0,sd:96,ca:0,kg:1920}]}]}}};
 D['itens/AA0001']={codigo:'AA0001',palete:96};
 const B=await H.abrir({viewport:{width:1440,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(2600);
 await p.evaluate(()=>{ window.__agend.aba='quadro'; __T.go('agendamentos'); }); await H.dorme(1200);
 const k=await p.evaluate(()=>[...document.querySelectorAll('.pc-num,.ag-kpi,[class*="pc-nums"] > *')].map(e=>e.innerText.replace(/\s+/g,' ')).join(' | '));
 ok('Número "Agendado hoje" mostra o não agendado do diário', /Agendado hoje/.test(k)&&/não agendado/.test(k)&&/2,00/.test(k), k.slice(0,300));
 await p.evaluate(()=>{ __T.go('agcal'); }); await H.dorme(1200);
 const c=await p.evaluate(()=>({cel:(document.querySelector('.ag-cd.nag')||{}).innerText||'',pn:(document.querySelector('.ag-dp')||{}).innerText||''}));
 ok('Calendário: hoje mostra ~2,00 "não agend."', /~2,00/.test(c.cel)&&/não agend/.test(c.cel), c.cel.replace(/\n/g,' '));
 ok('Painel do dia: estimativa e a carga do diário à parte; a carga sem caminhão não entra', /Estimativa do dia/i.test(c.pn)&&/2,00/.test(c.pn)&&/Carga 2711202602/.test(c.pn)&&!/2711202603/.test(c.pn), c.pn.replace(/\n/g,' | ').slice(300,900));
 ok('Sem erros', !er.length, er.join(' | '));
 const f=res.filter(x=>!x.ok).length; console.log(f?f+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); await B.browser.close(); process.exit(f?1:0); })();
