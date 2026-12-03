/* 02/12/2026 · filtros (dia, empresa) valem no Do Focco. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), AM=ymd(new Date(Date.now()+864e5)), T0=new Date().toISOString();
 const it=[{c:'AC0001',d:'ARG',um:'SC',q:96,at:0,sd:96,ca:0}];
 D['cargasfocco/gerenciar']={lido:T0,em:T0,cargas:{'1111111':{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',peds:[{n:'700001',cli:'CLIENTE HOJE',it}]},
   '222222222':{dia:AM,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[{n:'700002',cli:'CLIENTE AMANHA FIXCOL',it}]},
   '3333333':{dia:AM,emp:'Empresa 1 - COLAFIX',sit:'Aberta',fat:'Pendente',peds:[{n:'700003',cli:'CLIENTE AMANHA COLAFIX',it}]}}};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1500,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>{ window.__agend.aba='focco'; __T.go('agendamentos'); }); await H.dorme(1500);
 const cs=()=>p.evaluate(()=>[...document.querySelectorAll('.ag-fl2')].map(x=>x.querySelector('.ag-fl2t b').innerText));
 let c=await cs(); ok('Sem filtro: as 3 cargas', c.length===3, c.join(','));
 await p.selectOption('#ag-per','amanha'); await H.dorme(800); c=await cs(); ok('Amanhã: só as 2 de amanhã', c.length===2&&!c.includes('Carga 1111111'), c.join(','));
 const t=await p.evaluate(()=>document.querySelector('.ag-dm2').innerText); ok('Mostra "2 de 3 cargas"', /2 de 3 cargas/.test(t), t);
 const eo=await p.evaluate(()=>[...document.querySelectorAll('#ag-emp option')].map(o=>o.value)); const fx=eo.find(v=>/Fixcol/i.test(v));
 if(fx){ await p.selectOption('#ag-emp',fx); await H.dorme(800); c=await cs(); ok('Amanhã + Fixcol: só a Fixcol', c.length===1&&c[0]==='Carga 222222222', c.join(',')); } else ok('Tem a opção Fixcol no filtro de empresa', false, eo.join('|'));
 await p.selectOption('#ag-per','hoje'); await H.dorme(800); /* hoje + Fixcol = nada */ const t2=await p.evaluate(()=>document.querySelector('#ag-corpo').innerText); ok('Sem resultado: avisa e oferece limpar', /Nenhuma carga do Focco com esses filtros/.test(t2), t2.slice(0,200));
 await p.click('#ag-corpo [data-act="ag-limpar"]'); await H.dorme(800); c=await cs(); ok('Limpar filtros volta as 3', c.length===3, c.join(','));
 ok('Sem erros no console', !er.length, er.join(' | ')); await B.browser.close();
 const f=res.filter(r=>!r.ok).length; console.log('\n'+(res.length-f)+'/'+res.length+' passaram'); process.exit(f?1:0); })();
