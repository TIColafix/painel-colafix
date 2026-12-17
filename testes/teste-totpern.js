/* 17/12/2026 · "esse PDF não está batendo com a realidade, está puxando os caminhões que ficaram para amanhã": Totais do dia (diário e
   agendados) sem os caminhões em pernoite, com aviso. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T=m=>new Date(Date.now()-m*60000).toISOString();
 const gi=(c,q)=>({c,d:'ARGAMASSA '+c,q,ca:0,at:0,um:'SC',kg:q*20});
 const cg=(n,cli,c,q)=>({dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',peds:[{n,cli,it:[gi(c,q)]}]});
 D['cargasfocco/gerenciar']={lido:T(2),em:T(2),cargas:{'17120101':cg('171001','CLIENTE HOJE','AC0005',300),'17120102':cg('171002','CLIENTE PERNOITE','AC0009',500)}};
 const ag=(id,ped,carga,cli)=>D['agendamentos/'+id]={pedido:ped,carga,empresa:{cod:'1',nome:'COLAFIX'},cliente:cli,status:'agendado',aberto:true,data:HJ,hora:'09:00',itens:[],hist:[]};
 ag('a1','171001','17120101','CLIENTE HOJE'); ag('a2','171002','17120102','CLIENTE PERNOITE');
 D['bordo/e1']={dia:HJ,ord:1,placa:'AAA1A11',mot:'JOAO',cli:'CLIENTE HOJE',peds:['171001'],agIds:['a1'],cheg:T(120),et:{},agKind:'ag',agData:HJ,veic:'TRUCK',tipo:'carrega'};
 D['bordo/e2']={dia:HJ,ord:2,placa:'BBB2B22',mot:'PEDRO',cli:'CLIENTE PERNOITE',peds:['171002'],agIds:['a2'],cheg:T(100),et:{},agKind:'ag',agData:HJ,veic:'TRUCK',tipo:'carrega',pern:{em:T(10),por:'x'}};
 const B=await H.abrir({viewport:{width:1890,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(3000);
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1500);
 const tot=async aba=>{ await p.click('[data-act="bd-tvaba"][data-v="'+aba+'"]').catch(()=>{}); await H.dorme(700); await p.click('[data-act="bd-tot"]'); await H.dorme(900); const r=await p.evaluate(()=>{ const w=document.querySelector('.bd-tvit'); return {t:w.innerText.replace(/\s+/g,' '),cods:[...w.querySelectorAll('.bd-tvitt tbody tr td.b, .bd-tvitt tbody tr td:first-child')].map(x=>x.innerText.trim())}; }); await p.click('.bd-tvitc').catch(()=>{}); await H.dorme(400); return r; };
 let r=await tot('diario');
 ok('Diário: Totais sem o caminhão em pernoite (AC0009 fora, AC0005 dentro)', /AC0005/.test(r.t)&&!/AC0009/.test(r.t), r.t.slice(0,400));
 ok('Diário: aviso "1 caminhão ficou para amanhã (pernoite) e não entra nesta conta nem no PDF"', /1 caminhão ficou para amanhã \(pernoite\) e não entra nesta conta nem no PDF/.test(r.t), r.t.slice(0,400));
 r=await tot('agend');
 ok('Agendados (hoje): também sem a carga do caminhão em pernoite, com o aviso', /AC0005/.test(r.t)&&!/AC0009/.test(r.t)&&/ficou para amanhã/.test(r.t), r.t.slice(0,400));
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
