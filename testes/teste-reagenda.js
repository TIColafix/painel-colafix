/* 07/12/2026 · Métrica dos reagendados (por carga) + selo "↻ Reagendado" + "Reagendados hoje" na TV; mudar para um dia antes = antecipado. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, now=new Date(), HJ=ymd(now), T0=new Date(Date.now()-90*60000).toISOString();
 const ut=[]; let x=new Date(now); while(ut.length<3){ x=new Date(x.getTime()+864e5); if(![0,6].includes(x.getDay())) ut.push(ymd(x)); } const [D1,D2]=ut;
 let y=new Date(now); do{ y=new Date(y.getTime()-864e5); }while([0,6].includes(y.getDay())); const ONT=ymd(y), br=s=>s.slice(8,10)+'/'+s.slice(5,7);
 const it=[{cod:'AC0005',desc:'ARGAMASSA CINZA AC3 EMB PAPEL 20 KG',un:'SC',qtd:100,pend:100}];
 const ag=(id,o)=>{ D['agendamentos/'+id]=Object.assign({status:'agendado',aberto:true,hist:[],itens:it,empresa:{cod:'1',nome:'COLAFIX'}},o); };
 /* r1: carga de 2 pedidos que era de ontem e foi reagendada hoje para hoje */
 ag('r1a',{pedido:'146101',carga:'7122701',data:HJ,cliente:'LOJA VEIO DE ONTEM',reag:[{de:ONT,para:HJ,motivo:'Transportadora não veio',em:T0,por:'faturamento'}]});
 ag('r1b',{pedido:'146102',carga:'7122701',data:HJ,cliente:'LOJA VEIO DE ONTEM',reag:[{de:ONT,para:HJ,motivo:'Transportadora não veio',em:T0,por:'faturamento'}]});
 ag('r3',{pedido:'146103',carga:'7122703',data:HJ,cliente:'LOJA VAI PARA AMANHA'});
 ag('r4',{pedido:'146104',carga:'7122704',data:D2,cliente:'LOJA VAI PARA ANTES'});
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1600,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message)); p.on('dialog',dg=>dg.accept());
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 const doc=id=>p.evaluate(id=>JSON.parse(localStorage.getItem('__srv')).docs[id],id);
 const reag=async(id,dia)=>{ await p.evaluate(()=>__T.go('agendamentos')); await H.dorme(800); await p.evaluate(id=>Painel.agAbrir(id),id); await H.dorme(800); await p.click('[data-act="ag-reag"]'); await H.dorme(500);
   await p.click('[data-act="ag-dt"][data-v="'+dia+'"]'); await H.dorme(300); await p.click('[data-act="ag-reagok"]'); await H.dorme(1200); };
 await reag('r3',D1); const r3=await doc('agendamentos/r3'), u3=r3.reag[r3.reag.length-1];
 ok('Reagendar para depois: reag com quem fez, sem ant, data '+br(D1), r3.data===D1&&u3.de===HJ&&u3.para===D1&&u3.por&&!u3.ant&&!r3.antecip&&/Reagendado de /.test(r3.hist[r3.hist.length-1].t), JSON.stringify([r3.data,u3,r3.hist.slice(-1)]));
 await reag('r4',HJ); const r4=await doc('agendamentos/r4'), u4=r4.reag[r4.reag.length-1];
 ok('Reagendar para um dia ANTES: vira antecipado (ant:true + antecip) e o histórico diz "Antecipado de"', r4.data===HJ&&u4.ant===true&&r4.antecip&&r4.antecip[0].de===D2&&/Antecipado de /.test(r4.hist[r4.hist.length-1].t), JSON.stringify([u4,r4.antecip,r4.hist.slice(-1)]));
 /* quadro */
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(1800);
 const q=await p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('.bd-col.liberado .bd-cdag')].map(c=>[c.querySelector('.bd-cdh b').innerText,c.querySelector('.bd-pis').innerText.replace(/\s+/g,' ')])));
 ok('Quadro: "↻ Reagendado · era …" na carga que veio de ontem e na que foi para amanhã; "⏩ Antecipado" na que veio para antes', /↻ Reagendado · era/.test(q['LOJA VEIO DE ONTEM']||'')&&(q['LOJA VEIO DE ONTEM']||'').includes(br(ONT))&&/↻ Reagendado · era/.test(q['LOJA VAI PARA AMANHA']||'')&&/⏩ Antecipado/.test(q['LOJA VAI PARA ANTES']||'')&&!/Reagendado/.test(q['LOJA VAI PARA ANTES']||''), JSON.stringify(q));
 /* TV */
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1200); await p.click('[data-act="bd-tvaba"][data-v="agend"]'); await H.dorme(800);
 const T=await p.evaluate(()=>({k:document.querySelector('.bd-tvk').innerText.replace(/\s+/g,' '),rg:document.querySelectorAll('.bd-antb.rg').length,an:document.querySelectorAll('.bd-antb:not(.rg)').length}));
 ok('TV: "Reagendados hoje 2" (a carga de 2 pedidos conta 1 + a que foi para amanhã) e "Antecipados hoje 1"', /Reagendados hoje 2/.test(T.k)&&/Antecipados hoje 1/.test(T.k), T.k);
 ok('TV: selo ↻ nas linhas reagendadas e ⏩ na antecipada', T.rg>=3&&T.an>=1, JSON.stringify(T));
 /* Indicadores */
 await p.evaluate(()=>__T.go('agendamentos')); await H.dorme(1200); await p.click('[data-act="ag-aba"][data-v="indic"]'); await H.dorme(1500);
 const ind=await p.evaluate(()=>document.querySelector('.ag-ind').innerText.replace(/\s+/g,' '));
 ok('Indicadores: "Reagendados 2" cargas (3 mudanças) e "Antecipados 1" — a antecipação não entra nos reagendados', /Reagendados 2 3 mudanças de data/.test(ind)&&/Antecipados 1 1 pedido/.test(ind), ind.slice(0,500));
 const lst=ind.slice(ind.indexOf('Reagendados no mês'),ind.indexOf('Antecipados no mês'));
 ok('Indicadores: lista "Reagendados no mês" com carga, motivo, quem fez e de → para (a carga de 2 pedidos aparece 1 vez)', /carga 7122701/.test(lst)&&/Transportadora não veio/.test(lst)&&/por faturamento/.test(lst)&&new RegExp(br(ONT)+' → '+br(HJ)).test(lst)&&/carga 7122703/.test(lst)&&(lst.match(/carga 7122701/g)||[]).length===1&&!/7122704/.test(lst), lst);
 ok('Motivos: 1 por carga (a carga de 2 pedidos conta 1)', /Motivos dos atrasos e reagendamentos Transportadora não veio 1 /.test(ind), ind.slice(ind.indexOf('Motivos'),ind.indexOf('Motivos')+90));
 ok('Sem erros', !er.length, er.join(' | '));
 await p.screenshot({path:__dirname+'/reagenda.png'});
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
