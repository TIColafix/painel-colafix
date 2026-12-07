/* 07/12/2026 · "Antecipar para hoje" no quadro dos Agendamentos + métrica "Antecipados" (Indicadores e TV). Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, now=new Date(), HJ=ymd(now), T0=new Date(Date.now()-90*60000).toISOString();
 let x=new Date(now); do{ x=new Date(x.getTime()+864e5); }while([0,6].includes(x.getDay())); const D1=ymd(x), br=s=>s.slice(8,10)+'/'+s.slice(5,7);
 const it=[{cod:'AC0005',desc:'ARGAMASSA CINZA AC3 EMB PAPEL 20 KG',un:'SC',qtd:100,pend:100}];
 const ag=(id,o)=>{ D['agendamentos/'+id]=Object.assign({status:'agendado',aberto:true,hist:[],itens:it,empresa:{cod:'9',nome:'FIXCOL'}},o); };
 ag('a1',{pedido:'170476',carga:'0712202614',data:D1,cliente:'JR COM DE CIMENTO'}); ag('a2',{pedido:'170477',carga:'0712202614',data:D1,cliente:'JR COM DE CIMENTO'});
 ag('b1',{pedido:'170500',carga:'0712202699',data:HJ,cliente:'LOJA DE HOJE'});
 ag('b2',{pedido:'180001',carga:'0712202700',data:D1,cliente:'LOJA DA SOLICITACAO',origem:'solicitacao',solId:'s1'});
 D['bordosol/s1']={st:'liberado',aberto:true,peds:['180001'],cli:'LOJA DA SOLICITACAO',repNome:'REP TESTE',recebido:T0,criado:T0,lib:{dia:D1,hora:'',agId:'b2',em:T0,por:'x'},hist:[]};
 D['bordo/n1']={dia:HJ,ord:1,placa:'MEO1I86',mot:'EDELMAR',cli:'JR COM',peds:['170476','170477'],carga:'712202614',cheg:T0,et:{},agKind:'antecipado',agData:D1,agIds:['a1','a2'],veic:'carreta',tipo:'carrega'};
 /* "uma de amanhã já carregou": c1 carregou hoje e continua com a data de amanhã (antes desta versão); c2 é de amanhã e o caminhão nº 2 vai finalizar hoje */
 ag('c1',{pedido:'190001',carga:'0712202801',data:D1,cliente:'JA CARREGOU',status:'carregado',aberto:false,carregadoEm:T0,carregadoDia:HJ,fechadoEm:T0});
 ag('c2',{pedido:'190002',carga:'0712202802',data:D1,cliente:'VAI CARREGAR HOJE'});
 D['bordo/n2']={dia:HJ,ord:2,placa:'ABC1D23',mot:'JOAO',cli:'VAI CARREGAR HOJE',peds:['190002'],carga:'712202802',cheg:T0,et:{mix:T0,fat:T0,carr:T0},agKind:'sem',agIds:[],veic:'truck',tipo:'carrega',pernNao:true};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1600,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message)); p.on('dialog',dg=>dg.accept());
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 const doc=id=>p.evaluate(id=>JSON.parse(localStorage.getItem('__srv')).docs[id],id);
 await H.dorme(1500);
 const c1=await doc('agendamentos/c1'); ok('A que já carregou hoje com data de amanhã é acertada sozinha: data hoje, antecipado automático', c1.data===HJ&&c1.antecip&&c1.antecip[0].auto===true&&c1.antecip[0].de===D1&&/automático/.test(c1.hist[c1.hist.length-1].t), JSON.stringify([c1.data,c1.antecip]));
 /* antes: TV do diário mostra o nº 1 "para amanhã" */
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1200); await p.click('[data-act="bd-tvaba"][data-v="diario"]'); await H.dorme(700);
 const lin1=()=>p.evaluate(()=>{ const r=[...document.querySelectorAll('tr')].find(r=>/EDELMAR/.test(r.innerText)); return r?{ag:r.querySelector('td.ag').innerText.replace(/\s+/g,' '),t:r.innerText.replace(/\s+/g,' ')}:null; });
 const L0=await lin1(); ok('Antes: o nº 1 veio antes ("Agendado p/ '+br(D1)+'") e fica para amanhã', L0&&/Agendado p\/ /.test(L0.ag)&&/amanh/.test(L0.t), JSON.stringify(L0));
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(2000);
 const bts=await p.evaluate(()=>[...document.querySelectorAll('.bd-col.liberado .bd-cd')].map(c=>c.querySelector('.bd-cdh b').innerText+':'+!!c.querySelector('[data-act="bd-agant"],[data-act="bd-s-ant"]')));
 ok('Botão "Antecipar para hoje" só em quem está para depois de hoje', bts.includes('JR COM DE CIMENTO:true')&&bts.includes('LOJA DE HOJE:false')&&bts.includes('LOJA DA SOLICITACAO:true'), JSON.stringify(bts));
 await p.click('.bd-col.liberado .bd-cdag:has-text("JR COM") [data-act="bd-agant"]'); await H.dorme(1200);
 const a1=await doc('agendamentos/a1'), a2=await doc('agendamentos/a2');
 ok('Os 2 pedidos da carga 712202614 foram para hoje', a1.data===HJ&&a2.data===HJ, a1.data+' '+a2.data);
 ok('Fica registrado: antecip (era '+br(D1)+', por quem) + histórico', a1.antecip&&a1.antecip[0].de===D1&&a1.antecip[0].por&&/Antecipado para hoje \(era /.test(a1.hist[a1.hist.length-1].t), JSON.stringify([a1.antecip,a1.hist.slice(-1)]));
 ok('No reag vai com ant:true (não conta como reagendamento)', a1.reag&&a1.reag[a1.reag.length-1].ant===true, JSON.stringify(a1.reag));
 ok('O cartão mostra "⏩ Antecipado · era …" e o botão some', await p.evaluate(()=>{ const c=[...document.querySelectorAll('.bd-col.liberado .bd-cdag')].find(c=>/JR COM/.test(c.innerText)); return !!c&&/⏩ Antecipado · era/.test(c.innerText)&&!c.querySelector('[data-act="bd-agant"]'); }));
 await p.click('.bd-col.liberado [data-act="bd-s-ant"]'); await H.dorme(1200);
 const s1=await doc('bordosol/s1'), b2=await doc('agendamentos/b2');
 ok('Solicitação: o dia e o agendamento dela vão para hoje', s1.lib.dia===HJ&&b2.data===HJ&&b2.antecip&&b2.antecip.length===1, JSON.stringify([s1.lib.dia,b2.data]));
 /* TV */
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1200); await p.click('[data-act="bd-tvaba"][data-v="agend"]'); await H.dorme(800);
 const T=await p.evaluate(()=>({k:document.querySelector('.bd-tvk').innerText.replace(/\s+/g,' '),selos:document.querySelectorAll('.bd-antb').length}));
 ok('TV Agendados: "Antecipados hoje 3" (2 do botão + a que já tinha carregado) e o selo nas linhas', /Antecipados hoje 3/.test(T.k)&&T.selos>=2, JSON.stringify(T));
 await p.click('[data-act="bd-tvaba"][data-v="diario"]'); await H.dorme(800);
 const L1=await lin1(); ok('TV Diário: o nº 1 mostra "⏩ Antecipado p/ hoje · era '+br(D1)+'" e não fica mais para amanhã', L1&&/⏩ Antecipado p\/ hoje · era /.test(L1.ag)&&L1.ag.includes(br(D1))&&!/amanh/.test(L1.t), JSON.stringify(L1));
 /* Finalizado no diário de uma carga de amanhã (ligada só pelo nº da carga) */
 await p.evaluate(()=>__T.go('bordo')); await H.dorme(1500); await p.click('[data-act="bd-et"][data-v="n2|fim"]'); await H.dorme(1500);
 const off=await p.evaluate(()=>[...document.querySelectorAll('tr')].filter(r=>/EDELMAR|JOAO/.test(r.innerText)).map(r=>(r.querySelector('.bd-ag')||{}).innerText||''));
 ok('Diário de bordo (escritório): a Agenda mostra "⏩ Antecipado para hoje · era …" nos dois caminhões', off.length===2&&off.every(t=>/⏩ Antecipado para hoje · era /.test(t)), JSON.stringify(off));
 const c2=await doc('agendamentos/c2'); ok('Finalizado no diário de uma carga de amanhã: fecha o agendamento (achado pelo nº da carga) e registra antecipado', c2.status==='carregado'&&c2.data===HJ&&c2.antecip&&c2.antecip[0].auto===true&&/antecipado \(era /.test(c2.hist[c2.hist.length-1].t), JSON.stringify([c2.status,c2.data,c2.antecip,c2.hist.slice(-1)]));
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1200); await p.click('[data-act="bd-tvaba"][data-v="agend"]'); await H.dorme(800);
 await p.click('[data-act="bd-tvaba"][data-v="diario"]'); await H.dorme(700);
 const j2=await p.evaluate(()=>{ const r=[...document.querySelectorAll('tr')].find(r=>/JOAO/.test(r.innerText)); return r?r.querySelector('td.ag').innerText.replace(/\s+/g,' '):''; });
 ok('TV Diário: o nº 2 (finalizado, ligado só pela carga) também mostra "⏩ Antecipado p/ hoje"', /⏩ Antecipado p\/ hoje · era /.test(j2), j2);
 await p.click('[data-act="bd-tvaba"][data-v="agend"]'); await H.dorme(700);
 ok('TV: "Antecipados hoje 4" (as 2 do botão + a que já tinha carregado + a finalizada agora)', /Antecipados hoje 4/.test(await p.evaluate(()=>document.querySelector('.bd-tvk').innerText.replace(/\s+/g,' '))));
 /* Indicadores */
 await p.evaluate(()=>__T.go('agendamentos')); await H.dorme(1500); await p.click('[data-act="ag-aba"][data-v="indic"]'); await H.dorme(1500);
 const ind=await p.evaluate(()=>document.querySelector('.ag-ind').innerText.replace(/\s+/g,' '));
 ok('Indicadores: "Antecipados 4" (cargas), 5 pedidos, e Reagendamentos 0', /Antecipados 4 5 pedidos/.test(ind)&&/Reagendamentos 0/.test(ind), ind.slice(0,400));
 ok('Indicadores: lista "Antecipados no mês" com a carga e o "era"', /Antecipados no mês/.test(ind)&&/carga 712202614/.test(ind)&&new RegExp('era '+br(D1)).test(ind), ind.slice(ind.indexOf('Antecipados no mês'),ind.indexOf('Antecipados no mês')+300));
 ok('Sem erros', !er.length, er.join(' | '));
 await p.screenshot({path:__dirname+'/antecipa.png'});
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
