/* 21/12/2026 15h03 · "esse de amanhã foi carregado hoje, não vai atrapalhar?": caminhão finalizado hoje, ligado ao agendamento de amanhã só pela
   carga (sem agIds): o agendamento passa a carregado hoje (antecipado) sozinho e sai de amanhã. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, hj=new Date(), HJ=ymd(hj), T=m=>new Date(Date.now()-m*60000).toISOString();
 let am=new Date(hj.getTime()+864e5); while(am.getDay()===0||am.getDay()===6) am=new Date(am.getTime()+864e5); const AM=ymd(am);
 D['agendamentos/p170766']={pedido:'170766',pedidos:['170766','170767'],carga:'1712202606',empresa:{cod:'9',nome:'FIXCOL'},cliente:'ASA MATERIAIS',status:'agendado',aberto:true,data:AM,hora:'08:00',itens:[],hist:[]};
 D['agendamentos/p999']={pedido:'999',pedidos:['999'],carga:'1712209999',empresa:{cod:'9',nome:'FIXCOL'},cliente:'OUTRO',status:'agendado',aberto:true,data:AM,hora:'09:00',itens:[],hist:[]};
 D['bordo/e8']={dia:HJ,ord:8,placa:'ABC1D23',mot:'MOTORISTA ASA',cli:'ASA MATERIAIS',peds:[],carga:'1712202606',cheg:T(240),et:{fat:T(200),fim:T(180)},agKind:'antecipado',agData:AM,veic:'CARRETA',tipo:'car'};
 const B=await H.abrir({viewport:{width:1600,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(2500); await p.evaluate(()=>__T.go('bordo')); await H.dorme(6000);
 const s=await p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs); const x=s['agendamentos/p170766'], y=s['agendamentos/p999'];
 ok('Agendamento de amanhã do caminhão finalizado hoje: carregado, dia de hoje, antecipado', x.status==='carregado'&&x.aberto===false&&x.data===HJ&&x.carregadoDia===HJ&&(x.antecip||[]).some(a=>a.de===AM), JSON.stringify({st:x.status,ab:x.aberto,data:x.data,cd:x.carregadoDia,ant:x.antecip}));
 ok('Outro agendamento de amanhã (sem caminhão) continua agendado', y.status==='agendado'&&y.data===AM);
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
