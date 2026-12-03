/* 02/12/2026 · agendamento sem cliente/pedidos é completado pela carga do Focco. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=H.seed(); const D=d.docs, T0=new Date().toISOString();
 D['agendamentos/c27112602']={pedido:'',pedidos:[],carga:'27112602',empresa:{cod:'1',nome:'COLAFIX'},cliente:'',origem:'focco',status:'aguardando',aberto:true,data:'',itens:[{cod:'AC0001',desc:'ARG',un:'SC',qtd:96,pend:96}],hist:[],criadoEm:T0};
 D['agendamentos/c27112603']={pedido:'',pedidos:[],carga:'27112603',empresa:{cod:'1',nome:'COLAFIX'},cliente:'',origem:'focco',status:'aguardando',aberto:true,data:'',itens:[],hist:[],criadoEm:T0};
 D['cargasfocco/gerenciar']={lido:T0,em:T0,cargas:{'27112602':{dia:'2026-11-27',emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Faturada total',transp:'290 - MONZAN TRANSPORTES LTDA',peds:[{n:'146542',cli:'1340 - CLIENTE PISO TESTE LTDA',it:[]},{n:'146546',cli:'1340 - CLIENTE PISO TESTE LTDA',it:[]}]}}};
 const B=await H.abrir({viewport:{width:1500,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(2500);
 await p.evaluate(()=>{ window.__agend.aba='aguardando'; __T.go('agendamentos'); }); await H.dorme(4000);
 const s=await p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs); const x=s['agendamentos/c27112602'], y=s['agendamentos/c27112603'];
 ok('Completa cliente e pedidos pela carga do Focco', x.cliente==='CLIENTE PISO TESTE LTDA'&&JSON.stringify(x.pedidos)==='["146542","146546"]'&&x.pedido==='146542', JSON.stringify({c:x.cliente,p:x.pedidos}));
 ok('Completa a transportadora', /MONZAN/.test(x.transp||''), x.transp);
 ok('Fica no histórico', (x.hist||[]).some(h=>/Completado pela carga 27112602/.test(JSON.stringify(h))), JSON.stringify((x.hist||[]).slice(-1)));
 ok('Carga sem dados no Focco fica como está', !y.cliente&&!(y.pedidos||[]).length);
 const t=await p.evaluate(()=>document.querySelector('#ag-corpo').innerText.replace(/\s+/g,' ')); ok('Lista mostra o cliente', /CLIENTE PISO TESTE LTDA/.test(t), t.slice(0,300));
 ok('Sem erros no console', !er.length, er.join(' | ')); await B.browser.close();
 const f=res.filter(r=>!r.ok).length; console.log('\n'+(res.length-f)+'/'+res.length+' passaram'); process.exit(f?1:0); })();
