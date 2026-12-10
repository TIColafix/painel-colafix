/* 10/12/2026 · "mesmo que a carga tenha 0 massa lisa está aparecendo massa lisa": com a carga lida do Focco, valem os itens e as quantidades dela, não os do PDF do pedido. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,400):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T0=new Date(Date.now()-30*60000).toISOString();
 D['agendamentos/g1']={pedido:'170403',pedidos:['170403','170489'],carga:'1012202615',empresa:{cod:'9',nome:'FIXCOL'},cliente:'CONSTRUBAIRRO',status:'agendado',aberto:true,data:HJ,hist:[],
   itens:[{cod:'AB0005',desc:'ARGAMASSA BRANCA MASSA LISA 15 KG',un:'SC',qtd:10,pend:10},{cod:'AC0003',desc:'ARGAMASSA CINZA AC2 20 KG',un:'SC',qtd:221,pend:221}]};
 D['agendamentos/g2']={pedido:'170999',empresa:{cod:'9',nome:'FIXCOL'},cliente:'SO UM PEDIDO',status:'agendado',aberto:true,data:HJ,hist:[],itens:[{cod:'AC0001',desc:'ARGAMASSA CINZA AC1 20 KG',un:'SC',qtd:50,pend:50}]};
 D['cargasfocco/gerenciar']={lido:T0,em:T0,cargas:{
   '1012202615':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Faturada total',peds:[
     {n:'170403',cli:'CONSTRUBAIRRO',it:[{c:'AB0005',d:'ARGAMASSA BRANCA MASSA LISA EMB PLASTICA 15 KG',um:'SC',q:0,at:0},{c:'AC0003',d:'ARGAMASSA CINZA AC2 EMB PAPEL 20 KG',um:'SC',q:96,at:96}]},
     {n:'170489',cli:'MODEL BARIVIERA',it:[{c:'AC0003',d:'ARGAMASSA CINZA AC2 EMB PAPEL 20 KG',um:'SC',q:125,at:125}]}]},
   '1012202699':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[
     {n:'170999',cli:'SO UM PEDIDO',it:[{c:'AC0001',d:'ARGAMASSA CINZA AC1 EMB PAPEL 20 KG',um:'SC',q:40,at:0}]},{n:'171000',cli:'OUTRO CLIENTE',it:[{c:'AC0009',d:'PIC',um:'SC',q:500,at:0}]}]}}};
 D['bordo/f1']={dia:HJ,ord:1,placa:'IJF1H91',mot:'ELEMAR',cli:'CONSTRUBAIRRO',peds:['170403','170489'],agIds:['g1'],cheg:T0,et:{fat:T0},veic:'truck',tipo:'carrega'};
 const B=await H.abrir({viewport:{width:1600,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('bdsep')); await H.dorme(1500);
 const its=await p.evaluate(()=>{ const e=__bordo.ent.find(x=>x._id==='f1'); const cg=Painel.bordoSep.cargaDe(e); return {k:cg&&cg.k,it:cg?cg.it().map(i=>i.c+':'+i.q):[]}; });
 ok('Caminhão: valem os itens da carga do Focco (sem a massa lisa que está com 0)', its.k==='foc'&&!its.it.some(x=>/^AB0005/.test(x))&&its.it.filter(x=>/^AC0003/.test(x)).reduce((a,x)=>a+ +x.split(':')[1],0)===221, JSON.stringify(its));
 const fila=await p.$$eval('.psep-q',xs=>xs.map(x=>x.innerText.replace(/\s+/g,' ')));
 ok('Tablet também não pede massa lisa', fila.length===1&&!/AB0005/.test(fila[0]), JSON.stringify(fila));
 await p.click('.psep-q'); await H.dorme(500);
 ok('Detalhe sem AB0005', !(await p.evaluate(()=>document.querySelector('.psep-det').innerText)).includes('AB0005'));
 /* agendamento só de um pedido, sem nº de carga: não puxa os pedidos de outros clientes da carga do Focco */
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1500);
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
