/* 17/12/2026 · "não puxou essa carga" / "mas não aparece" (agendamento escondido por solicitação cancelada): pesquisando o número de uma carga que não aparece no quadro, o painel diz por quê. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,350):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T=m=>new Date(Date.now()-m*60000).toISOString();
 const gi=(c,q)=>({c,d:'ARGAMASSA '+c,q,ca:0,at:0,um:'SC',kg:q*20});
 D['cargasfocco/gerenciar']={lido:T(2),em:T(2),cargas:{'1712202610':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[{n:'170729',cli:'BARCELOS',it:[gi('AC0005',96)]},{n:'170746',cli:'JHM',it:[gi('AC0003',48)]},{n:'170751',cli:'VESSEN',it:[gi('AC0001',48)]}]},
   '1612202603':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[{n:'170694',cli:'VITORIA COMERCIO',it:[gi('AC0005',96)]},{n:'170729',cli:'BARCELOS',it:[gi('AC0005',10)]}]},
   '1712202611':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[{n:'170800',cli:'LIVRE LTDA',it:[gi('AC0005',96)]}]}}};
 D['agendamentos/a1']={pedido:'170694',pedidos:['170694','170729'],carga:'1612202603',empresa:{cod:'9',nome:'FIXCOL'},cliente:'VITORIA COMERCIO',status:'agendado',aberto:true,data:HJ,hora:'09:00',itens:[],hist:[]};
 const AM=ymd(new Date(Date.now()+864e5));
 D['cargasfocco/gerenciar'].cargas['1712202612']={dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[{n:'170900',cli:'BARCELOS MATERIAIS',it:[gi('AC0005',96)]}]};
 D['agendamentos/a2']={pedido:'170900',pedidos:['170900'],carga:'1712202612',empresa:{cod:'9',nome:'FIXCOL'},cliente:'BARCELOS MATERIAIS',status:'agendado',aberto:true,data:AM,hora:'',itens:[],hist:[]};
 D['bordosol/sx']={peds:['170900'],cli:'BARCELOS MATERIAIS',repId:'r1',repNome:'Rep',st:'liberado',aberto:false,carregado:T(1200),origem:'painel',recebido:T(3000),lib:{dia:HJ,hora:'08:00',agId:'velho'},hist:[]}; /* parte do pedido 170900 saiu ontem noutra carga */
 const B=await H.abrir({viewport:{width:1800,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(3000);
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(2000);
 const why=()=>p.evaluate(()=>(document.getElementById('bd-sqwhy')||{}).textContent||'');
 await p.fill('#bd-sq','1712202611'); await H.dorme(400); ok('Carga livre aparece normal (sem aviso)', !(await why())&&await p.evaluate(()=>[...document.querySelectorAll('.bd-cdfoc')].some(c=>c.style.display!=='none')));
 await p.fill('#bd-sq','1712202610'); await H.dorme(400); let w=await why(); ok('Carga escondida porque um pedido já está noutro agendamento: diz qual pedido, cliente e carga', /pedido 170729 já está no agendamento de VITORIA COMERCIO \(carga 1612202603\)/.test(w), w);
 await p.fill('#bd-sq','1799999999'); await H.dorme(400); w=await why();
 ok('Carga que o robô não leu: diz que não está na última leitura', /não está na última leitura do robô/.test(w), w);
 await p.fill('#bd-sq','vitoria'); await H.dorme(400); ok('Pesquisa de texto não mostra o aviso', !(await why()));
 await p.fill('#bd-sq','1712202610'); await H.dorme(300); await p.screenshot({path:'/home/claude/shots/sq-porque.png'});
 await p.fill('#bd-sq','1712202612'); await H.dorme(500);
 ok('Agendamento novo de um pedido que já teve parte carregada (solicitação carregada) aparece em Carga confirmada', await p.evaluate(()=>[...document.querySelectorAll('.bd-col .bd-cd')].some(c=>c.style.display!=='none'&&/BARCELOS MATERIAIS/.test(c.innerText))), await p.evaluate(()=>(document.getElementById('bd-sqwhy')||{}).textContent||''));
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
