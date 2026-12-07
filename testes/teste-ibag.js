/* 07/12/2026 · TV › Buscar item: na aba Agendados soma as cargas agendadas (hoje até 2 dias úteis), não os caminhões do pátio. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, now=new Date(), HJ=ymd(now), T0=new Date(Date.now()-60*60000).toISOString();
 const ut=[]; let x=new Date(now); while(ut.length<3){ x=new Date(x.getTime()+864e5); if(![0,6].includes(x.getDay())) ut.push(ymd(x)); } const [D1,D2,D3]=ut;
 const it=q=>[{cod:'AC0005',desc:'ARGAMASSA CINZA AC3 EMB PAPEL 20 KG',un:'SC',qtd:q,pend:q}];
 const ag=(id,o)=>{ D['agendamentos/'+id]=Object.assign({status:'agendado',aberto:true,hist:[],empresa:{cod:'1',nome:'COLAFIX'}},o); };
 ag('h1',{pedido:'146001',carga:'7122601',data:HJ,cliente:'LOJA HOJE',itens:it(300)});
 ag('h2',{pedido:'146002',carga:'8122601',data:HJ,cliente:'LOJA NO PATIO',itens:it(200)});
 ag('a1',{pedido:'170001',carga:'712202601',data:D1,cliente:'LOJA AMANHA',empresa:{cod:'9',nome:'FIXCOL'},itens:it(500)});
 ag('a2',{pedido:'170002',carga:'712202601',data:D1,cliente:'LOJA AMANHA 2',empresa:{cod:'9',nome:'FIXCOL'},itens:it(100)}); /* mesma carga: soma uma vez */
 ag('b1',{pedido:'170003',carga:'712202602',data:D2,cliente:'LOJA DEPOIS',empresa:{cod:'9',nome:'FIXCOL'},itens:it(50)});
 ag('z1',{pedido:'170004',carga:'712202603',data:D3,cliente:'LOJA FORA',itens:it(9999)}); /* fora da janela */
 ag('w1',{pedido:'146003',carga:'9122601',data:'',status:'aguardando',cliente:'ESPERANDO DATA',itens:it(7777)});
 const ent=(id,ord,o)=>{ D['bordo/'+id]=Object.assign({dia:HJ,ord,placa:'PLA'+ord+'A'+ord+ord,mot:'MOTORISTA '+ord,cli:'CLI '+ord,peds:[],carga:'',cheg:T0,et:{},agKind:'sem',agIds:[],veic:'truck',tipo:'carrega'},o); };
 ent('n1',1,{peds:['146002'],agIds:['h2'],agKind:'agendado',agData:HJ});
 ent('n2',2,{peds:['155555'],carga:'5555555'}); D['agendamentos/p9']={pedido:'155555',carga:'5555555',data:D3,status:'agendado',aberto:true,hist:[],cliente:'SO NO PATIO',empresa:{cod:'1',nome:'COLAFIX'},itens:it(4000)};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1920,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1200);
 const busca=async aba=>{ await p.click('[data-act="bd-tvaba"][data-v="'+aba+'"]'); await H.dorme(700); await p.click('[data-act="bd-ib"]'); await H.dorme(500); await p.fill('#bd-ib-q','AC0005'); await H.dorme(500);
   const r=await p.evaluate(()=>({k:document.querySelector('.bd-ibov .bd-tvitk').innerText,tot:(document.querySelector('.bd-ibtot b')||{}).innerText||'',sub:(document.querySelector('.bd-ibfoi')||{}).innerText||'',
     rows:[...document.querySelectorAll('.bd-ibtab tbody tr')].map(r=>r.innerText.replace(/\s+/g,' ').trim())})); await p.click('.bd-ibov .bd-tvitc'); await H.dorme(400); return r; };
 const A=await busca('agend');
 ok('Agendados: título "Cargas agendadas de hoje até …"', /^Cargas agendadas de hoje até/i.test(A.k), A.k);
 ok('Agendados: soma 300 + 200 + 600 (mesma carga uma vez) + 50 = 1.150 sc', /Agendado 1\.150 sc/.test(A.tot), A.tot+' | '+JSON.stringify(A.rows));
 ok('Agendados: 4 cargas, sem a de fora da janela, a esperando data e a só do pátio', A.rows.length===4&&!A.rows.some(r=>/LOJA FORA|ESPERANDO|SO NO PATIO/.test(r)), JSON.stringify(A.rows));
 ok('Agendados: por dia no topo (Hoje 500 · … 600 · … 50)', /^Hoje 500 · .+ 600 · .+ 50$/.test(A.sub), A.sub);
 ok('Agendados: a carga com caminhão mostra "Nº 1 · no pátio"; empresa Fixcol aparece', A.rows.some(r=>/LOJA NO PATIO .*Nº 1 · no pátio/.test(r))&&A.rows.some(r=>/712202601 Fixcol LOJA AMANHA/.test(r)), JSON.stringify(A.rows));
 const Dd=await busca('diario');
 ok('Diário: continua sendo "Cargas dos caminhões de hoje" (só os 2 caminhões)', /Cargas dos caminhões de hoje/.test(Dd.k)&&Dd.rows.length===2&&Dd.rows.some(r=>/MOTORISTA 2/.test(r)), JSON.stringify(Dd));
 ok('Sem erros', !er.length, er.join(' | '));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
