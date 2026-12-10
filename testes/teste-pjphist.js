/* 10/12/2026 · "clicar no Tainan e ver todos os valores nas datas correspondentes que foram pagos a eles" (Pagamento dos PJ). Base: teste-pjpagetapas.  Pagamento dos PJ organizado (10/11): etapas que filtram, lista em ordem de etapa, PJ sem valor da hora ou sem horas
   mostra o que falta (e não fecha com R$ 0), "Fechar o valor dos N" só fecha quem está na lista, celular em cartões. Dados inventados. */
const H=require('./harness'); const {seedManut}=require('./manut-seed'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=seedManut(); const D=d.docs;
  d.users['rh@painel-colafix.app']={uid:'uRH',pass:'rh1234',nome:'Stefani RH'}; D['perfis/uRH']={nome:'Stefani RH',usuario:'rh'}; D['acessos/uRH']={perfil:'rh',mods:['rh'],locais:[],ativo:true};
  D['rh/config']={setores:['Produção','Manutenção']};
  const P=[['f1','JOAO PEREIRA TESTE','ZENITH','11122233344',5000,'Produção'],['f2','MARIA OLIVEIRA TESTE','NEXUS','55566677788',4000,'Manutenção'],['f4','ANA SOUZA TESTE','ZENITH','22233344455',4400,'Produção'],['f5','BRUNO LIMA TESTE','NEXUS','33344455566',6000,'Manutenção'],['f6','CARLA DIAS TESTE','ZENITH','44455566677',3800,'Expedição'],['f7','DIEGO ROCHA TESTE','ZENITH','66677788899',0,'Produção'],['f8','EVA MOURA TESTE','ZENITH','77788899900',3000,'Produção']];
  P.forEach(([id,n,e,cpf,s,set],i)=>{ D['rh/dados/funcionarios/'+id]={nome:n,tipo:'PJ',empresa:e,cpf,cnpj:'1234567800019'+i,salario:s,setor:set,funcao:'Operador',status:'Ativo',admissao:'2025-01-10'}; });
  const dias={}; ['16','19','20','21','22','23','26','27','28','29','30'].forEach(x=>{ const k='2026-10-'+x; dias[k]={}; P.forEach(([id,n,e,cpf],i)=>{ if(id==='f7'||id==='f8') return; dias[k][cpf]={p:1,a:1,t:['07:2'+i+':10 PORTARIA','12:01:00 REFEITÓRIO','17:2'+i+':00 PORTARIA']}; }); });
  D['rh/dados/almoco/2026-10']={mes:'2026-10',dias,pessoas:Object.fromEntries(P.map(([id,n,e,cpf])=>[cpf,{n,e}])),imp:[]};
  D['rh/dados/pjpag/2026-10-1']={pid:'2026-10-1',de:'2026-10-01',ate:'2026-10-15',pes:{f4:{st:'pago',fech:{min:4800,vh:20,valor:1600},pago:{data:'2026-10-20',em:'2026-10-20T13:00:00Z'},nota:{num:'321'}},f5:{st:'pago',fech:{min:5000,vh:27.27,valor:2272.5}}}};
  D['rh/dados/pjpag/2026-09-2']={pid:'2026-09-2',de:'2026-09-16',ate:'2026-09-30',pes:{f4:{st:'pago',fech:{min:4000,vh:20,valor:1333.33},pago:{data:'2026-10-05'}}}};
  D['rh/dados/pjpag/2026-10-2']={pid:'2026-10-2',de:'2026-10-16',ate:'2026-10-31',pes:{f4:{st:'pedido',fech:{min:5764,vh:20,valor:1666.67,bruto:1666.67}},f5:{st:'pago',fech:{min:5200,vh:27.27,valor:2363.4,bruto:2363.4}},f6:{st:'fechado',fech:{min:5808,vh:17.27,valor:1468,bruto:1468}}}};
  const B=await H.abrir({viewport:{width:1440,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
  await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'rh','rh1234'); await H.dorme(3000);
  await p.evaluate(()=>{ window.RHPJPag._J.per='2026-10-2'; __T.go('rhpjpag'); }); await H.dorme(2500);
  const srv=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs);


  await p.click('[data-act="pjp-ab"][data-f="f4"]'); await H.dorme(800);
  ok('Botão Pagamentos na ficha do PJ', !!(await p.$('[data-act="pjp-paghist"][data-f="f4"]')));
  await p.click('[data-act="pjp-paghist"][data-f="f4"]'); await H.dorme(1200);
  const t=await p.evaluate(()=>{ const j=document.getElementById('pjp-phj'); return j?j.innerText.replace(/\s+/g,' '):''; });
  const lin=await p.$$eval('#pjp-phj .pjp-pht tbody tr',rs=>rs.map(r=>r.innerText.replace(/\s+/g,' ').trim()));
  ok('Lista os 3 períodos, do mais novo para o mais antigo', lin.length===3&&/16\/10\/2026 a 31\/10/.test(lin[0])&&/01\/10\/2026 a 15\/10/.test(lin[1])&&/16\/09\/2026/.test(lin[2]), JSON.stringify(lin));
  ok('Mostra valor e o dia que foi pago', /R\$\s?1\.600,00.*Pago.*20\/10\/2026/.test(lin[1])&&/NF 321/.test(lin[1])&&/R\$\s?1\.333,33.*05\/10\/2026/.test(lin[2]), JSON.stringify(lin));
  ok('Período ainda não pago aparece sem data', /1\.666,67.*Nota pedida.*—$/.test(lin[0]), lin[0]);
  ok('Totais: pago R$ 2.933,33 e ainda não pago R$ 1.666,67', /Total pago R\$\s?2\.933,33/i.test(t)&&/Ainda não pago R\$\s?1\.666,67/i.test(t), t.slice(0,300));
  await p.screenshot({path:'/home/claude/shots/pjp-hist.png'});
  ok('Sem erros', !er.length, er.join('|'));
  await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
