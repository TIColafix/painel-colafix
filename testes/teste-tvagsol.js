/* 21/12/2026 08h30 · "está agendado para amanhã e marcado hoje": a solicitação foi liberada para hoje e depois o agendamento passou
   para amanhã; o diário usava o dia da solicitação. Agora vale o dia atual do agendamento ligado. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, hj=new Date(), HJ=ymd(hj), T=m=>new Date(Date.now()-m*60000).toISOString();
 let am=new Date(hj.getTime()+864e5); while(am.getDay()===0||am.getDay()===6) am=new Date(am.getTime()+864e5); const AM=ymd(am), br=x=>x.slice(8,10)+'/'+x.slice(5,7);
 D['agendamentos/p170809']={pedido:'170809',pedidos:['170809'],carga:'2212202602',empresa:{cod:'9',nome:'FIXCOL'},cliente:'R2 ENGENHARIA LTDA',status:'agendado',aberto:true,data:AM,hora:'08:00',itens:[],hist:[]};
 D['bordosol/s1']={peds:['170809'],cli:'R2 ENGENHARIA LTDA',repNome:'MATEUS',st:'liberado',aberto:true,recebido:T(4000),em:T(4000),lib:{dia:HJ,agId:'p170809',em:T(3000)}};
 D['bordo/e6']={dia:HJ,ord:6,placa:'JDL2G52',mot:'GABRIEL',cli:'R2 ENG.',peds:['170809'],carga:'2212202602',cheg:T(12),et:{},agKind:'sem',solEm:T(4000),veic:'HR',tipo:'car'};
 /* 21/12 08h45: registro já gravado pela sincronização antiga (agKind agendado/hoje, agAuto) com a solicitação sem data de recebido */
 D['agendamentos/p170900']={pedido:'170900',pedidos:['170900'],carga:'2212202609',empresa:{cod:'9',nome:'FIXCOL'},cliente:'CLIENTE DOIS',status:'agendado',aberto:true,data:AM,hora:'08:00',itens:[],hist:[]};
 D['bordosol/s2']={peds:['170900'],cli:'CLIENTE DOIS',repNome:'MATEUS',st:'liberado',aberto:true,hist:[{em:T(4000)}],lib:{dia:HJ,agId:'p170900',em:T(3000)}};
 D['bordo/e7']={dia:HJ,ord:7,placa:'CZB7E72',mot:'JOSEFINO',cli:'CLIENTE DOIS',peds:['170900'],carga:'2212202609',cheg:T(10),et:{},agKind:'agendado',agData:HJ,agAuto:'s2',agAutoAg:'p170900',agIds:['p170900'],solEm:null,veic:'TOCO',tipo:'pit'};
 d.users['tvexp@painel-colafix.app']={uid:'uTV',pass:'tv1234',nome:'TV Expedição'}; D['perfis/uTV']={nome:'TV Expedição',usuario:'tvexp'}; D['acessos/uTV']={perfil:'tvbordo',mods:['bordo'],locais:[],ativo:true}; /* a TV da expedição não sincroniza (não é escritório) */
 /* 21/12 09h54: GABRIEL leva a carga 2212202602 (agendada amanhã) e tem no registro também um pedido com agendamento só de pedido para hoje */
 D['agendamentos/p170823']={pedido:'170823',pedidos:['170823'],empresa:{cod:'9',nome:'FIXCOL'},cliente:'R3 ENGENHARIA LTDA',status:'agendado',aberto:true,data:HJ,hora:'',itens:[],hist:[]};
 D['agendamentos/p170810']={pedido:'170810',pedidos:['170810'],carga:'2212202603',empresa:{cod:'9',nome:'FIXCOL'},cliente:'R3 ENGENHARIA LTDA',status:'agendado',aberto:true,data:AM,hora:'08:00',itens:[],hist:[]};
 D['bordosol/s3']={peds:['170823'],cli:'R3 ENGENHARIA LTDA',repNome:'MATEUS',st:'liberado',aberto:true,recebido:T(4000),diario:8,chegou:T(20),lib:{dia:HJ,agId:'p170823',em:T(3000)}};
 D['bordo/e8']={dia:HJ,ord:8,placa:'JDL2G53',mot:'GABRIELA',cli:'R3 ENGENHARIA LTDA',peds:['170823','170810'],carga:'2212202603',agIds:['p170823','p170810'],cheg:T(20),et:{},agKind:'agendado',agData:HJ,veic:'HR',tipo:'pit'};
 const B=await H.abrir({viewport:{width:1890,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE+'?tv=bordo'); await H.entrar(p,'tvexp','tv1234'); await H.dorme(3500);
 await p.click('[data-act="bd-tvaba"][data-v="diario"]'); await H.dorme(1200);
 const lin=await p.evaluate(()=>{ const r=[...document.querySelectorAll('.bd-tvtab tbody tr')].find(r=>/GABRIEL/.test(r.innerText)); return r?r.querySelector('td.ag').innerText.replace(/\s+/g,' '):'sem linha'; });
 ok('Diário: "Agendado p/ '+br(AM)+'" (veio antes), não "Agendado p/ hoje"', !/hoje/i.test(lin)&&lin.includes(br(AM)), lin);
 const l2=await p.evaluate(()=>{ const r=[...document.querySelectorAll('.bd-tvtab tbody tr')].find(r=>/JOSEFINO/.test(r.innerText)); return r?r.querySelector('td.ag').innerText.replace(/\s+/g,' '):'sem linha'; });
 ok('Registro já gravado como "agendado p/ hoje" pela sincronização (solicitação sem data de recebido): recalcula → '+br(AM), !/hoje/i.test(l2)&&l2.includes(br(AM)), l2);
 const l3=await p.evaluate(()=>{ const r=[...document.querySelectorAll('.bd-tvtab tbody tr')].find(r=>/GABRIELA/.test(r.innerText)); return r?r.querySelector('td.ag').innerText.replace(/\s+/g,' '):'sem linha'; });
 ok('Carga agendada amanhã + pedido com agendamento só de pedido para hoje: vale a carga → veio antes, agenda '+br(AM), !/hoje/i.test(l3)&&l3.includes(br(AM)), l3);
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
