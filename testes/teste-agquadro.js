/* 03/12/2026 · Agendamentos num quadro só: coluna "Do Focco, sem agendamento" (a mesma carga nas 2 empresas num cartão só, com Agendar),
   agendamento feito direto aparece em Carga confirmada; menu com Agendamentos e Calendário. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), t=new Date().toISOString();
 const gi=c=>({c,d:'ARGAMASSA '+c,q:96,ca:0,at:0,um:'SC'});
 D['cargasfocco/gerenciar']={lido:t,em:t,cargas:{'0312202312':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[{n:'170297',cli:'POLETTO DE ANDRADE',it:[gi('FX0001')]}],outras:[{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',peds:[{n:'146624',cli:'FIXCOL INDUSTRIA',it:[gi('AC0005')]}]}]}}};
 D['agendamentos/direto1']={pedido:'500777',carga:'2122777',empresa:{cod:'1',nome:'COLAFIX'},cliente:'CLIENTE DIRETO',status:'agendado',aberto:true,data:HJ,hora:'09:00',itens:[{cod:'AC0001',desc:'AC1',un:'SC',qtd:96,pend:96}],hist:[]};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1900,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(2500);
 const lat=await p.evaluate(()=>[...document.querySelectorAll('.ag-lat [data-go]')].map(b=>b.innerText.trim()+':'+b.dataset.go));
 ok('Menu do módulo: Agendamentos (o quadro) e Calendário', lat.join()==='Agendamentos:agsol,Calendário:agcal', lat.join());
 const cols=await p.evaluate(()=>[...document.querySelectorAll('.bd-col h2')].map(h=>h.innerText));
 ok('5 colunas, a 1ª é "Do Focco, sem agendamento"', cols.length===5&&cols[0]==='Do Focco, sem agendamento', cols.join(' | '));
 const fc=await p.evaluate(()=>{ const c=document.querySelector('.bd-col.focco .bd-cdfoc'); return c?{t:c.innerText.replace(/\s+/g,' '),bt:c.querySelectorAll('[data-act="bd-focag"]').length}:null; });
 ok('Carga 312202312 das duas empresas num cartão só, com os 2 pedidos e um Agendar por empresa', fc&&/Carga 312202312/.test(fc.t)&&/170297/.test(fc.t)&&/146624/.test(fc.t)&&/Fixcol \+ Colafix|Colafix \+ Fixcol/i.test(fc.t)&&fc.bt===2, JSON.stringify(fc));
 const cf=await p.evaluate(()=>{ const c=[...document.querySelectorAll('.bd-col.liberado .bd-cdag')].map(x=>x.innerText.replace(/\s+/g,' ')); return c; });
 ok('Agendamento feito direto aparece em Carga confirmada', cf.some(x=>/CLIENTE DIRETO/.test(x)&&/500777/.test(x)&&/Carga 2122777/.test(x)), JSON.stringify(cf));
 await p.click('.bd-col.focco [data-act="bd-focag"]'); await H.dorme(900);
 ok('Agendar abre a janela do agendamento ali mesmo', await p.evaluate(()=>!!document.querySelector('dialog[open], .ag-jan, .modal.open')), await p.evaluate(()=>[...document.querySelectorAll('dialog')].map(x=>x.open).join()));
 await p.keyboard.press('Escape'); await H.dorme(400);
 await p.fill('#bd-sq','poletto'); await H.dorme(300);
 ok('Pesquisa também filtra a coluna do Focco', await p.evaluate(()=>{ const c=document.querySelector('.bd-col.focco .bd-cdfoc'); return c&&c.style.display!=='none'; })&&await p.evaluate(()=>[...document.querySelectorAll('.bd-col.liberado .bd-cdag')].every(x=>x.style.display==='none')));
 await p.screenshot({path:'/tmp/agquadro.png'});
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
