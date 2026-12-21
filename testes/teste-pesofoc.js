/* 19/12/2026 · "só o peso": peso por unidade direto do Focco (coluna "Peso (kg)" de cada item no Gerenciar cargas, lida pelo robô),
   no lugar do peso pela descrição. Item sem "KG" na descrição (areia) passa a ter peso. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,350):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T=m=>new Date(Date.now()-m*60000).toISOString();
 D['cargasfocco/gerenciar']={lido:T(2),em:T(2),cargas:{
   '18122620':{dia:HJ,emp:'Empresa 9 - FIXCOL',sit:'Fechada',fat:'Pendente',peds:[{n:'170900',cli:'CLIENTE AREIA',it:[{c:'AR0001',d:'AREIA MEDIA ENSACADA',um:'SC',q:100,at:0,sd:100,ca:0,kg:4000}]}]},
   '18122621':{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',peds:[{n:'146990',cli:'CLIENTE AC',it:[{c:'AC0005',d:'ARGAMASSA AC3 EMB PAPEL 20 KG',um:'SC',q:10,at:0,sd:10,ca:0,kg:205}]}]}}};
 D['agendamentos/a1']={pedido:'170901',empresa:{cod:'9',nome:'FIXCOL'},cliente:'OUTRO CLIENTE AREIA',rep:'X',status:'agendado',aberto:true,data:HJ,hora:'07:00',itens:[{cod:'AR0001',desc:'AREIA MEDIA ENSACADA',un:'SC',qtd:50,pend:50}],hist:[]};
 D['agendamentos/a2']={pedido:'146991',empresa:{cod:'1',nome:'COLAFIX'},cliente:'OUTRO CLIENTE AC',rep:'X',status:'agendado',aberto:true,data:HJ,hora:'08:00',itens:[{cod:'AC0005',desc:'ARGAMASSA AC3 EMB PAPEL 20 KG',un:'SC',qtd:100,pend:100}],hist:[]};
 D['agendamentos/a3']={pedido:'146992',empresa:{cod:'1',nome:'COLAFIX'},cliente:'SEM FOCCO',rep:'X',status:'agendado',aberto:true,data:HJ,hora:'09:00',itens:[{cod:'AC0099',desc:'ARGAMASSA X EMB PAPEL 15 KG',un:'SC',qtd:100,pend:100}],hist:[]};
 const B=await H.abrir({viewport:{width:1890,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE+'?tv=bordo'); await H.entrar(p,'iasmyn','senha123'); await H.dorme(3500);
 await p.click('[data-act="bd-tvaba"][data-v="agend"]'); await H.dorme(1200);
 const ps=await p.evaluate(()=>[...document.querySelectorAll('.bd-tvtab tbody tr')].filter(r=>r.querySelector('.agpeso')).map(r=>r.innerText.replace(/\s+/g,' ').trim()));
 const de=n=>ps.find(x=>x.includes(n))||'';
 ok('Areia sem "KG" na descrição: 50 sc × 40 kg do Focco = 2 t (antes "—")', /\b2 t\b/i.test(de('OUTRO CLIENTE AREIA')), ps.join(' | '));
 ok('AC0005: vale o peso do Focco (20,5 kg/sc) e não o da descrição: 100 sc = 2,1 t (antes 2 t)', /2,1 t/i.test(de('OUTRO CLIENTE AC')), ps.join(' | '));
 ok('Item que o Focco não tem: continua pela descrição (100 × 15 kg = 1,5 t)', /1,5 t/i.test(de('SEM FOCCO')), ps.join(' | '));
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
