/* 18/12/2026 · "por que apareceu esse VER?": na TV do diário, carga achada pelo agendamento sem número mostrava "VER"; agora mostra o número. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T=m=>new Date(Date.now()-m*60000).toISOString();
 const SEG=(()=>{ let x=new Date(); do{ x=new Date(x.getTime()+864e5); }while(x.getDay()===0||x.getDay()===6); x=new Date(x.getTime()+864e5); while(x.getDay()===0||x.getDay()===6) x=new Date(x.getTime()+864e5); return ymd(x); })();
 D['cargasfocco/gerenciar']={lido:T(2),em:T(2),cargas:{'2112202601':{dia:SEG,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[{n:'170796',cli:'MADELARSELAU',it:[{c:'AC0005',d:'ARGAMASSA',q:96,ca:0,at:0,um:'SC',kg:1920}]}]}}};
 D['agendamentos/a1']={pedido:'170796',carga:'',empresa:{cod:'9',nome:'FIXCOL'},cliente:'MADELARSELAU COM. DE MAT.',status:'agendado',aberto:true,data:HJ,hora:'',itens:[{cod:'AC0005',desc:'ARGAMASSA',un:'SC',qtd:96,pend:96}],hist:[],reag:[{de:SEG,para:HJ,ant:true,em:T(60)}]};
 D['bordo/e1']={dia:HJ,ord:11,placa:'IUM2F40',mot:'LUCIANO',cli:'MADELARSELAU COM. DE MAT.',peds:['170796'],agIds:['a1'],cheg:T(30),et:{},agKind:'ag',agData:HJ,veic:'TOCO',tipo:'pit'};
 const B=await H.abrir({viewport:{width:1890,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(3000);
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1500); await p.click('[data-act="bd-tvaba"][data-v="diario"]').catch(()=>{}); await H.dorme(800);
 const t=await p.evaluate(()=>{ const r=[...document.querySelectorAll('.bd-tvtab tbody tr')].find(x=>/LUCIANO/.test(x.innerText)); const b=r&&r.querySelector('.bd-tvcgb'); return b?b.innerText.trim():'(sem botão) '+(r?r.innerText:''); });
 ok('Carga mostra o número (2112202601), não "VER"', t==='2112202601', t);
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
