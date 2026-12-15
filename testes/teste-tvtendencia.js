/* 15/12/2026 · Tendência do mês no Ranking da TV, pelo DIA EM QUE O CAMINHÃO FINALIZOU no Diário ("o dia do diário é o real").
   Itens: e.saiu (gravado ao finalizar) → agendamentos ligados → carga do Focco pelo nº. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,500):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, hj=new Date(), HJ=ymd(hj), MES=HJ.slice(0,7), T=new Date().toISOString();
 D['itens/AC0005']={codigo:'AC0005',descricao:'ARGAMASSA CINZA AC3 EMB PAPEL 20 KG',ativo:true,palete:96,linhas:[]};
 D['itens/AC0001']={codigo:'AC0001',descricao:'ARGAMASSA CINZA AC1 EMB PAPEL 20 KG',ativo:true,palete:64,linhas:[]};
 const [Y,M]=MES.split('-').map(Number); const dias=[]; for(let i=1;i<hj.getDate();i++){ const x=new Date(Y,M-1,i,10); if(x.getDay()) dias.push(x); }
 const fim=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate(),15).toISOString();
 /* um caminhão por dia (antes de hoje), com e.saiu: AC0005 960 na segunda, 96 nos outros; AC0001 640 na sexta, 64 nos outros */
 dias.forEach((x,i)=>{ const w=x.getDay(), dd=ymd(x); D['bordo/t'+i]={dia:dd,ord:1,placa:'AAA'+i,mot:'M'+i,cheg:x.toISOString(),et:{mix:fim(x),fat:fim(x),carr:fim(x),fim:fim(x)},tipo:'carrega',
   saiu:{em:fim(x),num:'1'+String(i).padStart(3,'0')+'26',its:[{c:'AC0005',d:'AC3',un:'SC',q:w===1?960:96},{c:'AC0001',d:'AC1',un:'SC',q:w===5?640:64}]}}; });
 /* ontem: o "José" que chegou anteontem (carga de outro dia no Focco), finalizado ontem, sem e.saiu, ligado por agendamento → conta ONTEM */
 const ont=dias[dias.length-1], ONT=ymd(ont), F=fim(ont);
 D['agendamentos/gj']={pedido:'700001',carga:'1112260002',empresa:{cod:'1',nome:'COLAFIX'},cliente:'CLI',status:'carregado',aberto:false,data:ymd(new Date(Date.now()-4*864e5)),carregadoEm:F,carregadoDia:ONT,hist:[],itens:[{cod:'XX0001',desc:'PRODUTO DO JOSE',un:'SC',qtd:1779}]};
 D['bordo/j']={dia:ONT,ficouDe:[ymd(new Date(ont.getTime()-864e5))],ord:2,placa:'FTI1H20',mot:'JOSE',peds:['700001'],agIds:['gj'],cheg:new Date(ont.getTime()-20*36e5).toISOString(),et:{fim:F},tipo:'carrega'};
 /* ontem: caminhão sem agenda e sem e.saiu, só com o nº da carga → itens da carga no Focco (atendido) */
 D['cargasfocco/'+ONT]={dia:ONT,lido:T,em:T,cargas:{'1512260007':{emp:'Empresa 1 - COLAFIX',sit:'Fechada',it:[{c:'YY0001',d:'PRODUTO DO FOCCO',um:'BD',q:50,at:40}]}}};
 D['bordo/f']={dia:ONT,ord:3,placa:'FOC1A11',mot:'FOCCO',carga:'1512260007',cheg:F,et:{fim:F},tipo:'carrega'};
 /* hoje (dia ainda aberto): não entra na média */
 D['bordo/h']={dia:HJ,ord:1,placa:'HOJ1E11',mot:'HOJE',cheg:T,et:{fim:T},tipo:'carrega',saiu:{em:T,num:'1512269999',its:[{c:'HJ0001',un:'SC',q:5000}]}};
 /* não contam: desistente, descarga, não finalizado, finalizado no mês passado */
 D['bordo/x1']={dia:HJ,ord:3,placa:'DES',mot:'DESISTIU',cheg:T,et:{fim:T},des:{em:T},tipo:'carrega',saiu:{em:T,num:'Z1',its:[{c:'ZZ0001',un:'SC',q:999}]}};
 D['bordo/x2']={dia:HJ,ord:4,placa:'DSC',mot:'DESCARGA',cheg:T,et:{fim:T},tipo:'desc',saiu:{em:T,num:'Z2',its:[{c:'ZZ0002',un:'SC',q:999}]}};
 D['bordo/x3']={dia:HJ,ord:5,placa:'PAT',mot:'NO PATIO',cheg:T,et:{},tipo:'carrega',saiu:{em:T,num:'Z3',its:[{c:'ZZ0003',un:'SC',q:999}]}};
 const B=await H.abrir({viewport:{width:1920,height:1080}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE+'?tv=bordo'); await H.entrar(p,'iasmyn','senha123'); await H.dorme(4000);
 await p.click('[data-act="bd-rk"]'); await H.dorme(800);
 await p.click('[data-act="bd-rkper"][data-v="mes"]'); await H.dorme(1800);
 const r=await p.evaluate(()=>[...document.querySelectorAll('.bd-rkmt tbody tr')].map(t=>({c:t.querySelector('.bd-rkt b').innerText,cs:[...t.querySelectorAll('td.h')].map(x=>x.innerText),mx:[...t.querySelectorAll('td.h')].findIndex(x=>!!x.querySelector('.mx')),f:t.querySelector('td.f').innerText,tot:t.querySelector('td.t').innerText})));
 const info=await p.evaluate(()=>(document.querySelector('.bd-rkmi')||{}).innerText||'');
 const g=c=>r.find(x=>x.c===c), wh=hj.getDay(), DS=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
 ok('Não contam desistente, descarga e caminhão sem finalizar', !r.some(x=>/^ZZ/.test(x.c)), JSON.stringify(r.map(x=>x.c)));
 ok('AC0005: dia forte segunda', g('AC0005')&&g('AC0005').f==='Seg'&&g('AC0005').mx===0, JSON.stringify(g('AC0005')));
 ok('AC0001: dia forte sexta', g('AC0001')&&g('AC0001').f==='Sex'&&g('AC0001').mx===4, JSON.stringify(g('AC0001')));
 const j=g('XX0001'); ok('Caminhão que chegou anteontem e finalizou ontem conta ONTEM ('+DS[ont.getDay()]+'), pelo agendamento', j&&j.f===DS[ont.getDay()]&&/1\.779/.test(j.tot)&&j.tot.includes(ONT.slice(8,10)+'/'+ONT.slice(5,7)), JSON.stringify(j));
 ok('O dia de hoje (ainda aberto) não entra', !g('HJ0001'), JSON.stringify(r.map(x=>x.c)));
 const y=g('YY0001'); ok('Sem agenda: itens da carga do Focco pelo nº (atendido 40)', y&&/^40/.test(y.tot), JSON.stringify(y));
 ok('Cabeçalho conta os caminhões finalizados no Diário', new RegExp((dias.length+3)+' caminhões finalizados no Diário').test(info)&&new RegExp(dias.length+' dias com saída').test(info)&&/até ontem/.test(info), info);
 await p.screenshot({path:'/home/claude/shots/tv-tendencia.png'});
 await p.click('[data-act="bd-rkper"][data-v="hoje"]'); await H.dorme(500);
 ok('Voltar para Hoje mostra o ranking do dia', await p.evaluate(()=>/Ranking dos produtos/.test(document.querySelector('.bd-rk h2').innerText)));
 await p.click('[data-act="bd-rkx"]'); await H.dorme(300);
 /* Finalizar grava e.saiu com os itens da carga */
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
