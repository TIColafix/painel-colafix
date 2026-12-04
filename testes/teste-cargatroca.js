/* 04/12/2026 · Carga remontada no Focco com outro número (mesmos pedidos): não duplica na coluna do Focco e o agendamento passa para a carga nova.
   E o botão "Pedir agendamento" do cartão do Focco cria a solicitação em Recebidas. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T=m=>new Date(Date.now()-m*60000).toISOString();
 const gi=(c,q)=>({c,d:'ARGAMASSA '+c,q,ca:0,at:0,um:'SC'}), PS=['146560','146561','146562','146639','146640','146641'];
 D['cargasfocco/gerenciar']={lido:T(1),em:T(1),cargas:{'04122611':{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',peds:PS.concat(['146700']).map(n=>({n,cli:'ARTUS TESTE',it:[gi('AC0005',96)]}))},
   '04122602':{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',peds:PS.map(n=>({n,cli:'ARTUS TESTE',it:[gi('AC0005',96)]}))}, /* a carga antiga continua no Focco com os mesmos pedidos */
   '04122650':{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',peds:[{n:'146800',cli:'NOVO CLIENTE',it:[gi('AC0001',48)]}]}}};
 const it=(c,q)=>({cod:c,desc:'ARGAMASSA '+c,un:'SC',qtd:q,atend:0,canc:0,pend:q,valor:0});
 D['agendamentos/a1']={pedido:PS.join(', '),pedidos:PS,ehCarga:true,carga:'4122602',empresa:{cod:'1',nome:'COLAFIX'},cliente:'ARTUS TESTE',status:'agendado',aberto:true,data:HJ,itens:[it('AC0005',576)],focSnap:{it:{AC0005:576},pl:0},hist:[]};
 D['config/bordo']=Object.assign(D['config/bordo']||{},{reps:[{id:'r1',nome:'Representante Um',reg:'Serra',ativo:true,tok:'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'}]});
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1700,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(4500);
 const a1=await p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs['agendamentos/a1']);
 ok('Agendamento passa para a carga nova do Focco (4122611)', a1.carga==='04122611'&&(a1.hist||[]).some(h=>/foram para a carga 4122611 \(era 4122602\)/.test(h.t)), JSON.stringify({c:a1.carga,h:a1.hist}));
 ok('E ganha o pedido novo da carga (146700)', (a1.pedidos||[]).includes('146700'), JSON.stringify(a1.pedidos));
 await p.evaluate(()=>__T.go('agcal')); await H.dorme(500); await p.evaluate(()=>__T.go('agsol')); await H.dorme(1500);
 const col=await p.evaluate(()=>{ const c=[...document.querySelectorAll('.bd-col')].find(x=>/Do Focco/.test(x.innerText)); return c?c.innerText.replace(/\s+/g,' '):''; });
 ok('A carga 4122611 não aparece duplicada em "Do Focco, sem agendamento"', !/4122611/.test(col)&&/4122650/.test(col), col.slice(0,300));
 await p.click('[data-act="bd-focsol"]'); await H.dorme(600);
 const nv=await p.evaluate(()=>({ab:!!document.querySelector('.bd-novao'),cli:(document.getElementById('bd-n-cli')||{}).value,t:(document.querySelector('.bd-novao')||{}).innerText||''}));
 ok('"Pedir agendamento" abre a Nova solicitação com os pedidos e o cliente da carga', nv.ab&&nv.cli==='NOVO CLIENTE'&&/146800/.test(nv.t)&&/Vai para Solicitações recebidas/.test(nv.t), JSON.stringify(nv).slice(0,300));
 await p.selectOption('#bd-n-rep','r1'); await p.click('[data-act="bd-n-ok"]'); await H.dorme(1200);
 const sol=await p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('__srv')).docs).filter(v=>v&&v.origem==='focco'));
 ok('Grava a solicitação (origem focco)', sol.length===1&&sol[0].focRec===true&&(sol[0].peds||[]).includes('146800'), JSON.stringify(sol));
 const rec=await p.evaluate(()=>{ const c=[...document.querySelectorAll('.bd-col')].find(x=>/Solicitações recebidas/.test(x.innerText)); return c?c.innerText.replace(/\s+/g,' '):''; });
 ok('Fica em "Solicitações recebidas" para avaliar', /NOVO CLIENTE/.test(rec)&&/Pedido pelo faturamento/.test(rec), rec.slice(0,300));
 const col2=await p.evaluate(()=>{ const c=[...document.querySelectorAll('.bd-col')].find(x=>/Do Focco/.test(x.innerText)); return c?c.innerText.replace(/\s+/g,' '):''; });
 ok('Depois de pedir, a carga sai da coluna do Focco (não fica em dois lugares)', !/4122650/.test(col2), col2.slice(0,200));
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
