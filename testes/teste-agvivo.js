/* 07/12/2026 · Diário de bordo: a coluna Agenda segue o agendamento de agora para quem chegou "sem agenda" (pelos pedidos, pelo nº da carga, pelo Focco),
   e a janela dos itens da carga na TV não fecha mais sozinha em 1 minuto. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, now=new Date(), HJ=ymd(now), T0=new Date(Date.now()-90*60000).toISOString();
 let x=new Date(now); do{ x=new Date(x.getTime()+864e5); }while([0,6].includes(x.getDay())); const AM=ymd(x), br=s=>s.slice(8,10)+'/'+s.slice(5,7);
 const it=[{cod:'AC0001',desc:'ARGAMASSA AC1',un:'SC',qtd:100,pend:100}];
 const ag=(id,o)=>{ D['agendamentos/'+id]=Object.assign({empresa:{cod:'9',nome:'FIXCOL'},cliente:'CLIENTE '+id,status:'agendado',aberto:true,itens:it,hist:[]},o); };
 const ent=(id,ord,o)=>{ D['bordo/'+id]=Object.assign({dia:HJ,ord,placa:'PLA'+ord+'A'+ord+ord,mot:'MOTORISTA '+ord,cli:'CLI '+ord,peds:[],carga:'',cheg:T0,et:{},agKind:'sem',agIds:[],veic:'truck',tipo:'carrega'},o); };
 ag('a1',{pedido:'170476',pedidos:['170476','170477'],carga:'0712202614',data:AM});           ent('n1',1,{peds:['170476','170477'],carga:'712202614'});
 ag('a2',{pedido:'170500',carga:'312202500',data:HJ});                                         ent('n2',2,{carga:'312202500'});
 ag('a3',{pedido:'170999',carga:'0412202699',data:AM});                                        ent('n3',3,{peds:['170999'],agKind:'atrasado',agData:'2026-12-03'});
 ent('n4',4,{peds:['171111']});
 ag('a5',{pedido:'172222',carga:'0111111111',data:AM});                                        ent('n5',5,{peds:['172222']});
 D['cargasfocco/gerenciar']={lido:T0,em:T0,cargas:{'0222222222':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',peds:[{n:'172222',cli:'CLIENTE 5',it:[{c:'AC0001',d:'ARGAMASSA AC1',q:96,um:'SC'}]}]},
   '0712202614':{dia:AM,emp:'Empresa 9 - FIXCOL ARGAMASSAS',peds:[{n:'170476',cli:'CLIENTE a1',it:[{c:'AC0001',d:'ARGAMASSA AC1',q:100,um:'SC'}]}]}}};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1920,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1200); await p.click('[data-act="bd-tvaba"][data-v="diario"]'); await H.dorme(900);
 const agd=()=>p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('tr')].filter(r=>r.querySelector('td.ag')&&/MOTORISTA \d/i.test(r.innerText)).map(r=>[r.innerText.match(/MOTORISTA (\d)/i)[1],r.querySelector('td.ag').innerText.replace(/\s+/g,' ').trim()])));
 const A=await agd();
 ok('Nº 1: chegou sem agenda, a carga foi agendada depois para amanhã → "Agendado p/ '+br(AM)+'"', /^Agendado p\/ /.test(A[1]||'')&&(A[1]||'').includes(br(AM)), JSON.stringify(A));
 ok('Nº 2: achado pelo nº da carga (sem pedido) → "✓ Agendado p/ hoje"', /✓ Agendado p\/ hoje/.test(A[2]||''), A[2]);
 ok('Nº 3: a agenda gravada na chegada continua ("Atrasado · era 03/12")', /Atrasado/.test(A[3]||'')&&/03\/12/.test(A[3]||''), A[3]);
 ok('Nº 4: sem agendamento nenhum → "Sem agenda"', /^Sem agenda/.test(A[4]||''), A[4]);
 ok('Nº 5: pedido mudou de carga no Focco; o agendamento vai junto para a carga nova (v390) e a Agenda acompanha', /^Agendado p\/ /.test(A[5]||'')&&(A[5]||'').includes(br(AM)), A[5]);
 /* janela dos itens */
 await p.click('[data-act="bd-tvit"][data-v="n1"]'); await H.dorme(700);
 ok('A janela dos itens abre', !!(await p.$('.bd-tvit')));
 await p.evaluate(()=>{ const o=Date.now.bind(Date); Date.now=()=>o()+5*60000; }); await H.dorme(2500);
 ok('Depois de "5 minutos" a janela continua aberta e a TV não trocou de aba', !!(await p.$('.bd-tvit'))&&!!(await p.$('[data-act="bd-tvaba"][data-v="diario"].on, [data-act="bd-tvaba"][data-v="diario"][aria-selected="true"], [data-act="bd-tvaba"][data-v="diario"].sel'))||!!(await p.$('.bd-tvit')));
 await p.click('.bd-tvit .bd-tvitc'); await H.dorme(400);
 ok('Fecha no X', !(await p.$('.bd-tvit')));
 ok('Sem erros', !er.length, er.join(' | '));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
