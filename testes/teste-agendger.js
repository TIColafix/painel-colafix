/* Agendamentos × tela "Gerenciar cargas" do Focco (28/11/2026). Dados inventados.
   O robô grava cargasfocco/gerenciar com pedidos e cliente de cada carga ainda não faturada. Na aba "Do Focco":
   carga nova → Agendar cria o agendamento com os pedidos (id p<pedidos>), cliente, transportadora e itens somados;
   carga com pedido que já tem agendamento (da solicitação) → Juntar completa esse agendamento. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=H.seed(); const D=d.docs, h=new Date(), HJ=h.getFullYear()+'-'+String(h.getMonth()+1).padStart(2,'0')+'-'+String(h.getDate()).padStart(2,'0');
 D['agendamentos/p900001']={pedido:'900001',pedidos:['900001'],cliente:'',data:'',status:'aguardando',aberto:true,origem:'solicitacao',itens:[],hist:[],criadoEm:new Date().toISOString()};
 const it=(c,q,um)=>({c,d:'PRODUTO TESTE '+c,um:um||'SC',q,at:0,sd:q,ca:0,kg:20});
 D['cargasfocco/gerenciar']={em:new Date().toISOString(),lido:new Date().toISOString(),cargas:{
   '99112601':{emp:'Empresa 1 - COLAFIX',sit:'Aberta',fat:'Pendente',dia:HJ,transp:'59239 - TRANSPORTES TESTE LTDA',frete:'FOB contratado',mot:'',placa:'',pl:7680,pb:7800,peds:[
     {n:'900010',cli:'LOJA TESTE A LTDA',it:[it('ZZ0001',192),it('ZZ0002',2,'FD')]},{n:'900011',cli:'LOJA TESTE B LTDA',it:[it('ZZ0001',192)]}]},
   '99112602':{emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Aberta',fat:'Pendente',dia:HJ,transp:'59235 - O PROPRIO',frete:'FOB próprio',mot:'',placa:'ABC1D23',pl:1920,pb:1950,peds:[{n:'900001',cli:'CONSTRUTORA TESTE',it:[it('ZZ0003',96)]}]}}};
 const B=await H.abrir({viewport:{width:1440,height:950}}); const p=B.page; const erros=[]; p.on('pageerror',e=>erros.push(e.message)); p.on('dialog',g=>g.accept());
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(2600);
 const srv=id=>p.evaluate(i=>JSON.parse(localStorage.getItem('__srv')).docs['agendamentos/'+i],id);
 await p.evaluate(()=>{ window.__agend.aba='focco'; __T.go('agendamentos'); }); await H.dorme(800);
 let t=await p.evaluate(()=>document.getElementById('ag-corpo').innerText.replace(/\s+/g,' '));
 ok('Lista mostra pedidos e cliente da carga', /2 pedidos: 900010, 900011/.test(t)&&/LOJA TESTE A LTDA/.test(t)&&/TRANSPORTES TESTE LTDA/.test(t), t);
 ok('Carga com pedido já agendado oferece Juntar', /Já tem agendamento do pedido 900001/.test(t)&&/Juntar/.test(t));
 if(process.env.SHOT) await p.screenshot({path:'/tmp/agger.png',clip:{x:224,y:280,width:1216,height:360}});
 await p.click('[data-act="ag-focag"][data-v="99112601"]'); await H.dorme(600); /* 29/11: abrir não grava; só o Salvar */ await p.click('dialog.ag-jan [data-act="ag-salvar"]'); await H.dorme(1000); let x=await srv('p900010_900011');
 ok('Agendar cria com os pedidos, cliente, transportadora e itens somados', x&&x.carga==='99112601'&&x.pedidos.join()==='900010,900011'&&x.ehCarga&&/LOJA TESTE A LTDA \/ LOJA TESTE B LTDA/.test(x.cliente)&&x.transp==='TRANSPORTES TESTE LTDA'&&x.itens.find(i=>i.cod==='ZZ0001').pend===384&&x.empresa.cod==='1', JSON.stringify(x).slice(0,400));
 await p.keyboard.press('Escape'); await H.dorme(300); await p.evaluate(()=>{ window.__agend.aba='focco'; __T.go('agendamentos'); }); await H.dorme(500);
 await p.click('[data-act="ag-focag"][data-v="99112602"]'); await H.dorme(600); /* 29/11: abrir não grava; só o Salvar */ await p.click('dialog.ag-jan [data-act="ag-salvar"]'); await H.dorme(1000); x=await srv('p900001'); const z=await srv('p900001_x');
 ok('Juntar completa o agendamento da solicitação (carga, itens, cliente, placa) sem criar outro', x&&x.carga==='99112602'&&x.itens.length===1&&x.itens[0].pend===96&&x.cliente==='CONSTRUTORA TESTE'&&x.placa==='ABC1D23'&&x.status==='aguardando'&&!z, JSON.stringify(x).slice(0,300));
 await p.keyboard.press('Escape'); await H.dorme(300); await p.evaluate(()=>{ window.__agend.aba='focco'; __T.go('agendamentos'); }); await H.dorme(500);
 t=await p.evaluate(()=>document.getElementById('ag-corpo').innerText);
 ok('Depois de agendar e juntar, a aba fica vazia', /Todas as cargas do Focco já estão agendadas/.test(t), t.slice(0,200));
 ok('Sem erros de programa', !erros.length, erros.join(' | '));
 await B.browser.close(); const fa=res.filter(r=>!r.ok).length; console.log(fa?`\n${fa} FALHOU de ${res.length}`:`\nTODOS PASSARAM (${res.length})`); process.exit(fa?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
