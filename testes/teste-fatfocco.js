/* 17/12/2026 · "se ele já está faturado tem que já puxar no diário": caminhão com a carga "Faturada total" no Focco ganha o Faturado sozinho
   (hora da chegada, por "Focco"); carga pendente não; quem desmarcar não é marcado de novo. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T=m=>new Date(Date.now()-m*60000).toISOString();
 const gi=(c,q)=>({c,d:'ARGAMASSA '+c,q,ca:0,at:0,um:'SC',kg:q*20});
 const cg=(n,cli,fat)=>({dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat,peds:[{n,cli,it:[gi('AC0005',96)]}]});
 D['cargasfocco/gerenciar']={lido:T(2),em:T(2),cargas:{'16122604':cg('146877','PISOCENTER','Faturada total'),'16122605':cg('146880','OUTRO','Pendente')}};
 const ag=(id,ped,carga,cli)=>D['agendamentos/'+id]={pedido:ped,carga,empresa:{cod:'1',nome:'COLAFIX'},cliente:cli,rep:'REP',status:'agendado',aberto:true,data:HJ,hora:'09:00',itens:[],hist:[],chegou:true};
 ag('a1','146877','16122604','PISOCENTER'); ag('a2','146880','16122605','OUTRO');
 const CH=T(58);
 D['bordo/e1']={dia:HJ,ord:15,placa:'BAM0D85',mot:'GABRIEL',cli:'PISOCENTER',peds:['146877'],agIds:['a1'],cheg:CH,et:{},agKind:'ag',agData:HJ,veic:'CARRETA_SIDER',tipo:'carrega'};
 D['bordo/e2']={dia:HJ,ord:16,placa:'XYZ1A23',mot:'PEDRO',cli:'OUTRO',peds:['146880'],agIds:['a2'],cheg:T(30),et:{},agKind:'ag',agData:HJ,veic:'TRUCK',tipo:'carrega'};
 const B=await H.abrir({viewport:{width:1890,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(3000);
 await p.evaluate(()=>__T.go('bordo')); await H.dorme(6000);
 const doc=id=>p.evaluate(id=>JSON.parse(localStorage.getItem('__srv')).docs['bordo/'+id],id);
 let e1=await doc('e1'), e2=await doc('e2');
 ok('Carga já faturada no Focco: Faturado marcado sozinho com a hora da chegada, por "Focco"', e1.et&&e1.et.fat===CH&&/Focco/.test((e1.etPor||{}).fat||''), JSON.stringify({et:e1.et,por:e1.etPor}));
 ok('Mix junto (se o Mix e o Faturado andam juntos)', e1.et.mix===CH||e1.et.mix==null, JSON.stringify(e1.et));
 ok('Carga pendente no Focco: não marca', !(e2.et||{}).fat, JSON.stringify(e2.et));
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1500); await p.click('[data-act="bd-tvaba"][data-v="diario"]').catch(()=>{}); await H.dorme(800);
 const r=await p.evaluate(()=>{ const t=[...document.querySelectorAll('.bd-tvtab tbody tr')].find(x=>/GABRIEL/.test(x.innerText)); return t?t.innerText.replace(/\s+/g,' '):''; });
 ok('TV do diário: Faturado com a hora da chegada; o contador passa para o Carregado', /CARREGA (\d\d:\d\d) 58 MIN/i.test(r), r);
 // desmarcar
 p.on('dialog',dg=>dg.accept()); await p.evaluate(()=>__T.go('bordo')); await H.dorme(1500);
 await p.evaluate(()=>window.Painel.bordoMarcar&&0); 
 const des=await p.evaluate(async()=>{ const b=document.querySelector('[data-act="bd-et"][data-v="e1|fat"]'); if(!b) return false; b.click(); return true; });
 await H.dorme(6000); e1=await doc('e1');
 ok('Desmarcar o Faturado que veio do Focco: fica desmarcado (não volta sozinho)', des&&!(e1.et||{}).fat&&e1.fatFoccoNao===true, JSON.stringify({des,et:e1.et,n:e1.fatFoccoNao}));
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
