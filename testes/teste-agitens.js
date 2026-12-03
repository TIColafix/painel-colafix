/* 02/12/2026 · "Ver itens" no módulo Agendamentos (Agendados, Quadro, Do Focco, janela). Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T0=new Date().toISOString(), AM=ymd(new Date(Date.now()+864e5));
 D['agendamentos/a1']={pedido:'600001',carga:'1111111',empresa:{cod:'1',nome:'COLAFIX'},cliente:'CLIENTE UM',status:'agendado',aberto:true,data:HJ,itens:[{cod:'AC0001',desc:'ARGAMASSA AC1 20 KG',un:'SC',qtd:100,pend:100}],hist:[],criadoEm:T0};
 D['agendamentos/a2']={pedido:'600002',empresa:{cod:'9',nome:'FIXCOL'},cliente:'CLIENTE DOIS',status:'aguardando',aberto:true,data:'',itens:[{cod:'AC0003',desc:'ARGAMASSA AC3 20 KG',un:'SC',qtd:48,pend:48}],hist:[],criadoEm:T0};
 D['cargasfocco/gerenciar']={lido:T0,em:T0,cargas:{'312202302':{dia:AM,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[{n:'170362',cli:'TIJOLITO',it:[{c:'FX0009',d:'REJUNTE',um:'SC',q:40,at:0,sd:40,ca:0}]}]}}};
 D['config/agendamentos']=Object.assign({},D['config/agendamentos']||{},{pp:{AC0001:48,AC0003:48}});
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1600,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 const pop=()=>p.evaluate(()=>{ const x=document.querySelector('#bd-itov .bd-tvit'); return x?x.innerText.replace(/\s+/g,' '):''; });
 const fecha=async()=>{ await p.click('#bd-itov .bd-tvitc'); await H.dorme(300); };
 await p.evaluate(()=>{ window.__agend.aba='agendado'; __T.go('agendamentos'); }); await H.dorme(1500);
 await p.click('.ag-cc [data-act="ag-itens"]'); await H.dorme(500); let t=await pop();
 ok('Agendados: Ver itens abre a janela com paletes fechados e soltos', /1111111/.test(t)&&/AC0001/.test(t)&&/2 paletes fechados/.test(t)&&/4 sacos soltos/.test(t), t);
 await fecha(); ok('Fecha', !(await pop()));
 await p.evaluate(()=>{ window.__agend.aba='quadro'; __T.go('agendamentos'); }); await H.dorme(1500);
 await p.click('[data-act="ag-focit"]'); await H.dorme(500); t=await pop(); ok('Quadro: Ver itens da carga do Focco', /312202302/.test(t)&&/FX0009/.test(t)&&/Fixcol/.test(t), t); await fecha();
 await p.click('[data-act="ag-itens"][data-v="a2"]'); await H.dorme(500); t=await pop(); ok('Quadro: Ver itens de quem espera data', /AC0003/.test(t)&&/esperando data/.test(t), t); await fecha();
 const n=await p.evaluate(()=>document.querySelectorAll('.agq-c [data-act="ag-itens"]').length); ok('Quadro: agendados também têm Ver itens', n>=2, String(n));
 await p.evaluate(()=>{ window.__agend.aba='focco'; __T.go('agendamentos'); }); await H.dorme(1500);
 await p.click('.ag-fl [data-act="ag-focit"]'); await H.dorme(500); t=await pop(); ok('Do Focco: Ver itens', /FX0009/.test(t), t); await fecha();
 await p.evaluate(()=>Painel.agAbrir('a1')); await H.dorme(1200);
 const jb=await p.$('.ag-rs [data-act="ag-itens"]'); ok('Janela: Ver itens no resumo', !!jb);
 if(jb){ await jb.click(); await H.dorme(500); t=await pop(); ok('Janela: abre por cima', /AC0001/.test(t), t); await p.screenshot({path:'/tmp/agit-jan.png'}); await fecha(); }
 ok('Sem erros no console', !er.length, er.join(' | ')); await B.browser.close();
 const f=res.filter(r=>!r.ok).length; console.log('\n'+(res.length-f)+'/'+res.length+' passaram'); process.exit(f?1:0); })();
