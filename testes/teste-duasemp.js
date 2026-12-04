/* 03/12/2026 (noite) · Carga com pedidos nas duas empresas puxa os itens das duas; Totais do dia por empresa (Fixcol / Colafix);
   agendamento de dia anterior que não veio aparece no Hoje da TV Agendados ("Ficou de …") até ser reagendado. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), ON=ymd(new Date(Date.now()-86400000)), T0=new Date(Date.now()-30*60000).toISOString();
 const gi=(c,q)=>({c,d:'ARGAMASSA '+c,q,ca:0,at:0,um:'SC'}), it=(c,q)=>({cod:c,desc:'ARGAMASSA '+c+' 20 KG',un:'SC',qtd:q,pend:q});
 D['cargasfocco/gerenciar']={lido:T0,em:T0,cargas:{'0312202312':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[{n:'170297',cli:'CLIENTE TESTE',it:[gi('AC0005',480)]}],
   outras:[{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',peds:[{n:'146624',cli:'CLIENTE TESTE',it:[gi('AC0005',432),gi('AC0001',96)]}]}]}}};
 D['bordo/k1']={dia:HJ,ord:23,placa:'AAA1A11',mot:'MOTORISTA TESTE',cli:'CLIENTE TESTE',peds:['170297','146624'],carga:'312202312',cheg:T0,et:{},agKind:'sem',veic:'truck',tipo:'carrega'};
 D['agendamentos/f1']={pedido:'800001',carga:'4444444',empresa:{cod:'9',nome:'FIXCOL'},cliente:'CLIENTE FX',status:'agendado',aberto:true,data:HJ,itens:[it('AC0003',480)],hist:[]};
 D['agendamentos/c1']={pedido:'800002',carga:'5555555',empresa:{cod:'1',nome:'COLAFIX'},cliente:'CLIENTE CF',status:'agendado',aberto:true,data:HJ,itens:[it('AC0003',432)],hist:[]};
 D['agendamentos/o1']={pedido:'800003',carga:'6666666',empresa:{cod:'1',nome:'COLAFIX'},cliente:'CLIENTE DE ONTEM',status:'agendado',aberto:true,data:ON,hora:'08:00',itens:[it('AC0001',48)],hist:[]};
 D['config/agendamentos']=Object.assign({},D['config/agendamentos']||{},{pp:{AC0001:48,AC0003:48,AC0005:96}});
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1920,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1200); await p.click('[data-act="bd-tvaba"][data-v="diario"]'); await H.dorme(800);
 await p.click('[data-act="bd-tvit"][data-v="k1"]'); await H.dorme(600);
 let t=await p.evaluate(()=>{ const x=document.querySelector('.bd-tvit'); return x?x.innerText.replace(/\s+/g,' '):''; });
 ok('Dois pedidos em duas empresas: puxa os itens das duas cargas', /170297/.test(t)&&/146624/.test(t)&&/AC0001/.test(t), t.slice(0,400));
 ok('Mostra o resumo de cada empresa (Fixcol 5 paletes, Colafix 6 paletes + 48 sc)', /Fixcol 5 paletes? fechados?/.test(t)&&/Colafix 6 paletes fechados \+ 48 sc soltos/.test(t), t.slice(0,400));
 await p.screenshot({path:'/tmp/duasemp-itens.png'});
 await p.click('.bd-tvit .bd-tvitc'); await H.dorme(300);
 await p.click('[data-act="bd-tvaba"][data-v="agend"]'); await H.dorme(600); /* 04/12: Totais dos agendados é na aba Agendados */
 await p.click('[data-act="bd-tot"]'); await H.dorme(700);
 t=await p.evaluate(()=>{ const x=document.querySelector('.bd-tvit'); return x?x.innerText.replace(/\s+/g,' '):''; });
 const th=await p.evaluate(()=>[...document.querySelectorAll('.bd-tvit th')].map(x=>x.innerText));
 ok('Totais do dia: coluna por empresa', th.includes('Fixcol')&&th.includes('Colafix'), th.join('|'));
 const ac3=await p.evaluate(()=>{ const r=[...document.querySelectorAll('.bd-tvit tbody tr')].find(x=>/AC0003/.test(x.innerText)); return r?[...r.children].map(c=>c.innerText.replace(/\s+/g,' ')):[]; });
 ok('AC3: 10 paletes na Fixcol e 9 na Colafix', ac3.some(x=>/^10 pal/.test(x))&&ac3.some(x=>/^9 pal/.test(x)), JSON.stringify(ac3));
 ok('Agendamento de ontem que não veio entra no que falta, com aviso', /AC0001/.test(t)&&/de dias anteriores que não veio/.test(t), t.slice(0,300));
 await p.screenshot({path:'/tmp/duasemp-totais.png'});
 await p.click('.bd-tvit .bd-tvitc'); await H.dorme(300);
 await H.dorme(300);
 t=await p.evaluate(()=>document.body.innerText.replace(/\s+/g,' '));
 ok('TV Agendados: "Ficou de …" no Hoje e "1 ficou de antes" na faixa do Hoje', /CLIENTE DE ONTEM/.test(t)&&/Ficou de .* reagendar/.test(t)&&/1 ficou de antes \(reagendar\)/.test(t), t.slice(t.indexOf("Agendados hoje"),t.indexOf("Agendados hoje")+700));
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
