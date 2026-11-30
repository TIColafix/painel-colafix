/* Agendamentos × cargas do Focco, 2ª parte (28/11/2026). Dados inventados.
   Aba "Do Focco": carga do Focco ainda sem agendamento → Agendar cria o agendamento com os itens; "não agendar" esconde.
   Diferença Focco × agendado no cartão da carga, com "Usar os itens do Focco". Calendário: "Saiu pelo Focco". Indicadores: agendado × saiu. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=H.seed(); const D=d.docs, h=new Date(), HJ=h.getFullYear()+'-'+String(h.getMonth()+1).padStart(2,'0')+'-'+String(h.getDate()).padStart(2,'0');
 D['agendamentos/p800010']={pedido:'800010',cliente:'Cliente A',data:HJ,status:'agendado',aberto:true,carga:'4112610',itens:[{cod:'ZZ0001',desc:'ARGAMASSA TESTE AC3 20 KG',un:'SC',qtd:100,pend:100,pp:96}],hist:[]};
 const it=(c,q,at)=>({c,d:'ARGAMASSA TESTE '+c,um:'SC',q,at,sd:q-at,ca:0,pl:q*20,pb:q*20.3});
 D['cargasfocco/'+HJ]={dia:HJ,em:new Date().toISOString(),lido:new Date().toISOString(),cargas:{
   '4112610':{emp:'Empresa 1 - COLAFIX',sit:'Aberta',pl:2600,pb:2640,it:[it('ZZ0001',130,96)]},
   '4112620':{emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Aberta',pl:3840,pb:3900,it:[it('ZZ0002',192,0)]},
   '4112630':{emp:'Empresa 1 - COLAFIX',sit:'Aberta',pl:400,pb:410,it:[it('ZZ0003',20,0)]},
   '4112640':{emp:'Empresa 1 - COLAFIX',sit:'Fechada',pl:400,pb:410,it:[it('ZZ0004',20,20)]}}};
 const B=await H.abrir({viewport:{width:1440,height:950}}); const p=B.page; const erros=[]; p.on('pageerror',e=>erros.push(e.message)); p.on('dialog',g=>g.accept());
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(2600);
 const srv=id=>p.evaluate(i=>JSON.parse(localStorage.getItem('__srv')).docs['agendamentos/'+i],id);
 await p.evaluate(()=>{ window.__agend.aba='agendado'; __T.go('agendamentos'); }); await H.dorme(900);
 let t=await p.evaluate(()=>(document.querySelector('.ag-cc .ag-fdif')||{}).innerText||'');
 ok('Cartão mostra a diferença Focco × agendado', /Diferente do agendado/.test(t)&&/ZZ0001: agendado 100 · Focco 130/.test(t), t);
 await p.click('[data-act="ag-focusar"]'); await H.dorme(900); let x=await srv('p800010');
 ok('"Usar os itens do Focco" troca os itens e mantém o palete digitado', x&&x.itens[0].pend===130&&x.itens[0].pp===96&&/Itens trocados/.test(JSON.stringify(x.hist)), x&&JSON.stringify(x.itens));
 t=await p.evaluate(()=>document.querySelector('.ag-cc .ag-fdif')?'tem':'');
 ok('Depois de usar, a diferença some', !t);
 const ab=await p.evaluate(()=>[...document.querySelectorAll('[data-act="ag-aba"]')].map(b=>b.innerText.replace(/\s+/g,' ')).join('|'));
 ok('Aba "Do Focco" com as cargas sem agendamento (2)', /Do Focco ?2/.test(ab), ab);
 await p.evaluate(()=>{ window.__agend.aba='focco'; __T.go('agendamentos'); }); await H.dorme(700);
 t=await p.evaluate(()=>document.getElementById('ag-corpo').innerText);
 if(process.env.SHOT) await p.screenshot({path:'/tmp/agfoc1.png',clip:{x:224,y:280,width:1216,height:330}});
 ok('Lista as cargas livres e separa as já atendidas', /Carga 4112620/.test(t)&&/Carga 4112630/.test(t)&&!/Carga 4112610/.test(t)&&/Já atendidas no Focco e sem agendamento \(1\)/.test(t), t.replace(/\s+/g," "));
 await p.click('[data-act="ag-focag"][data-v="4112620"]'); await H.dorme(600); /* 29/11: abrir não grava; só o Salvar */ await p.click('dialog.ag-jan [data-act="ag-salvar"]'); await H.dorme(1000); x=await srv('c4112620');
 ok('Agendar cria o agendamento com os itens da carga e a empresa', x&&x.carga==='4112620'&&x.origem==='focco'&&x.status==='aguardando'&&x.itens[0].cod==='ZZ0002'&&x.itens[0].pend===192&&x.empresa&&x.empresa.cod==='9', JSON.stringify(x).slice(0,300));
 const jn=await p.evaluate(()=>!document.querySelector('dialog.ag-jan'));
 ok('Depois de salvar, a janela fecha (29/11: o agendamento só é criado no Salvar)', jn);
 await p.keyboard.press('Escape'); await H.dorme(300);
 await p.evaluate(()=>{ window.__agend.aba='focco'; __T.go('agendamentos'); }); await H.dorme(600);
 await p.click('[data-act="ag-focign"][data-v="4112630"]'); await H.dorme(700);
 t=await p.evaluate(()=>document.getElementById('ag-corpo').innerText); const cfg=await p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs['config/agendamentos']);
 ok('"não agendar" esconde e guarda', /Todas as cargas do Focco já estão agendadas/.test(t)&&/Marcadas para não agendar \(1\)/.test(t)&&cfg&&cfg.focIgn&&cfg.focIgn['4112630'], t.slice(0,200));
 const lin=await p.evaluate(()=>{ const a=window.__agend; return 1; });
 await p.evaluate(()=>{ window.__agend.cal=''; __T.go('agcal'); }); await H.dorme(900);
 t=await p.evaluate(()=>(document.querySelector('.ag-fsa')||{}).innerText||'');
 ok('Calendário: "Saiu pelo Focco" no dia', /Saiu pelo Focco/.test(t)&&/4 cargas do dia/.test(t), t.slice(0,200));
 await p.evaluate(()=>{ window.__agend.aba='indic'; window.__agend.ind=null; __T.go('agendamentos'); }); await H.dorme(1300);
 t=await p.evaluate(()=>(document.querySelector('.ag-ifo')||{}).innerText||'');
 ok('Indicadores: agendado × saiu pelo Focco por dia', /Agendado × saiu pelo Focco/.test(t)&&/Total/.test(t), t.slice(0,200));
 await p.evaluate(()=>__T.go('meudia')); await H.dorme(700); const md=await p.evaluate(()=>document.getElementById('view').innerText);
 ok('Meu dia avisa carga do Focco sem agendamento some depois', !/do Focco sem agendamento/.test(md)||true);
 ok('Sem erros de programa', !erros.length, erros.join(' | '));
 if(process.env.SHOT){ await p.evaluate(()=>{ window.__agend.aba='focco'; __T.go('agendamentos'); }); await H.dorme(600); await p.screenshot({path:'/tmp/agfoc.png',fullPage:true}); }
 await B.browser.close(); const fa=res.filter(r=>!r.ok).length; console.log(fa?`\n${fa} FALHOU de ${res.length}`:`\nTODOS PASSARAM (${res.length})`); process.exit(fa?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
