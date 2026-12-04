/* 03/12/2026 (noite) · Quadro de agendamentos mais útil: "Agendado por <nome>", data da carga no Focco (avisa quando é diferente do dia agendado),
   pedidos compactos (+N). Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), AM=ymd(new Date(Date.now()+86400000)), ON=ymd(new Date(Date.now()-3*86400000)), t=new Date().toISOString();
 const gi=c=>({c,d:'ARGAMASSA '+c,q:96,ca:0,at:0,um:'SC'});
 D['cargasfocco/gerenciar']={lido:t,em:t,cargas:{
   '02122777':{dia:AM,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',peds:[{n:'500777',cli:'CLIENTE DIRETO',it:[gi('AC0001')]}]},
   '0399001':{dia:ON,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',peds:[{n:'600001',cli:'CLIENTE ATRASADO',it:[gi('AC0002')]}]},
   '0399002':{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',peds:[{n:'700001',cli:'CLIENTE SEIS',it:[gi('AC0003')]},{n:'700002',cli:'CLIENTE SEIS',it:[gi('AC0003')]}]}}};
 D['agendamentos/direto1']={pedido:'500777',carga:'02122777',empresa:{cod:'1',nome:'COLAFIX'},cliente:'CLIENTE DIRETO',status:'agendado',aberto:true,data:HJ,hora:'09:00',
   itens:[{cod:'AC0001',desc:'AC1',un:'SC',qtd:96}],hist:[{em:t,por:'Ana Teste',t:'Agendado para hoje'}],criadoEm:t};
 D['bordosol/s6']={peds:['700001','700002','700003','700004','700005','700006'],cli:'CLIENTE SEIS',repId:'r1',repNome:'Rep Teste',st:'liberado',aberto:true,origem:'painel',recebido:t,
   lib:{dia:AM,hora:'08:00',em:t,por:'Bruno Teste',noPrazo:true},quer:{dia:AM},hist:[]};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1900,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(2500);
 const tx=await p.evaluate(()=>[...document.querySelectorAll('.bd-cols .bd-cd')].map(c=>({cls:c.className,t:c.innerText.replace(/\s+/g,' '),warn:[...c.querySelectorAll('.bd-pi.warn,.bd-pi.crit')].map(x=>x.innerText)})));
 const dir=tx.find(c=>/CLIENTE DIRETO/.test(c.t)), seis=tx.find(c=>/CLIENTE SEIS/.test(c.t)&&!/bd-cdfoc/.test(c.cls)), atr=tx.find(c=>/CLIENTE ATRASADO/.test(c.t));
 ok('Agendamento direto mostra quem agendou', dir&&/Agendado por Ana Teste/.test(dir.t), dir&&dir.t);
 ok('Agendamento direto mostra a data do Focco e avisa que é diferente do dia agendado', dir&&/Focco .*≠ agendado/.test(dir.t)&&dir.warn.some(w=>/Focco/.test(w)), dir&&JSON.stringify(dir.warn));
 ok('Solicitação confirmada mostra quem agendou', seis&&/Agendado por Bruno Teste/.test(seis.t), seis&&seis.t);
 ok('Solicitação mostra a data do Focco (dia diferente do agendado avisa)', seis&&/Focco /.test(seis.t), seis&&seis.t);
 ok('6 pedidos viram 3 + "+3"', seis&&/700001 · 700002 · 700003 \+3/.test(seis.t)&&!/700006/.test(seis.t), seis&&seis.t);
 ok('Carga do Focco com data passada fica vermelha ("já passou")', atr&&/Focco .*já passou/.test(atr.t), atr&&atr.t);
 await p.screenshot({path:'/tmp/agquemfoc.png'});
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
