/* 16/12/2026 · "quando vou agendar fica difícil pois não sei quanto do material já está comprometido": o selo de estoque dos cartões e a janela
   de agendar descontam o que já está agendado (cargas confirmadas, não carregadas, sem o faturado). Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,400):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), AM=ymd(new Date(Date.now()+864e5)), T=m=>new Date(Date.now()-m*60000).toISOString();
 const gi=(c,q,es)=>({c,d:'ARGAMASSA '+c,q,ca:0,at:0,um:'SC',es});
 const cg=(n,cli,q,fat)=>({dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:fat||'Pendente',peds:[{n,cli,it:[gi('AC0005',q,500)]}]});
 D['cargasfocco/gerenciar']={lido:T(2),em:T(2),cargas:{'1612000001':cg('790001','CLIENTE CONFIRMADO HOJE',480),'1612000002':cg('790002','CLIENTE SEM DIA',96),'1612000003':cg('790003','CLIENTE AMANHA',96),'1612000004':cg('790004','CLIENTE FATURADO',300,'Faturada total')}};
 const it=(c,q)=>({cod:c,desc:'ARGAMASSA '+c,un:'SC',qtd:q,atend:0,canc:0,pend:q,valor:0});
 const ag=(id,ped,carga,cli,q,data,hora)=>D['agendamentos/'+id]={pedido:ped,carga,empresa:{cod:'9',nome:'FIXCOL'},cliente:cli,status:'agendado',aberto:true,data,hora,itens:[it('AC0005',q)],hist:[]};
 ag('a1','790001','1612000001','CLIENTE CONFIRMADO HOJE',480,HJ,'08:00'); ag('a3','790003','1612000003','CLIENTE AMANHA',96,AM,'09:00'); ag('a4','790004','1612000004','CLIENTE FATURADO',300,HJ,'07:00');
 const B=await H.abrir({viewport:{width:1800,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(3000);
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(2500);
 const card=t=>p.evaluate(t=>{ const c=[...document.querySelectorAll('.bd-cols .bd-cd')].find(x=>x.innerText.includes(t)); if(!c) return ''; const pi=[...c.querySelectorAll('.bd-pi')].find(y=>/estoque/i.test(y.innerText)); return c.innerText.replace(/\s+/g,' ')+' ##'+(pi?pi.title:''); },t);
 let c=await card('CLIENTE SEM DIA');
 ok('Carga sem dia (96, estoque 500, 480 já agendado) → "Sem estoque livre: AC0005"', /Sem estoque livre: AC0005/.test(c), c);
 ok('Sem dia: conta todas as confirmadas (hoje 480 + amanhã 96 = 576, 2 cargas) → livre 0, faltam 96; a faturada (300) não conta', /estoque 500, já agendado 576 \(2 cargas\) → livre 0 → faltam 96/.test(c), c);
 c=await card('CLIENTE CONFIRMADO HOJE'); ok('A primeira confirmada (hoje 08:00) continua "✓ Estoque ok" (só conta o que foi agendado antes dela)', /Estoque ok/.test(c), c);
 c=await card('CLIENTE AMANHA'); ok('A de amanhã já fica "Sem estoque livre" por causa da de hoje', /Sem estoque livre: AC0005/.test(c)&&/livre 20 → faltam 76/.test(c), c);
 await p.evaluate(()=>window.Painel.agAbrir('a3')); await H.dorme(1200);
 const jan=await p.evaluate(()=>{ const x=document.querySelector('.ag-estf'); return x?x.innerText.replace(/\s+/g,' '):''; });
 ok('Janela de agendar: tabela Esta carga 96 · Estoque 500 · Já agendado 480 (1 carga) · Livre 20 faltam 76', /Carga Estoque Já agendado Livre/.test(jan)&&/AC0005 Fixcol 96 sc 500 480 1 carga 20 faltam 76/.test(jan), jan);
 await p.screenshot({path:'/home/claude/shots/comprometido-janela.png'});
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
