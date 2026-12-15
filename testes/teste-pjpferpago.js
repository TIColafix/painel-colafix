/* Pagamento dos PJ (01/12): feriado marcado "pago" mas que a pessoa trabalhou (07:48 às 12:29) conta só as horas trabalhadas × 1,5,
   não o dia cheio × 1,5 (foto: 13h12). Dados inventados. */
const H=require('./harness'); const {seedManut}=require('./manut-seed');
const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=seedManut(); const D=d.docs;
  d.users['rh@painel-colafix.app']={uid:'uRH',pass:'rh1234',nome:'Stefani RH'}; D['perfis/uRH']={nome:'Stefani RH',usuario:'rh'}; D['acessos/uRH']={perfil:'rh',mods:['rh'],locais:[],ativo:true};
  D['rh/config']={setores:['Manutenção'],pjPag:{ini:'08:00',fim:'18:00',intv:72,tol:5,fds:1.5,antes:false}};
  D['config/feriados']={lista:[{data:'2026-11-20',nome:'Dia da Consciência Negra',tipo:'nacional'}]};
  D['rh/dados/funcionarios/f1']={nome:'PESSOA TESTE',tipo:'PJ',empresa:'NEXUS',cpf:'11122233344',cnpj:'12345678000190',setor:'Manutenção',funcao:'Ajudante',status:'Ativo',admissao:'2025-01-10',pjPag:{vh:20}};
  D['rh/dados/almoco/2026-11']={mes:'2026-11',dias:{'2026-11-20':{'11122233344':{p:1,t:['07:48:00 PORTARIA','12:29:00 PORTARIA']}},'2026-11-19':{'11122233344':{p:1,t:['08:00:00 PORTARIA','17:00:00 PORTARIA']}}},pessoas:{'11122233344':{n:'PESSOA TESTE',e:'NEXUS'}},imp:[]};
  D['rh/dados/pjpag/2026-11-2']={pid:'2026-11-2',pes:{f1:{aj:{'2026-11-20':{fer:false,pago:true}}}}};
  const B=await H.abrir({viewport:{width:1440,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
  await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'rh','rh1234'); await H.dorme(3000);
  await p.evaluate(()=>{ const J=window.RHPJPag._J; J.per='2026-11-2'; J.aba='lista'; __T.go('rhpjpag'); window.Painel.render(); }); await H.dorme(2500);
  await p.evaluate(()=>{ const J=window.RHPJPag._J; J.ab='f1'; J.tab='horas'; window.Painel.render(); }); await H.dorme(1200);
  const dia=async n=>{ const g=await p.evaluate(()=>(document.querySelector('.pjp-g')||{}).innerText||''); return (g.match(new RegExp(n+'[\\s\\S]{0,400}'))||[''])[0].replace(/\n/g,' | '); };
  let f=await dia('Sex 20/11');
  ok('Feriado marcado pago e trabalhado: 4h00 × 1,5 = 6h00 (não 13h12; 15/12: saiu 12:29, do almoço só saem 29 min)', /6h00/.test(f)&&/4h00\s*×\s*1,5/.test(f)&&/desconta só 29 min/.test(f)&&!/13h12/.test(f), f);
  ok('Mostra que a marca de pago não vale porque trabalhou', /mas trabalhou/.test(f)&&/tirar a marca/.test(f), f);
  ok('Sem erros', !er.length, er.join(' | '));
  const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); await B.browser.close(); process.exit(fl?1:0); })();
