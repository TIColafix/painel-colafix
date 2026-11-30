/* Agendamentos · pedidos de 29/11/2026 (lista do faturamento). Dados inventados.
   1 uma conta só de estoque (cartão, janela, Análise); 2 "Agendados sem material"; 3 idade do saldo; 4 "Analisar" não grava + Devolver para Do Focco;
   5 acima do maior veículo + veículo novo; 7 carga parcial; 8 frete do robô; 9 carga não encontrada na última leitura. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), t=new Date().toISOString(), velho=new Date(Date.now()-6*864e5).toISOString();
 const it=(cod,q)=>({cod,desc:'PRODUTO '+cod+' 20 KG',un:'SC',qtd:q,pend:q,pp:96,saldo:0});
 D['pcpbase/itens']={l:{XX0001:{d:'PRODUTO XX0001 20 KG',a3:942,a30:0},YY0001:{d:'PRODUTO YY0001 20 KG',a3:0,a30:0},ZZ0001:{d:'PRODUTO ZZ0001 20 KG',a3:99999,a30:0}},atual:{SALDO:velho},em:velho};
 D['agendamentos/p700001']={pedido:'700001',pedidos:['700001'],cliente:'CLIENTE A',carga:'51',status:'agendado',aberto:true,data:HJ,itens:[it('XX0001',846)],hist:[],criadoEm:t};
 D['agendamentos/p700002']={pedido:'700002',pedidos:['700002'],cliente:'CLIENTE B',carga:'52',status:'aguardando',aberto:true,data:'',itens:[it('XX0001',200),it('YY0001',50)],hist:[],criadoEm:t};
 const gi=(c,q,kg)=>({c,d:'PRODUTO '+c+' 20 KG',um:'SC',q,at:0,sd:q,ca:0,kg});
 D['cargasfocco/gerenciar']={lido:t,em:t,cargas:{
   '61':{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Aberta',fat:'Não faturada',transp:'TRANSPORTES TESTE LTDA',frete:'FOB',pl:35000,peds:[{n:'710001',cli:'CLIENTE PESADO',it:[gi('ZZ0001',1750,35000)]}]},
   '62':{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Aberta',fat:'Não faturada',transp:'',frete:'CIF',pl:400,naoEnc:new Date(Date.now()-3600e3).toISOString(),peds:[{n:'720001',cli:'CLIENTE SUMIU',it:[gi('ZZ0001',20,400)]}]}}};
 D['config/bordo']={reps:[{id:'r1',nome:'Rep Teste',tok:'tok-teste-00000000000000001',ativo:true}]};
 D['bordosol/s1']={peds:['710001','710002'],cli:'CLIENTE PESADO',repId:'r1',repNome:'Rep Teste',st:'recebido',aberto:true,origem:'link',recebido:t,prazoConf:HJ+'T12:00:00',prazoCarr:HJ,hist:[]};
 const B=await H.abrir({viewport:{width:1440,height:950}}); const p=B.page; const erros=[]; p.on('pageerror',e=>erros.push(e.message));
 let resp=true; p.on('dialog',g=>{ resp?g.accept():g.dismiss(); });
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(2600);
 await p.evaluate(()=>{ __T.go('agsol'); }); await H.dorme(700); /* carrega as solicitações */
 await p.evaluate(()=>{ window.__agend.aba='quadro'; __T.go('agendamentos'); }); await H.dorme(1200);
 const srv=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs);
 /* 0 · sem saldo (padrão, 29/11 22:51): só o somatório dos agendados */
 const s0=await p.evaluate(()=>{ const c=[...document.querySelectorAll('.agq-c')].find(e=>/700002/.test(e.innerText)); return {card:c?c.innerText.replace(/\s+/g,' '):'', k:[...document.querySelectorAll('.ag-kpi')].map(e=>e.innerText.replace(/\s+/g,' ')).join(' | '), an:!!document.querySelector('[data-act="ag-analise"]'), hl:(document.querySelector('.ag-hl')||{}).innerText||''}; });
 ok('Sem saldo: nada de "falta", sem Análise e sem idade do saldo', !/falta/i.test(s0.card)&&!s0.an&&!/Saldo de/.test(s0.hl)&&!/sem material/.test(s0.k), JSON.stringify(s0).slice(0,300));
 ok('Sem saldo: número "Agendado hoje" com o somatório', /Agendado hoje/.test(s0.k), s0.k);
 await p.evaluate(()=>{ const b=[...document.querySelectorAll('[data-act="ag-abrir"]')].find(e=>e.dataset.v==='p700002'); b.click(); }); await H.dorme(800);
 const j0=await p.evaluate(()=>document.querySelector('dialog.ag-jan').textContent.replace(/\s+/g,' '));
 ok('Sem saldo: janela sem Disponível nem Falta', !/Disponível/.test(j0)&&!/Falta \d/.test(j0)&&/Sem saldo de estoque por enquanto/.test(j0), '');
 await p.keyboard.press('Escape'); await H.dorme(300);
 await p.evaluate(()=>{ window.__agend.cfg.usarSaldo=true; window.__agend._pl=null; __T.go('agendamentos'); }); await H.dorme(800);
 /* 1 · a mesma falta no cartão, na janela e na Análise */
 const card=await p.evaluate(()=>{ const c=[...document.querySelectorAll('.agq-c')].find(e=>/700002/.test(e.innerText)); return c?c.innerText.replace(/\s+/g,' '):''; });
 ok('Cartão lista todas as faltas ("falta XX0001 +1")', /falta XX0001 \+1/.test(card), card);
 await p.evaluate(()=>{ const b=[...document.querySelectorAll('[data-act="ag-abrir"]')].find(e=>e.dataset.v==='p700002'); b.click(); }); await H.dorme(800);
 let jt=await p.evaluate(()=>document.querySelector('dialog.ag-jan').textContent.replace(/\s+/g,' '));
 ok('Janela explica o saldo: base − reservados (quais pedidos) = disponível', /Base 942 − 846 reservados \(700001[^)]*\) = 96 disponíveis/.test(jt), (jt.match(/Base 942[^·]*/)||[''])[0]);
 ok('Janela mostra Falta 104 (XX0001) e Falta 50 (YY0001)', /Falta 104/.test(jt)&&/Falta 50/.test(jt), '');
 await p.keyboard.press('Escape'); await H.dorme(300);
 await p.evaluate(()=>{ const b=document.querySelector('[data-act="ag-analise"]'); b&&b.click(); }); await H.dorme(800);
 const an=await p.evaluate(()=>{ const j=document.querySelector('dialog.ag-jan'); return j?j.innerText.replace(/\s+/g,' '):''; });
 ok('Análise diz a mesma coisa (700002: XX0001 104, YY0001 50)', /700002 \(XX0001 104, YY0001 50\)/.test(an), (an.match(/Ainda sem material[^.]*|Nenhum pedido esperando data[^.]*/)||[''])[0]);
 await p.keyboard.press('Escape'); await H.dorme(300);
 /* 2 · card do topo */
 const k=await p.evaluate(()=>[...document.querySelectorAll('.ag-kpi')].map(e=>e.innerText.replace(/\s+/g,' ')).find(x=>/sem material/.test(x))||'');
 ok('Card "Agendados sem material" com "+N esperando data sem material"', /Agendados sem material/.test(k)&&/\+1 esperando data sem material/.test(k), k);
 /* 3 · idade do saldo */
 await p.evaluate(()=>__T.go('agendamentos')); await H.dorme(500); const hl=await p.evaluate(()=>(document.querySelector('.ag-hl')||{}).innerText||'');
 ok('Cabeçalho mostra a idade do saldo ("Saldo de N dias atrás", laranja ou vermelho)', /Saldo de [56] dias atrás/.test(hl), hl);
 /* 5 · acima do maior veículo + 8 frete + 7 carga parcial (cartão do Focco) */
 const c61=await p.evaluate(()=>{ const c=[...document.querySelectorAll('.agq-c')].find(e=>/Carga 61/.test(e.innerText)); return c?c.innerText.replace(/\s+/g,' '):''; });
 ok('Cartão da carga: cliente primeiro, "não lido" no que o robô não traz', /^CLIENTE PESADO/.test(c61.replace(/^do Focco ?/,''))||/CLIENTE PESADO/.test(c61.split('Cidade/UF')[0]), c61);
 ok('Cartão mostra "Cidade/UF: não lido · Rep.: Rep Teste"', /Cidade\/UF: não lido · Rep\.: Rep Teste/.test(c61), c61);
 ok('Selo "Acima do maior veículo" (35 t > carreta 30 t)', /Acima do maior veículo/.test(c61), c61);
 ok('Frete do robô no cartão (FOB)', /\bFOB\b/.test(c61), c61);
 ok('Carga parcial: avisa o pedido da solicitação que ficou fora', /carga parcial: faltam os pedidos 710002/.test(c61), c61);
 /* 9 · carga sumida não é apagada */
 const c62=await p.evaluate(()=>{ const c=[...document.querySelectorAll('.agq-c')].find(e=>/Carga 62/.test(e.innerText)); return c?c.innerText.replace(/\s+/g,' '):''; });
 ok('Carga que sumiu da leitura continua, marcada "não encontrada na última leitura"', /não encontrada na última leitura/.test(c62), c62);
 /* 4 · Analisar não grava */
 const n0=Object.keys(await srv()).filter(k=>k.startsWith('agendamentos/')).length;
 await p.click('[data-act="ag-focag"][data-v="61"]'); await H.dorme(800);
 jt=await p.evaluate(()=>document.querySelector('dialog.ag-jan').textContent.replace(/\s+/g,' '));
 ok('Abrir "Analisar" não grava nada', Object.keys(await srv()).filter(k=>k.startsWith('agendamentos/')).length===n0&&/ainda não salvo/i.test(jt), jt.slice(0,160));
 ok('Janela mostra o Focco com a hora da leitura e "não lido"', /Focco · lido às (\d\d\/\d\d )?\d\d:\d\d/.test(jt)&&/Frete: FOB/.test(jt)&&/não lido/.test(jt), (jt.match(/Focco · lido[^]*?NF: não lido/)||[''])[0]);
 await p.selectOption('#ag-veic','TOCO'); await H.dorme(400);
 jt=await p.evaluate(()=>document.querySelector('dialog.ag-jan #ag-totp').innerText.replace(/\s+/g,' '));
 ok('Escolher veículo: "Passa X kg … do toco" e o maior veículo', /Passa .* do toco/.test(jt)&&/Acima do maior veículo/.test(jt), jt);
 resp=false; await p.keyboard.press('Escape'); await H.dorme(400);
 ok('Com alteração, Esc pergunta "Descartar alterações?" (Cancelar mantém aberta)', await p.evaluate(()=>!!document.querySelector('dialog.ag-jan')), '');
 resp=true; await p.keyboard.press('Escape'); await H.dorme(400);
 ok('Descartar fecha e não grava', !(await p.evaluate(()=>!!document.querySelector('dialog.ag-jan')))&&Object.keys(await srv()).filter(k=>k.startsWith('agendamentos/')).length===n0, '');
 /* salvar cria; devolver volta para Do Focco */
 await p.click('[data-act="ag-focag"][data-v="61"]'); await H.dorme(800); await p.click('dialog.ag-jan [data-act="ag-salvar"]'); await H.dorme(1000);
 let x=(await srv())['agendamentos/p710001'];
 ok('Salvar cria o agendamento (com o retrato do Focco para comparar depois)', x&&x.status==='aguardando'&&x.origem==='focco'&&x.focSnap&&x.focSnap.it.ZZ0001===1750, x&&JSON.stringify(x).slice(0,200));
 await p.evaluate(()=>{ const b=[...document.querySelectorAll('[data-act="ag-abrir"]')].find(e=>e.dataset.v==='p710001'); b&&b.click(); }); await H.dorme(800);
 await p.click('dialog.ag-jan [data-act="ag-devolver"]'); await H.dorme(1000);
 x=(await srv())['agendamentos/p710001'];
 ok('"Devolver para Do Focco" registra no histórico e a carga volta para a lista', x&&x.status==='devolvido'&&/Devolvido/.test(JSON.stringify(x.hist))&&await p.evaluate(()=>[...document.querySelectorAll('[data-act="ag-focag"]')].some(b=>b.dataset.v==='61')), x&&x.status);
 /* 5 · veículo novo em Ajustes */
 await p.click('[data-act="ag-ajustes"]'); await H.dorme(500); await p.click('[data-act="ag-vadd"]'); await H.dorme(200);
 await p.evaluate(()=>{ const tr=[...document.querySelectorAll('.ag-vt tbody tr')].pop(); tr.querySelector('[data-f="nome"]').value='Bitrem'; tr.querySelector('[data-f="pal"]').value='48'; tr.querySelector('[data-f="kg"]').value='37000'; });
 await p.click('[data-act="ag-ajsalvar"]'); await H.dorme(800);
 const vs=((await srv())['config/agendamentos']||{}).veics||[];
 ok('Ajustes: "+ Adicionar veículo" grava o Bitrem', vs.some(v=>v.nome==='Bitrem'&&v.kg===37000&&v.pal===48), JSON.stringify(vs.map(v=>v.nome)));
 const c61b=await p.evaluate(()=>{ const c=[...document.querySelectorAll('.agq-c')].find(e=>/Carga 61/.test(e.innerText)); return c?c.innerText:''; });
 ok('Com o Bitrem (37 t), a carga de 35 t não fica mais acima do maior veículo', c61b&&!/Acima do maior veículo/.test(c61b), c61b.replace(/\s+/g,' '));
 ok('Sem erros', !erros.length, erros.join(' | '));
 await B.browser.close(); const f=res.filter(x=>!x.ok).length; console.log(f?f+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(f?1:0); })();
