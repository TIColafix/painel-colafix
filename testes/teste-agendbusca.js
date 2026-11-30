/* Agendamentos · busca da carga (30/11/2026, "pesquisar a carga não está funcionando"). Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), t=new Date().toISOString();
 const gi=(c,q)=>({c,d:'PRODUTO '+c+' 20 KG',um:'SC',q,at:0,sd:q,ca:0,kg:q*20});
 D['cargasfocco/gerenciar']={lido:t,em:t,cargas:{
  '3011202603':{dia:HJ,emp:'Empresa 9 - FIXCOL',sit:'Aberta',fat:'Não faturada',frete:'FOB',peds:[{n:'169938',cli:'CLIENTE UM',it:[gi('AA0001',96)]},{n:'169986',cli:'CLIENTE DOIS',it:[gi('AA0002',48)]}]},
  '3011202604':{dia:HJ,emp:'Empresa 9 - FIXCOL',sit:'Aberta',fat:'Não faturada',frete:'FOB',peds:[{n:'170216',cli:'CLIENTE TRES',it:[gi('AA0005',100)]}]},
  '2711202602':{dia:HJ,emp:'Empresa 9 - FIXCOL',sit:'Aberta',fat:'Não faturada',frete:'FOB',peds:[{n:'170179',cli:'CLIENTE AGENDADO',it:[gi('AA0005',50)]}]}}};
 D['agendamentos/p170179']={pedido:'170179',pedidos:['170179'],cliente:'CLIENTE AGENDADO',carga:'2711202602',status:'agendado',aberto:true,data:HJ,itens:[{cod:'AA0005',desc:'PRODUTO AA0005 20 KG',un:'SC',qtd:50,pend:50}],hist:[],criadoEm:t,origem:'focco'};
 const B=await H.abrir({viewport:{width:1440,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(2600);
 await p.evaluate(()=>{ window.__agend.aba='focco'; __T.go('agendamentos'); }); await H.dorme(1500);
 const vis=sel=>p.evaluate(s=>[...document.querySelectorAll(s)].filter(e=>e.style.display!=='none'&&e.offsetParent).map(e=>e.innerText.replace(/\s+/g,' ').slice(0,40)),sel);
 ok('Do Focco mostra 2 cargas livres', (await vis('.ag-fl')).length===2);
 await p.fill('#ag-q','3011202604'); await H.dorme(300);
 let v=await vis('.ag-fl'); ok('Do Focco: digitar a carga deixa só ela', v.length===1&&/3011202604/.test(v[0]), JSON.stringify(v));
 await p.fill('#ag-q','169986'); await H.dorme(300); v=await vis('.ag-fl'); ok('Do Focco: pelo número do pedido', v.length===1&&/3011202603/.test(v[0]), JSON.stringify(v));
 await p.fill('#ag-q','cliente tres'); await H.dorme(300); v=await vis('.ag-fl'); ok('Do Focco: pelo cliente', v.length===1&&/3011202604/.test(v[0]), JSON.stringify(v));
 await p.fill('#ag-q','2711202602'); await H.dorme(300); v=await vis('.ag-fl');
 const onde=await p.evaluate(()=>(document.getElementById('ag-qonde')||{}).innerText||'');
 ok('Carga já agendada: some da aba e diz onde está', !v.length&&/Carga 2711202602/.test(onde)&&/Agendado/.test(onde), onde);
 await p.click('#ag-qonde [data-act="ag-abrir"]'); await H.dorme(800);
 ok('"abrir" abre o agendamento', await p.evaluate(()=>/2711202602/.test((document.querySelector('dialog.ag-jan')||{}).textContent||'')));
 await p.keyboard.press('Escape'); await H.dorme(300);
 await p.fill('#ag-q','999999999'); await H.dorme(300);
 ok('Número que não existe: avisa', /Não achei em nenhum lugar/.test(await p.evaluate(()=>(document.getElementById('ag-qonde')||{}).innerText||'')));
 await p.fill('#ag-q','3011202604'); await H.dorme(200);
 await p.evaluate(()=>{ window.__agend.aba='quadro'; __T.go('agendamentos'); }); await H.dorme(1200);
 v=await vis('.agq-cc'); ok('Quadro: a busca digitada continua valendo nos cartões', v.length===1&&/3011202604/.test(v[0]), JSON.stringify(v));
 await p.fill('#ag-q','169938'); await H.dorme(800); v=await vis('.agq-cc'); const foco=await p.evaluate(()=>document.activeElement&&document.activeElement.id); ok('Quadro: digitar filtra os cartões (e o cursor continua na busca)', v.length===1&&/3011202603/.test(v[0])&&foco==='ag-q', JSON.stringify(v)+' '+foco);
 ok('Sem erros', !er.length, er.join(' | '));
 const f=res.filter(r=>!r.ok).length; console.log(f?f+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); await B.browser.close(); process.exit(f?1:0); })();
