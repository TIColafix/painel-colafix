/* 04/12/2026 · "não deixar agendar duas vezes o mesmo pedido": salvar um agendamento com pedido que já está em outro agendamento aberto pergunta;
   Cancelar = não salva; OK = tira o pedido do outro (cancelado se ficar sem pedidos). Dados inventados.
   07/12/2026: desde a v390 a carga do Focco com pedido já agendado não aparece mais em "Do Focco, sem agendamento" (não dá para agendar por ali).
   A pergunta continua valendo para quem marca o dia num agendamento que esperava data (esp1) com pedido já agendado em outro. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), AM=ymd(new Date(Date.now()+86400000)), T=m=>new Date(Date.now()-m*60000).toISOString();
 const gi=(c,q)=>({c,d:'ARGAMASSA '+c,q,ca:0,at:0,um:'SC'});
 D['cargasfocco/gerenciar']={lido:T(2),em:T(2),cargas:{'0412202607':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[{n:'170413',cli:'JR TESTE',it:[gi('AC0001',240)]},{n:'170414',cli:'JR TESTE',it:[gi('AC0005',480)]}]}}};
 const it=(c,q)=>({cod:c,desc:'ARGAMASSA '+c,un:'SC',qtd:q,pend:q});
 D['agendamentos/velho1']={pedido:'170413',carga:'0412202611',empresa:{cod:'9',nome:'FIXCOL'},cliente:'JR TESTE',status:'agendado',aberto:true,data:HJ,itens:[it('AC0001',240)],hist:[]};
 D['agendamentos/velho2']={pedido:'170414, 170999',pedidos:['170414','170999'],carga:'312202305',empresa:{cod:'9',nome:'FIXCOL'},cliente:'JR TESTE',status:'agendado',aberto:true,data:HJ,itens:[it('AC0005',480)],hist:[]};
 D['agendamentos/esp1']={pedido:'170413, 170414',pedidos:['170413','170414'],carga:'0412202607',empresa:{cod:'9',nome:'FIXCOL'},cliente:'JR TESTE',status:'aguardando',aberto:true,data:'',itens:[it('AC0001',240),it('AC0005',480)],hist:[]};
 const B=await H.abrir({viewport:{width:1700,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 let resp=false, msg=''; p.on('dialog',async dl=>{ msg=dl.message(); if(resp) await dl.accept(); else await dl.dismiss(); });
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(3000);
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(2500);
 const doc=id=>p.evaluate(id=>JSON.parse(localStorage.getItem('__srv')).docs['agendamentos/'+id],id);
 const todos=()=>p.evaluate(()=>Object.entries(JSON.parse(localStorage.getItem('__srv')).docs).filter(([k])=>k.startsWith('agendamentos/')).map(([k,v])=>k.slice(13)+':'+v.status));
 ok('v390: carga do Focco com pedido já agendado não aparece para agendar de novo', !(await p.$('[data-act="bd-focag"]')));
 const abre=async()=>{ await p.evaluate(()=>Painel.agAbrir('esp1')); await H.dorme(1000); await p.fill('dialog.ag-jan #ag-data',AM); await p.click('dialog.ag-jan [data-act="ag-salvar"]'); await H.dorme(1200); };
 await abre();
 ok('Pergunta quando o pedido já está agendado em outro agendamento', /mesmo pedido duas vezes/.test(msg)&&/170413/.test(msg)&&/170414/.test(msg), msg);
 let t=await todos(); ok('Cancelar: não grava nada', t.length===3&&(await doc('esp1')).status==='aguardando'&&(await doc('velho1')).status==='agendado', JSON.stringify(t));
 await p.evaluate(()=>{ try{ window.__agend.jan&&window.__agend.jan.fechar(); }catch(e){} }); await H.dorme(400);
 resp=true; msg=''; await abre();
 const v1=await doc('velho1'), v2=await doc('velho2'); t=await todos();
 ok('OK: agendamento antigo só com o pedido movido é cancelado', v1.status==='cancelado'&&v1.aberto===false&&(v1.hist||[]).some(h=>/foi para o agendamento da carga 412202607/.test(h.t)), JSON.stringify({s:v1.status,h:v1.hist}));
 ok('OK: agendamento antigo com outro pedido fica só com ele', v2.status==='agendado'&&JSON.stringify(v2.pedidos)==='["170999"]'&&(v2.hist||[]).some(h=>/170414 saiu deste agendamento/.test(h.t)), JSON.stringify({p:v2.pedidos,h:v2.hist}));
 const e1=await doc('esp1'); ok('OK: o agendamento da carga 412202607 ficou agendado', e1.status==='agendado'&&e1.data===AM, JSON.stringify(t));
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
