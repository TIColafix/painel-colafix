/* 04/12/2026 · Totais do dia por aba: no Diário de bordo só os caminhões da lista; no Agendados só os agendados. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T=m=>new Date(Date.now()-m*60000).toISOString();
 const gi=(c,q)=>({c,d:'ARGAMASSA '+c,q,ca:0,at:0,um:'SC'}), it=(c,q)=>({cod:c,desc:'ARGAMASSA '+c,un:'SC',qtd:q,pend:q});
 D['cargasfocco/gerenciar']={lido:T(5),em:T(5),cargas:{'0311111111':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[{n:'700001',cli:'CLIENTE PATIO',it:[gi('AC0005',480)]}]},
   '0322222222':{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',peds:[{n:'700002',cli:'CLIENTE CARREGADO',it:[gi('AC0001',96)]}]}}};
 D['bordo/p1']={dia:HJ,ord:1,placa:'PAT1A11',mot:'NO PATIO',cli:'CLIENTE PATIO',peds:['700001'],cheg:T(60),et:{},agKind:'sem',veic:'truck',tipo:'carrega'};
 D['bordo/p2']={dia:HJ,ord:2,placa:'PAT2B22',mot:'JA CARREGOU',cli:'CLIENTE CARREGADO',peds:['700002'],cheg:T(90),et:{mix:T(80),fat:T(70),carr:T(20)},agKind:'sem',veic:'truck',tipo:'carrega'};
 D['bordo/p3']={dia:HJ,ord:3,placa:'PAT3C33',mot:'DESCARGA',cli:'',peds:[],cheg:T(30),et:{},agKind:'sem',veic:'carreta',tipo:'desc'};
 D['agendamentos/s1']={pedido:'800009',carga:'9999999',empresa:{cod:'1',nome:'COLAFIX'},cliente:'SO AGENDADO',status:'agendado',aberto:true,data:HJ,itens:[it('AC0003',960)],hist:[]};
 D['config/agendamentos']=Object.assign({},D['config/agendamentos']||{},{pp:{AC0001:48,AC0003:48,AC0005:96}});
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1600,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 const pop=()=>p.evaluate(()=>{ const x=document.querySelector('.bd-tvit[aria-label="Totais do dia"]'); return x?x.innerText.replace(/\s+/g,' '):''; });
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1200); await p.click('[data-act="bd-tvaba"][data-v="diario"]'); await H.dorme(600);
 await p.click('[data-act="bd-tot"]'); await H.dorme(600); let t=await pop();
 ok('Aba Diário: título fala dos caminhões do diário e não mostra os dias', /Totais dos caminhões do diário · 2 caminhões/.test(t)&&!/segunda|terça|quarta|quinta|sexta/i.test(t.split('Falta carregar')[0].replace(/Totais dos caminh.*?Fechar/,'')), t.slice(0,250));
 ok('Falta carregar: só o caminhão no pátio (AC0005), sem o agendado (AC0003) e sem a descarga', /AC0005/.test(t)&&!/AC0003/.test(t)&&!/AC0001/.test(t), t.slice(0,400));
 await p.click('[data-act="bd-totver"][data-v="foi"]'); await H.dorme(500); t=await pop();
 ok('Já carregou: o caminhão que carregou (AC0001)', /AC0001/.test(t)&&!/AC0005/.test(t), t.slice(0,300));
 await p.click('.bd-tvit .bd-tvitc'); await H.dorme(300);
 await p.click('[data-act="bd-tvaba"][data-v="agend"]'); await H.dorme(600); await p.click('[data-act="bd-tot"]'); await H.dorme(600); t=await pop();
 ok('Aba Agendados: soma os agendados (AC0003)', /Totais do dia · 1 carga agendada/.test(t)&&/AC0003/.test(t)&&!/AC0005/.test(t), t.slice(0,300));
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
