/* 04/12/2026 · "não puxou todos os pedidos": pedido que o faturamento junta depois na carga do Focco entra no agendamento (com os itens,
   se os itens ainda eram os do Focco). Pedido que sai do Focco só fica anotado. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T=m=>new Date(Date.now()-m*60000).toISOString();
 const gi=(c,q)=>({c,d:'ARGAMASSA '+c,q,ca:0,at:0,um:'SC'});
 D['cargasfocco/gerenciar']={lido:T(1),em:T(1),cargas:{'0312202399':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[
   {n:'170001',cli:'CLIENTE UM',it:[gi('AC0005',96)]},{n:'170002',cli:'CLIENTE DOIS',it:[gi('AC0003',48)]},{n:'170003',cli:'CLIENTE TRES',it:[gi('AC0001',96)]}]},
  '0312202398':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[{n:'170010',cli:'CLIENTE MEXIDO',it:[gi('AC0005',48)]}]}}};
 const it=(c,q)=>({cod:c,desc:'ARGAMASSA '+c,un:'SC',qtd:q,atend:0,canc:0,pend:q,valor:0});
 D['agendamentos/a1']={pedido:'170001, 170002',pedidos:['170001','170002'],ehCarga:true,carga:'0312202399',empresa:{cod:'9',nome:'FIXCOL'},cliente:'CLIENTE UM / CLIENTE DOIS',status:'agendado',aberto:true,data:HJ,
   itens:[it('AC0005',96),it('AC0003',48)],focSnap:{it:{AC0005:96,AC0003:48},pl:0},hist:[]};
 D['agendamentos/a2']={pedido:'170010, 170011',pedidos:['170010','170011'],ehCarga:true,carga:'0312202398',empresa:{cod:'9',nome:'FIXCOL'},cliente:'CLIENTE MEXIDO',status:'agendado',aberto:true,data:HJ,
   itens:[it('AC0005',48),it('AC0099',10)],focSnap:{it:{AC0005:48},pl:0},hist:[]};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1700,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(4500);
 const doc=id=>p.evaluate(id=>JSON.parse(localStorage.getItem('__srv')).docs['agendamentos/'+id],id);
 const a1=await doc('a1'), a2=await doc('a2');
 ok('Pedido novo da carga (170003) entra no agendamento, no quadro', JSON.stringify(a1.pedidos)===JSON.stringify(['170001','170002','170003'])&&/170003/.test(a1.pedido), JSON.stringify(a1.pedidos));
 ok('Itens ainda eram os do Focco: passam a ser os de agora (AC0001 entra)', (a1.itens||[]).some(i=>i.cod==='AC0001'&&i.pend===96)&&(a1.itens||[]).length===3, JSON.stringify((a1.itens||[]).map(i=>i.cod+':'+i.pend)));
 ok('Fica no histórico', (a1.hist||[]).some(h=>/entrou na carga o pedido 170003/.test(h.t)&&/itens atualizados/.test(h.t)), JSON.stringify(a1.hist));
 ok('Pedido que saiu do Focco (170011) continua, com aviso, e itens mexidos à mão não mudam', a2.pedidos.includes('170011')&&(a2.hist||[]).some(h=>/170011/.test(h.t)&&/não está mais na carga/.test(h.t))&&(a2.itens||[]).some(i=>i.cod==='AC0099'), JSON.stringify({p:a2.pedidos,h:a2.hist,i:(a2.itens||[]).map(i=>i.cod)}));
 await p.evaluate(()=>__T.go('agcal')); await H.dorme(800); await p.evaluate(()=>__T.go('agsol')); await H.dorme(3000);
 const a2b=await doc('a2'); ok('O aviso de pedido que saiu não se repete a cada leitura', (a2b.hist||[]).filter(h=>/170011/.test(h.t)).length===1, (a2b.hist||[]).length);
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
