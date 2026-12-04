/* 04/12/2026 · Pedido que mudou de carga no Focco: o diário mostra só a carga atual do Focco, não as antigas dos agendamentos. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T=m=>new Date(Date.now()-m*60000).toISOString();
 const gi=(c,q)=>({c,d:'ARGAMASSA '+c,q,ca:0,at:0,um:'SC'});
 D['cargasfocco/gerenciar']={lido:T(2),em:T(2),cargas:{'0412202607':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[{n:'170413',cli:'JR TESTE',it:[gi('AC0001',240)]},{n:'170414',cli:'JR TESTE',it:[gi('AC0005',480)]}]},
   '0499999907':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[{n:'170500',cli:'OUTRO TESTE',it:[gi('AC0003',48)]}]}}};
 const it=(c,q)=>({cod:c,desc:'ARGAMASSA '+c,un:'SC',qtd:q,pend:q});
 D['agendamentos/a1']={pedido:'170413',carga:'0412202611',empresa:{cod:'9',nome:'FIXCOL'},cliente:'JR TESTE',status:'agendado',aberto:true,data:HJ,itens:[it('AC0001',240)],hist:[]};
 D['agendamentos/a2']={pedido:'170414',carga:'312202305',empresa:{cod:'9',nome:'FIXCOL'},cliente:'JR TESTE',status:'agendado',aberto:true,data:HJ,itens:[it('AC0005',480)],hist:[]};
 D['agendamentos/a3']={pedido:'170500',carga:'0499999907',empresa:{cod:'9',nome:'FIXCOL'},cliente:'OUTRO TESTE',status:'agendado',aberto:true,data:HJ,itens:[it('AC0003',48)],hist:[]};
 D['bordo/e1']={dia:HJ,ord:5,placa:'QII7A21',mot:'VICTOR TESTE',cli:'JR TESTE',peds:['170413','170414'],agIds:['a1','a2'],cheg:T(300),et:{},agKind:'agendado',agData:HJ,veic:'carreta',tipo:'carrega'};
 D['bordo/e2']={dia:HJ,ord:6,placa:'OUT6F66',mot:'OUTRO MOT',cli:'OUTRO TESTE',peds:['170500'],agIds:['a3'],cheg:T(30),et:{},agKind:'agendado',agData:HJ,veic:'truck',tipo:'carrega'};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1800,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1200); await p.click('[data-act="bd-tvaba"][data-v="diario"]'); await H.dorme(800);
 const cel=pl=>p.evaluate(pl=>{ const r=[...document.querySelectorAll('.bd-tvtab tbody tr')].find(x=>x.innerText.includes(pl)); const c=r&&r.querySelector('td.cg'); return c?c.innerText.replace(/\s+/g,' '):''; },pl);
 const c1=await cel('QII7A21'); ok('Pedidos mudaram de carga: mostra só a carga atual do Focco (412202607)', /^412202607/.test(c1)&&!/412202611|312202305|\+/.test(c1), c1);
 const c2=await cel('OUT6F66'); ok('Agendamento com a carga certa continua igual', /^499999907/.test(c2), c2);
 await p.click('[data-act="bd-tvit"][data-v="e1"]'); await H.dorme(600);
 const t=await p.evaluate(()=>{ const x=document.querySelector('.bd-tvit'); return x?x.innerText.replace(/\s+/g,' '):''; });
 ok('Janela da carga traz os itens da carga atual (AC0001 e AC0005)', /412202607/.test(t)&&/AC0001/.test(t)&&/AC0005/.test(t), t.slice(0,300));
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
