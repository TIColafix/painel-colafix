/* 21/12/2026 09h25 · "essa carga não foi agendada e conta como agendada": dois caminhões da JR Com de Cimento hoje; o 2º (carga sem agendamento)
   pegava pelo nome do cliente a solicitação do 1º, e a sincronização gravava nele o agendamento do 1º (agAutoAg). Login da TV. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T=m=>new Date(Date.now()-m*60000).toISOString();
 d.users['tvexp@painel-colafix.app']={uid:'uTV',pass:'tv1234',nome:'TV Expedição'}; D['perfis/uTV']={nome:'TV Expedição',usuario:'tvexp'}; D['acessos/uTV']={perfil:'tvbordo',mods:['bordo'],locais:[],ativo:true};
 D['agendamentos/p170841']={pedido:'170841',pedidos:['170841'],carga:'2112202608',empresa:{cod:'9',nome:'FIXCOL'},cliente:'JR COM DE CIMENTO E CONCRETO LTDA',status:'agendado',aberto:true,data:HJ,hora:'07:00',itens:[],hist:[]};
 D['bordosol/s1']={peds:['170841'],cli:'JR COM DE CIMENTO E CONCRETO LTDA',repNome:'ROBERTA FAY',st:'liberado',aberto:true,hist:[{em:T(4000)}],lib:{dia:HJ,agId:'p170841',em:T(3000)}};
 D['bordo/e1']={dia:HJ,ord:1,placa:'IUO2003',mot:'INACIO',cli:'JR COM DE CIMENTO E CONCRETO LTDA',peds:['170841'],carga:'2112202608',cheg:T(120),et:{},agKind:'sem',veic:'CARRETA',tipo:'car'};
 /* já gravado errado pela sincronização antiga */
 D['bordo/e2']={dia:HJ,ord:2,placa:'IMB7H27',mot:'RODRIGO',cli:'JR COM DE CIMENTO E CONCRETO LTDA',peds:['170852','170853'],carga:'2112202611',cheg:T(110),et:{},agKind:'agendado',agData:HJ,agAuto:'s1',agAutoAg:'p170841',agIds:['p170841'],solEm:null,veic:'CARRETA',tipo:'car'};
 /* e um sem pedidos ainda (só o nome): continua pegando pelo nome */
 const B=await H.abrir({viewport:{width:1890,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE+'?tv=bordo'); await H.entrar(p,'tvexp','tv1234'); await H.dorme(3500);
 await p.click('[data-act="bd-tvaba"][data-v="diario"]'); await H.dorme(1200);
 const ag=n=>p.evaluate(n=>{ const r=[...document.querySelectorAll('.bd-tvtab tbody tr')].find(r=>r.innerText.includes(n)); return r?r.querySelector('td.ag').innerText.replace(/\s+/g,' '):'sem linha'; },n);
 const a1=await ag('INACIO'), a2=await ag('RODRIGO');
 ok('INACIO (carga agendada hoje): "Agendado p/ hoje"', /agendado/i.test(a1)&&/hoje/i.test(a1), a1);
 ok('RODRIGO (mesmo cliente, carga sem agendamento): "Sem agenda", não pega a solicitação do INACIO', /sem agenda/i.test(a2), a2);
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
