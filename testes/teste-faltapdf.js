/* 04/12/2026 · PDF do que falta carregar, por produto, com motorista e carga (aba Diário e aba Agendados). Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
const {execSync}=require('child_process');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T=m=>new Date(Date.now()-m*60000).toISOString();
 const gi=(c,q)=>({c,d:'ARGAMASSA CINZA '+c+' EMB PAPEL 20 KG',q,ca:0,at:0,um:'SC'});
 D['cargasfocco/gerenciar']={lido:T(2),em:T(2),cargas:{
   '0466666601':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[{n:'760001',cli:'CLIENTE ALFA',it:[gi('AC0005',480),gi('AC0001',96)]}]},
   '0466666602':{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',peds:[{n:'660002',cli:'CLIENTE BETA',it:[gi('AC0005',192)]}]}}};
 D['bordo/e1']={dia:HJ,ord:3,placa:'PDF1A11',mot:'JOSE TESTE',cli:'CLIENTE ALFA',peds:['760001'],cheg:T(60),et:{},agKind:'sem',veic:'carreta',tipo:'carrega'};
 D['bordo/e2']={dia:HJ,ord:5,placa:'PDF2B22',mot:'MARIA TESTE',cli:'CLIENTE BETA',peds:['660002'],cheg:T(40),et:{},agKind:'sem',veic:'truck',tipo:'carrega'};
 const it=(c,q)=>({cod:c,desc:'ARGAMASSA '+c,un:'SC',qtd:q,pend:q});
 D['agendamentos/s1']={pedido:'760009',carga:'0466666609',empresa:{cod:'9',nome:'FIXCOL'},cliente:'CLIENTE AGENDADO',status:'agendado',aberto:true,data:HJ,placa:'AGD9Z99',itens:[it('AC0003',240)],hist:[]};
 D['config/agendamentos']=Object.assign({},D['config/agendamentos']||{},{pp:{AC0001:48,AC0003:48,AC0005:96}});
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1700,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1200); await p.click('[data-act="bd-tvaba"][data-v="diario"]'); await H.dorme(600);
 await p.click('[data-act="bd-tot"]'); await H.dorme(600);
 ok('Botão "PDF do que falta carregar" nos Totais', await p.evaluate(()=>!!document.querySelector('[data-act="bd-faltapdf"]')&&document.querySelector('[data-act="bd-faltapdf"]').innerText==='PDF do que falta carregar'));
 let [dl]=await Promise.all([p.waitForEvent('download',{timeout:8000}).catch(()=>null),p.click('[data-act="bd-faltapdf"]')]);
 ok('Gera o PDF (aba Diário)', dl&&/^falta-carregar-\d{4}-\d\d-\d\d\.pdf$/.test(dl.suggestedFilename()), dl&&dl.suggestedFilename());
 let t=''; if(dl){ await dl.saveAs('/tmp/falta1.pdf'); try{ t=execSync('pdftotext -layout /tmp/falta1.pdf -').toString(); }catch(e){} }
 ok('PDF: AC0005 com os dois caminhões (motorista, placa, carga, cliente)', /AC0005[\s\S]*672 sc/.test(t)&&/3\s+JOSE TESTE\s+PDF1A11\s+466666601\s+Fixcol\s+CLIENTE ALFA\s+760001\s+480 sc/.test(t)&&/5\s+MARIA TESTE\s+PDF2B22\s+466666602\s+Colafix\s+CLIENTE BETA\s+660002\s+192 sc/.test(t), t.slice(0,900));
 await p.click('.bd-tvit .bd-tvitc'); await H.dorme(300);
 await p.click('[data-act="bd-tvaba"][data-v="agend"]'); await H.dorme(600); await p.click('[data-act="bd-tot"]'); await H.dorme(600);
 [dl]=await Promise.all([p.waitForEvent('download',{timeout:8000}).catch(()=>null),p.click('[data-act="bd-faltapdf"]')]);
 t=''; if(dl){ await dl.saveAs('/tmp/falta2.pdf'); try{ t=execSync('pdftotext -layout /tmp/falta2.pdf -').toString(); }catch(e){} }
 ok('PDF da aba Agendados: agendamento com placa, carga e cliente', /AC0003[\s\S]*AGD9Z99\s+466666609\s+Fixcol\s+CLIENTE AGENDADO/.test(t), t.slice(0,700));
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
