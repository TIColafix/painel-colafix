/* 04/12/2026 · Janela da carga: empresa no título e, para a Fixcol, o estoque da Colafix embaixo ("· transferir" quando cobre);
   Buscar item: "Esperando faturado" / "Faturado · falta carregar". Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T=m=>new Date(Date.now()-m*60000).toISOString();
 const gi=(c,q,es)=>({c,d:'ARGAMASSA '+c,q,ca:0,at:0,um:'SC',es});
 D['cargasfocco/gerenciar']={lido:T(2),em:T(2),cargas:{'0412202611':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[{n:'170413',cli:'JR TESTE',it:[gi('AC0001',480,0),gi('AC0005',960,660)]}]},
   '04122699':{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',peds:[{n:'146999',cli:'COLAFIX TESTE',it:[gi('AC0005',96,2200),gi('AC0001',10,100)]}]}}};
 D['bordo/e1']={dia:HJ,ord:5,placa:'QII7A21',mot:'VICTOR TESTE',cli:'JR TESTE',peds:['170413'],cheg:T(300),et:{mix:T(200)},agKind:'sem',veic:'carreta',tipo:'carrega'};
 D['bordo/e2']={dia:HJ,ord:6,placa:'COL6F66',mot:'COLAFIX MOT',cli:'COLAFIX TESTE',peds:['146999'],cheg:T(100),et:{mix:T(80),fat:T(60)},agKind:'sem',veic:'truck',tipo:'carrega'};
 D['config/agendamentos']=Object.assign({},D['config/agendamentos']||{},{pp:{AC0001:96,AC0005:96}});
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1700,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1200); await p.click('[data-act="bd-tvaba"][data-v="diario"]'); await H.dorme(700);
 await p.click('[data-act="bd-tvit"][data-v="e1"]'); await H.dorme(600);
 const h=await p.evaluate(()=>document.querySelector('.bd-tvith').innerText.replace(/\s+/g,' '));
 ok('Título da janela mostra a empresa da carga (Fixcol)', /412202611 Fixcol/.test(h), h);
 const lin=c=>p.evaluate(c=>{ const r=[...document.querySelectorAll('.bd-tvit tbody tr')].find(x=>x.innerText.includes(c)); return r?r.innerText.replace(/\s+/g,' '):''; },c);
 let l=await lin('AC0005'); ok('Fixcol AC0005: estoque 660 −300 e embaixo Colafix 2.200 · transferir', /660 −300 Colafix 2\.200 · transferir/.test(l), l);
 l=await lin('AC0001'); ok('Fixcol AC0001: Colafix 100 não cobre os 480 (sem "transferir")', /0 −480 Colafix 100/.test(l)&&!/transferir/.test(l), l);
 await p.screenshot({path:'/tmp/estoutra.png'});
 await p.click('.bd-tvit .bd-tvitc'); await H.dorme(300);
 await p.click('[data-act="bd-ib"]'); await H.dorme(400); await p.keyboard.type('ac0005'); await H.dorme(700);
 const ib=await p.evaluate(()=>[...document.querySelectorAll('.bd-ibtab tbody tr')].map(r=>r.innerText.replace(/\s+/g,' ')).join(' | '));
 ok('Buscar item: "Esperando faturado" e "Faturado · falta carregar"', /VICTOR TESTE.*Esperando faturado/.test(ib)&&/COLAFIX MOT.*Faturado · falta carregar/.test(ib), ib);
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
