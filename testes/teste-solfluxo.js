/* 29/11/2026 · solicitações: o pedido fica esperando a carga do Focco (sem PDF), "Copiar pedidos" para montar a carga,
   e a carga do Focco mostra no Agendamentos quem pediu e para quando. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), AM=ymd(new Date(Date.now()+2*864e5)), t=new Date().toISOString();
 D['config/bordo']={reps:[{id:'r1',nome:'Rep Teste',reg:'Sul',tel:'51999990000',tok:'tok-teste-0000000000001',ativo:true}],lim:{mix:60,fat:30,carr:60,fim:30}};
 D['bordosol/s1']={peds:['900001','900002'],cli:'CLIENTE SEM CARGA',repId:'r1',repNome:'Rep Teste',st:'recebido',aberto:true,origem:'link',recebido:t,prazoConf:HJ+'T12:00:00',prazoCarr:AM,quer:{dia:AM,turno:'manhã'},hist:[]};
 D['bordosol/s2']={peds:['800001'],cli:'CLIENTE COM CARGA',repId:'r1',repNome:'Rep Teste',st:'avaliacao',aberto:true,origem:'painel',recebido:t,prazoConf:HJ+'T12:00:00',prazoCarr:AM,quer:{dia:AM},hist:[]};
 D['agendamentos/p800001']={pedido:'800001',pedidos:['800001'],cliente:'CLIENTE COM CARGA',carga:'7001',status:'aguardando',aberto:true,data:'',itens:[{cod:'ZZ0001',desc:'PRODUTO',un:'SC',qtd:96,pend:96,pp:96,saldo:500}],hist:[],criadoEm:t};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1440,height:950}}); const p=B.page; const erros=[]; p.on('pageerror',e=>erros.push(e.message)); p.on('dialog',x=>x.accept());
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(1200);
 let tx=await p.evaluate(()=>document.getElementById('view').innerText);
 ok('Sem carga: diz para montar a carga no Focco (sem falar em PDF)', /Falta montar a carga no Focco/.test(tx)&&!/PDF do Focco|importe o PDF/i.test(tx), tx.slice(0,300));
 ok('Com a carga do Focco: diz que a carga chegou e para marcar o dia', /Carga 7001 chegou do Focco/.test(tx), '');
 ok('Não tem mais "Marcar o dia aqui" (o dia é marcado na carga)', !/Marcar o dia aqui/.test(tx), '');
 await p.click('[data-act="bd-s-cpall"]'); await H.dorme(400);
 ok('"Copiar pedidos sem carga" copia só os que ainda não têm carga, separados por vírgula', await p.evaluate(()=>window.__bdCopiado)==='900001,900002', await p.evaluate(()=>window.__bdCopiado));
 await p.click('[data-act="bd-s-cpp"][data-v="s1"]'); await H.dorme(300);
 ok('"Copiar pedidos" do cartão', await p.evaluate(()=>window.__bdCopiado)==='900001,900002', '');
 /* nova solicitação pelo faturamento com o dia que precisa */
 await p.click('[data-act="bd-n-abre"]'); await H.dorme(300); await p.fill('#bd-n-ped','910001 910002 '); await H.dorme(300); await p.selectOption('#bd-n-rep','r1'); await p.fill('#bd-n-dia',AM); await p.dispatchEvent('#bd-n-dia','change');
 await p.click('[data-act="bd-n-ok"]'); await H.dorme(1200);
 const srv=await p.evaluate(()=>JSON.parse(localStorage.getItem('__srv'))); const nv=Object.entries(srv.docs).find(([k,v])=>k.startsWith('bordosol/')&&(v.peds||[]).includes('910001'));
 ok('Nova solicitação do faturamento guarda pedidos, representante e o dia que precisa', nv&&nv[1].repNome==='Rep Teste'&&nv[1].quer&&nv[1].quer.dia===AM, nv&&JSON.stringify(nv[1]).slice(0,200));
 /* no Agendamentos, a carga mostra a solicitação */
 await p.evaluate(()=>__T.go('agendamentos')); await H.dorme(1200);
 tx=await p.evaluate(()=>document.getElementById('view').innerText);
  ok('No Agendamentos a carga mostra quem pediu e para quando', /Solicitado por Rep Teste em \d\d\/\d\d · precisa/.test(tx), (tx.match(/Solicitação[^\n]*/)||[''])[0]);

 /* colunas: recebidas → carga montada (robô achou a carga ou arrastada) → confirmada */
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(900);
 const col=id=>p.evaluate(i=>{ const c=document.getElementById('bd-cd-'+i); const z=c&&c.closest('[data-bd-drop]'); return z?z.dataset.bdDrop:''; },id);
 ok('Colunas: sem carga em Recebidas; com a carga do Focco em Carga montada', await col('s1')==='rec'&&await col('s2')==='carga', (await col('s1'))+'/'+(await col('s2')));
 await p.dragAndDrop('#bd-cd-s1','[data-bd-drop="carga"]'); await H.dorme(1000);
 const s1=(await p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')))).docs['bordosol/s1'];
 ok('Arrastar para Carga montada grava montada e muda de coluna', s1.montada===true&&await col('s1')==='carga', JSON.stringify({m:s1.montada,c:await col('s1')}));
 ok('"Copiar pedidos sem carga" não pega mais a que foi para Carga montada', !(await p.evaluate(()=>document.querySelector('[data-act="bd-s-cpall"]')))||!/900001/.test(await p.evaluate(async()=>{ document.querySelector('[data-act="bd-s-cpall"]').click(); await new Promise(r=>setTimeout(r,300)); return window.__bdCopiado; })), '');
 ok('Sem erros', !erros.length, erros.join(' | '));
 await B.browser.close(); const f=res.filter(x=>!x.ok).length; console.log(f?f+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(f?1:0); })();
