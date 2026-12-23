/* 21/12/2026: agendamento sem nº de carga (peso pela carga achada pelos pedidos) e diário ligando pela carga do Focco. 18/12/2026 17h55: + peso direto do robô (pl do Gerenciar cargas) antes da conta pelos itens. 17h48 · "tem cargas que não estão puxando o peso" (TV Agendados): agendamento sem itens (só a carga) ou com o pendente zerado
   (faturado antes) mostrava "—". Com a carga lida do Focco, peso e paletes vêm dos itens da carga; a faixa do dia soma cada carga uma vez. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,350):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T=m=>new Date(Date.now()-m*60000).toISOString();
 const gi=(c,q)=>({c,d:'ARGAMASSA '+c+' EMB PAPEL 20 KG',q,ca:0,at:0,um:'SC'});
 D['config/agendamentos']=Object.assign({transps:[]},D['config/agendamentos']||{},{pp:{AC0005:96,AC0003:96,AC0019:96}});
 D['cargasfocco/gerenciar']={lido:T(2),em:T(2),cargas:{
   '18122608':{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',peds:[{n:'146977',cli:'CLIENTE SEM ITENS',it:[gi('AC0005',960)]}]},
   '2112202608':{dia:HJ,emp:'Empresa 9 - FIXCOL',sit:'Fechada',fat:'Pendente',pl:12500,pb:12900,peds:[{n:'170841',cli:'JR COM DE CIMENTO',it:[]}]},
   '2312202650':{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Faturada',pl:8400,pb:8700,peds:[{n:'170900',cli:'CLIENTE SEM AGENDA',it:[gi('AC0005',400)]}]},
   '18122610':{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Parcial',peds:[{n:'146274',cli:'MERCADO FARROUPILHA',it:[gi('AC0019',192)]}]}}};
 D['agendamentos/a1']={pedido:'146977',carga:'18122608',empresa:{cod:'1',nome:'COLAFIX'},cliente:'CLIENTE SEM ITENS',rep:'ELIANDRO',status:'agendado',aberto:true,data:HJ,hora:'07:00',itens:[],hist:[]};
 D['agendamentos/a2']={pedido:'146274',carga:'18122610',empresa:{cod:'1',nome:'COLAFIX'},cliente:'MERCADO FARROUPILHA',rep:'X',status:'agendado',aberto:true,data:HJ,hora:'08:00',itens:[{cod:'AC0019',desc:'ARGAMASSA AC0019 EMB PAPEL 20 KG',un:'SC',qtd:192,pend:0}],hist:[]};
 D['agendamentos/a3']={pedido:'146275',carga:'18122610',empresa:{cod:'1',nome:'COLAFIX'},cliente:'MERCADO FARROUPILHA',rep:'X',status:'agendado',aberto:true,data:HJ,hora:'08:00',itens:[],hist:[]};
 D['agendamentos/a4']={pedido:'170841',empresa:{cod:'9',nome:'FIXCOL'},cliente:'JR COM DE CIMENTO',rep:'ROBERTA',status:'agendado',aberto:true,data:HJ,hora:'09:00',itens:[],hist:[]};
 /* 21/12: agendamento sem o nº da carga (só o pedido); o caminhão chega no diário só com o nº da carga */
 D['bordo/e9']={dia:HJ,ord:1,placa:'IUO2003',mot:'INACIO',cli:'',peds:[],carga:'2112202608',cheg:T(40),et:{},agKind:'sem',veic:'CARRETA',tipo:'car'};
 D['bordo/e10']={dia:HJ,ord:2,placa:'ABC1D23',mot:'ROBERTO',cli:'',carga:'2312202650',peds:['170900'],cheg:T(90),et:{carr:T(20),fim:T(10)},agKind:'sem',veic:'TRUCK',tipo:'car'}; /* 23/12: ja finalizado */
 const B=await H.abrir({viewport:{width:1890,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE+'?tv=bordo'); await H.entrar(p,'iasmyn','senha123'); await H.dorme(3500);
 await p.click('[data-act="bd-tvaba"][data-v="agend"]'); await H.dorme(1200);
 const ps=await p.evaluate(()=>[...document.querySelectorAll('.bd-tvtab tbody tr')].filter(r=>r.querySelector('.agpeso')).map(r=>r.querySelector('td.cg').innerText.replace(/\s+/g,' ').trim()+' = '+r.querySelector('.agpeso').innerText.replace(/\s+/g,' ').trim()));
 const de=n=>ps.find(x=>x.includes(n))||'';
 ok('Agendamento sem itens (só a carga 18122608): peso da carga do Focco 19,2 t e 10 pal.', /19,2 t/i.test(de('18122608'))&&/10 pal/i.test(de('18122608')), ps.join(' | '));
 ok('Pendente zerado (faturado antes) na carga 18122610: 3,8 t e 2 pal. (não "—")', /3,8 t/i.test(de('18122610'))&&/2 pal/i.test(de('18122610')), ps.join(' | '));
 const fx=await p.evaluate(()=>[...document.querySelectorAll('.bd-tvtab tr.dia')].map(t=>t.innerText.replace(/\s+/g,' ')).join(' | '));
 ok('Fixcol sem itens em lugar nenhum: peso direto do robô (Peso líquido da carga 12,5 t)', /12,5 t/i.test(de('2112202608')), ps.join(' | '));
 ok('Faixa de hoje soma cada carga uma vez: 19,2 + 3,8 + 12,5 = 35,5 t', /35,5 t/i.test(fx), fx);
 await p.click('[data-act="bd-tvaba"][data-v="diario"]').catch(()=>{}); await H.dorme(1200);
 const lin=await p.evaluate(()=>{ const r=[...document.querySelectorAll('.bd-tvtab tbody tr')].find(r=>/INACIO/.test(r.innerText)); return r?r.innerText.replace(/\s+/g,' '):'sem linha'; });
 ok('Diário: caminhão só com a carga 2112202608 acha o agendamento pelos pedidos dela no Focco (não "Sem agenda")', !/sem agenda/i.test(lin)&&/agendado/i.test(lin), lin);
 const kp=await p.evaluate(()=>(document.querySelector('.bd-tvk')||{}).innerText||'');
 ok('Cabeçalho do Diário: "Carregado" com o peso dos caminhões já carregados hoje (carga sem agendamento: peso do robô 8,4 t)', /Carregado\s*8,4 t/.test(kp.replace(/\s+/g,' ')), kp.replace(/\s+/g,' '));
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
