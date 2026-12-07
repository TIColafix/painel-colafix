/* 07/12/2026 · Análise PCP › Produzir · "Agendado × pronto" (js/97): agendado de hoje até 5 dias úteis × estoque da base × ordens programadas. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=H.seed(); const D=d.docs; const now=new Date(), loc=x=>new Date(x.getTime()-x.getTimezoneOffset()*6e4).toISOString().slice(0,10), t=now.toISOString();
 const hj=loc(now), cp=hj.slice(0,7); const ds=[hj]; let x=new Date(now); while(ds.length<6){ x=new Date(x.getTime()+864e5); if(![0,6].includes(x.getDay())) ds.push(loc(x)); }
 const ontem=loc(new Date(now.getTime()-864e5));
 Object.keys(D).filter(k=>k.startsWith('ordens/')||k.startsWith('agendamentos/')).forEach(k=>delete D[k]);
 const IT={AC0005:{d:'ARGAMASSA CINZA AC3 EMB PAPEL 20 KG',a3:5851,seg:500},AC0009:{d:'ARGAMASSA CINZA PIC EMB PAPEL 20 KG',a3:767,seg:100},AC0019:{d:'ARGAMASSA CINZA AC3 QUERO QUERO EMB PAPEL 20 KG',a3:1055,seg:100},
   AC0002:{d:'ARGAMASSA CINZA AC1 EMB PLASTICA 20 KG',a3:29,seg:10},RJ0001:{d:'REJUNTE FLEX CINZA 5KG',a3:900,seg:100}};
 const l={}; for(const c in IT) l[c]=Object.assign({sal:1,a30:0,ln:['Linha 1']},IT[c]);
 D['pcpbase/itens']={l,atual:{SALDO:t},em:t}; D['pcpbase/meta']={em:t,hist:[]}; D['pcpbase/perfil']={atual:t,l:[]};
 D['pcpbase/vendas']={mensal:{AC0005:{[cp]:[1000,1000]},AC0009:{[cp]:[500,500]},AC0019:{[cp]:[500,500]},AC0002:{[cp]:[100,100]},RJ0001:{[cp]:[100,100]}}};
 D['pcpbase/prev']={mes:{[cp]:{AC0005:4000,AC0009:2000,AC0019:2000,AC0002:400,RJ0001:400}},est:{[cp]:{AC0005:5000,AC0009:700,AC0019:1000,AC0002:30,RJ0001:900}}};
 const o=(n,c,data,tot)=>({num:n,produto:c+' - '+IT[c].d,linha:'Linha 1',data,turno:'Dia todo',total:tot,status:'aberta',criadaEm:t});
 D['ordens/7009']=o('7009','AC0009',hj,1000); D['ordens/7019']=o('7019','AC0019',ds[1],1500);
 const it=(c,q)=>({cod:c,desc:'ARGAMASSA '+c,un:'SC',qtd:q,pend:q});
 const ag=(id,data,its,st)=>{ D['agendamentos/'+id]={pedido:id,carga:'0'+id,empresa:{cod:'1',nome:'COLAFIX'},cliente:'CLIENTE '+id,status:st||'agendado',aberto:true,data,itens:its,hist:[]}; };
 ag('171001',hj,[it('AC0005',2000)]); ag('171002',ontem,[it('AC0005',100)]); ag('171003',ds[2],[it('AC0009',1500)]); ag('171004',ds[1],[it('AC0019',2000)]);
 ag('171005',ds[3],[it('AC0002',500),it('XX9999',10)]); ag('171006','',[it('RJ0001',5000)],'aguardando'); ag('171007',loc(new Date(now.getTime()+20*864e5)),[it('RJ0001',5000)]);
 const B=await H.abrir({viewport:{width:1440,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('anlest')); await H.dorme(1800);
 const dp=await p.evaluate(()=>Painel.agendadoPronto.dias());
 ok('Janela: hoje e mais 5 dias úteis', JSON.stringify(dp)===JSON.stringify(ds), JSON.stringify(dp)+' × '+JSON.stringify(ds));
 const I=c=>p.evaluate(c=>{ const a=Painel.agendadoPronto.item(c); return a&&{st:a.st,furo:a.furo,totD:a.totD,txt:a.txt}; },c);
 const a5=await I('AC0005'), a9=await I('AC0009'), a19=await I('AC0019'), a2=await I('AC0002'), rj=await I('RJ0001');
 ok('AC0005: agendado de hoje + atrasado de ontem (2.100) e o estoque cobre', a5&&a5.st==='ok'&&a5.totD===2100, JSON.stringify(a5));
 ok('AC0009: a ordem 7009 termina hoje, antes da carga → chega a tempo', a9&&a9.st==='ordem'&&/7009/.test(a9.txt), JSON.stringify(a9));
 ok('AC0019: a ordem 7019 termina no dia da carga → ordem depois da carga', a19&&a19.st==='tarde'&&a19.furo===1&&/7019/.test(a19.txt), JSON.stringify(a19));
 ok('AC0002: sem ordem, faltam 471', a2&&a2.st==='sem'&&a2.furo===3&&/Faltam 471/.test(a2.txt)&&/sem ordem/.test(a2.txt), JSON.stringify(a2));
 ok('RJ0001: esperando data e agendamento depois da janela não contam', rj===null, JSON.stringify(rj));
 const lin=await p.evaluate(()=>Object.fromEntries(Painel.estoquesSemana.linhas().map(x=>[x.c,x.g])));
 ok('Grupo: AC0019 (furo amanhã) vai para "Agir hoje"; AC0002 (furo em 3 dias úteis) pelo menos "Esta semana"', lin.AC0019==='hoje'&&['hoje','semana'].includes(lin.AC0002), JSON.stringify(lin));
 /* 07/12 (revisto): o bloco virou a aba própria "Agendado × pronto"; em Produzir fica só a faixa */
 const fx=await p.evaluate(()=>{ const f=document.querySelector('.agp-fx'), fl=document.querySelector('.esw-fil'); return {fx:!!f,pos:!!(f&&fl&&(fl.compareDocumentPosition(f)&4)),tab:!!document.querySelector('.agp-t')}; });
 ok('Produzir: faixa logo abaixo dos filtros, sem a tabela', fx.fx&&fx.pos&&!fx.tab, JSON.stringify(fx));
 await p.evaluate(()=>__T.go('anlagp')); await H.dorme(1500);
 const ui=await p.evaluate(()=>{ const c=document.querySelector('.agp-lst'); return c&&{rows:[...c.querySelectorAll('tr.agp-r')].map(r=>r.className.replace('agp-r ','')+':'+r.dataset.c),fu:c.querySelectorAll('.agp-fu').length,txt:c.innerText,tip:(c.querySelector('.agp-sem td[title]')||{}).title||''}; });
 ok('Aba: "Precisa agir" mostra sem ordem e ordem depois, o mais urgente primeiro', ui&&JSON.stringify(ui.rows)===JSON.stringify(['agp-sem:AC0002','agp-tarde:AC0019']), JSON.stringify(ui&&ui.rows));
 ok('Dia do furo marcado e carga e cliente ao passar o mouse', ui&&ui.fu===2&&/carga 171005 · CLIENTE 171005/.test(ui.tip), JSON.stringify(ui&&{fu:ui.fu,tip:ui.tip}));
 ok('Avisa o código agendado que não está na base', ui&&/1 código agendado não está na base/.test(ui.txt));
 await p.click('[data-act="agp-st"][data-v="todas"]'); await H.dorme(500);
 ok('"Todas" mostra também o que chega a tempo e o que o estoque cobre', JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('.agp-lst tr.agp-r')].map(r=>r.dataset.c)))===JSON.stringify(['AC0002','AC0019','AC0009','AC0005']));
 await p.click('.agp-lst tr.agp-r[data-c="AC0002"]'); await H.dorme(800);
 ok('Entrar no item sem ordem: "Programar" dentro de Cargas × produção', await p.evaluate(()=>!!document.querySelector('.omodal .agp-sec [data-act="anl-sug"][data-c="AC0002"]')));
 await p.click('.omodal [data-act="anl-fechar"][data-x]'); await H.dorme(300);
 ok('Sem erros', !er.length, er.join(' | '));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
