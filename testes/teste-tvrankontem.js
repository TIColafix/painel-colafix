/* 15/12/2026 · "saiu 18 paletes desse caminhão e não está contabilizando": o Ranking da TV conta também o caminhão que ficou de ontem
   (puxado para hoje: dia = hoje, ficouDe = ontem, chegada ontem) e deixa de fora quem ainda está parado para amanhã. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,400):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), ON=ymd(new Date(Date.now()-864e5)), T=m=>new Date(Date.now()-m*60000).toISOString();
 D['itens/AC0005']={codigo:'AC0005',descricao:'ARGAMASSA CINZA AC3 EMB PAPEL 20 KG',ativo:true,palete:96,linhas:[]};
 const cg=(n,cli,its)=>({dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Faturada',peds:[{n,cli,it:its.map(([c,q])=>({c,d:'DESC '+c,um:'SC',q,at:q}))}]});
 D['cargasfocco/gerenciar']={lido:T(5),em:T(5),cargas:{'1112260002':cg('600001','CLI ONTEM',[['AC0005',1779]]),'1512260001':cg('600002','CLI HOJE',[['AC0005',300]]),'1512260009':cg('600009','CLI AMANHA',[['AC0005',500]])}};
 const ag=(id,p,c)=>{ D['agendamentos/'+id]={pedido:p,carga:c,empresa:{cod:'1',nome:'COLAFIX'},cliente:'CLI',status:'agendado',aberto:true,data:HJ,hist:[],itens:[]}; };
 ag('g1','600001','1112260002'); ag('g2','600002','1512260001'); ag('g9','600009','1512260009');
 D['bordo/b1']={dia:HJ,ficouDe:[ON],ord:1,placa:'FTI1H20',mot:'JOSE',cli:'CLI ONTEM',peds:['600001'],agIds:['g1'],cheg:new Date(Date.now()-17*36e5).toISOString(),et:{mix:T(120),fat:T(60),carr:T(30),fim:T(10)},tipo:'carrega',pausas:[{de:new Date(Date.now()-16*36e5).toISOString(),ate:T(150)}]};
 D['bordo/b2']={dia:HJ,ord:2,placa:'BBB2B22',mot:'HOJE',cli:'CLI HOJE',peds:['600002'],agIds:['g2'],cheg:T(60),et:{},tipo:'carrega'};
 D['bordo/b3']={dia:HJ,ord:3,placa:'CCC3C33',mot:'FICA AMANHA',cli:'CLI AMANHA',peds:['600009'],agIds:['g9'],cheg:T(40),et:{},tipo:'carrega',pern:{em:T(5),ate:new Date(Date.now()+864e5).toISOString()}};
 const B=await H.abrir({viewport:{width:1920,height:1080}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE+'?tv=bordo'); await H.entrar(p,'iasmyn','senha123'); await H.dorme(4000);
 await p.click('[data-act="bd-rk"]'); await H.dorme(1200);
 const t=await p.evaluate(()=>document.querySelector('.bd-rk').innerText.replace(/\s+/g,' '));
 const l=await p.evaluate(()=>[...document.querySelectorAll('.bd-rkl')].map(x=>x.querySelector('.bd-rkt b').innerText+':'+(x.querySelector('.bd-rkv b')||{innerText:'-'}).innerText));
 ok('AC0005 soma o de ontem (1.779) + o de hoje (300) = 2.079, sem o que fica para amanhã', l.join()==='AC0005:2.079', l.join()+' | '+t.slice(0,200));
 ok('Cabeçalho: 2 caminhões, com os que ficaram de ontem', /2 caminhões/.test(t)&&/ficaram de ontem/.test(t), t.slice(0,200));
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
