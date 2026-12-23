/* 07/12/2026 · Análise PCP › Produzir › aba "Agendado × pronto": filtros, cartões de situação, clicar no item abre a janela com "Cargas × produção";
   em Produzir fica só a faixa com o link; coluna Pedidos com uma linha. Números parecidos com os da tela da usuária (AC0005). Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,400):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
const SH=process.env.SHOTS||'';
(async()=>{ const {d}=H.seed(); const D=d.docs, now=new Date(), t=now.toISOString(), HJ=ymd(now), cp=HJ.slice(0,7);
 D['config/geral']=D['config/geral']||{}; D['config/geral'].analise=Object.assign({},D['config/geral'].analise||{},{dem:'cart'}); /* 22/12: este teste é do modo carteira + venda média */
 const ut=[HJ]; let x=new Date(now); while(ut.length<8){ x=new Date(x.getTime()+864e5); if(![0,6].includes(x.getDay())) ut.push(ymd(x)); }
 Object.keys(D).filter(k=>k.startsWith('ordens/')||k.startsWith('agendamentos/')).forEach(k=>delete D[k]);
 const IT={AC0005:{d:'ARGAMASSA CINZA AC3 EMB PAPEL 20 KG',a3:1568,seg:5808,ln:['Linha 1','Linha 2']},AC0003:{d:'ARGAMASSA CINZA AC2 EMB PAPEL 20 KG',a3:536,seg:2100,ln:['Linha 1']},
   AC0009:{d:'ARGAMASSA CINZA PIC EMB PAPEL 20 KG',a3:5000,seg:100,ln:['Linha 1']},AC0019:{d:'ARGAMASSA CINZA AC3 QUERO QUERO EMB PAPEL 20 KG',a3:116,seg:0,ln:['Linha 2']},RJ0001:{d:'REJUNTE FLEX CINZA 5KG',a3:900,seg:100,ln:['Linha 3']}};
 const l={}; for(const c in IT) l[c]=Object.assign({sal:1,a30:0},IT[c]);
 D['pcpbase/itens']={l,atual:{SALDO:t},em:t}; D['pcpbase/meta']={em:t,hist:[]};
 D['pcpbase/perfil']={atual:t,l:[['AC0005','DC',ut[0],-8000],['AC0005','DC',ut[2],-9651],['AC0003','DC',ut[1],-2016],['AC0019','DC',ut[3],-6452]]};
 D['pcpbase/vendas']={mensal:{AC0005:{[cp]:[100000,100000]},AC0003:{[cp]:[20000,20000]},AC0009:{[cp]:[500,500]},AC0019:{[cp]:[3000,3000]},RJ0001:{[cp]:[400,400]}}};
 const o=(n,c,data,tot,linha)=>({num:n,produto:c+' - '+IT[c].d,linha,data,turno:'Dia todo',total:tot,status:'aberta',criadaEm:t});
 D['ordens/401678']=o('401678','AC0005',ut[0],1366,'Linha 2'); D['ordens/401679']=o('401679','AC0005',ut[1],7200,'Linha 2'); D['ordens/401700']=o('401700','AC0019',ut[1],2000,'Linha 2');
 const it=(c,q)=>({cod:c,desc:IT[c]?IT[c].d:'X',un:'SC',qtd:q,pend:q});
 const ag=(id,data,its,cli)=>{ D['agendamentos/'+id]={pedido:id,carga:'0'+(712202600+(+id%1000)),empresa:{cod:'1',nome:'COLAFIX'},cliente:cli||'CLIENTE '+id,status:'agendado',aberto:true,data,itens:its,hist:[]}; };
 ag('171001',ut[0],[it('AC0005',2688)],'MUKA PEDRAS'); ag('171002',ut[1],[it('AC0005',5000),it('AC0003',800)],'COTRIPAL'); ag('171003',ut[1],[it('AC0005',3536),it('AC0009',300)],'PISOCENTER');
 ag('171004',ut[2],[it('AC0005',6964)],'GLOBAL'); ag('171005',ut[3],[it('AC0005',978),it('AC0019',600)],'FERRAGEM ROSSONI'); ag('171006',ut[1],[it('AC0003',1200)],'JR COM');
 const B=await H.abrir({viewport:{width:1600,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(2500);
 /* Produzir: só a faixa */
 await p.evaluate(()=>__T.go('anlest')); await H.dorme(2000);
 const fx=await p.evaluate(()=>{ const f=document.querySelector('.agp-fx'); return {fx:f?f.innerText.replace(/\s+/g,' '):'',bloco:!!document.querySelector('.agp-t')}; });
 ok('Produzir: só a faixa "Agendado × pronto" (com contagens e "Abrir ›"), sem a tabela', /Agendado × pronto/.test(fx.fx)&&/sem ordem/.test(fx.fx)&&/Abrir/.test(fx.fx)&&!fx.bloco, JSON.stringify(fx));
 await p.evaluate(()=>{ Painel.S.esw.sit='todas'; Painel.render(); }); await H.dorme(500);
 const cel=await p.evaluate(()=>{ const r=document.querySelector('table.anl-t tr[data-c="AC0005"]'); const td=r&&[...r.children].find(x=>x.title&&/^Carteira do Perfil/.test(x.title)); return td?td.innerText.replace(/\s+/g,' '):''; });
 ok('Coluna Pedidos: total + UMA linha "hoje 2.688 · amanhã 8.536" (sem "sem agenda" fora)', /hoje 2\.688 · amanhã 8\.536/.test(cel)&&!/sem agenda/.test(cel), cel);
 if(SH) await p.screenshot({path:SH+'/produzir.png'});
 /* aba */
 const abas=await p.evaluate(()=>[...document.querySelectorAll('[data-go],[data-v]')].map(b=>b.innerText.trim()).filter(t=>/Agendado × pronto/.test(t)).length);
 await p.click('.agp-fx'); await H.dorme(1500);
 ok('A faixa leva para a aba própria "Agendado × pronto" (que também está nas abas do Produzir)', await p.evaluate(()=>Painel.S.view)==='anlagp'&&abas>=1, abas);
 const T=()=>p.evaluate(()=>({ks:[...document.querySelectorAll('.agp-k')].map(k=>k.innerText.replace(/\s+/g,' ')),rows:[...document.querySelectorAll('.agp-lst tr.agp-r')].filter(r=>!r.hidden).map(r=>r.dataset.c+':'+r.className.replace(/agp-r agp-/,'')),sai:(document.querySelector('.agp-sai')||{}).innerText||''}));
 let v=await T();
 ok('Cartões: 1 sem ordem (AC0003) · 1 ordem depois (AC0005) · 1 chega a tempo (AC0019) · 1 estoque cobre (AC0009)', /^1 Sem ordem/.test(v.ks[0])&&/^1 Ordem depois/.test(v.ks[1])&&/^1 Chega a tempo/.test(v.ks[2])&&/^1 Estoque cobre/.test(v.ks[3]), JSON.stringify(v.ks));
 ok('Começa em "Precisa agir": só sem ordem e ordem depois, o mais urgente primeiro', JSON.stringify(v.rows)===JSON.stringify(['AC0003:sem','AC0005:tarde']), JSON.stringify(v.rows));
 ok('Topo: sai hoje 2.688 e amanhã 10.836 (8.536 AC0005 + 2.000 AC0003 + 300 AC0009)', /Sai hoje\s*2\.688/.test(v.sai)&&/Sai amanhã\s*10\.836/.test(v.sai), v.sai.replace(/\s+/g,' '));
 if(SH) await p.screenshot({path:SH+'/aba.png'});
 await p.click('[data-act="agp-st"][data-v="todas"]'); await H.dorme(500); v=await T(); ok('"Todas" mostra os 4', v.rows.length===4, JSON.stringify(v.rows));
 await p.click('.agp-k[data-v="ok"]'); await H.dorme(500); v=await T(); ok('Clicar no cartão "Estoque cobre" filtra só ele', JSON.stringify(v.rows)===JSON.stringify(['AC0009:ok']), JSON.stringify(v.rows));
 await p.click('[data-act="agp-st"][data-v="todas"]'); await H.dorme(400);
 await p.click('[data-act="agp-lin"][data-v="Linha 2"]'); await H.dorme(500); v=await T(); ok('Filtro Linha 2: AC0005 e AC0019', JSON.stringify(v.rows.map(x=>x.split(':')[0]).sort())===JSON.stringify(['AC0005','AC0019']), JSON.stringify(v.rows));
 await p.click('[data-act="agp-lin"][data-v=""]'); await H.dorme(400);
 await p.fill('#agp-q','rossoni'); await H.dorme(300); v=await T(); const foco=await p.evaluate(()=>document.activeElement&&document.activeElement.id);
 ok('Busca pelo cliente "rossoni" acha os itens da carga dele, sem perder o foco', JSON.stringify(v.rows.map(x=>x.split(':')[0]).sort())===JSON.stringify(['AC0005','AC0019'])&&foco==='agp-q'&&/2 de 4/.test(await p.innerText('#agp-cnt')), JSON.stringify(v.rows)+' foco '+foco);
 await p.fill('#agp-q',''); await H.dorme(200);
 await p.click('[data-act="agp-hz"][data-v="1"]'); await H.dorme(500);
 const hz=await p.evaluate(()=>[...document.querySelectorAll('.agp-t thead th')].map(t=>t.textContent.trim()).slice(1,4));
 ok('Período "Hoje e amanhã": só 2 colunas de dia', JSON.stringify(hz)===JSON.stringify(['Hoje','Amanhã','Estoque']), JSON.stringify(hz));
 await p.click('[data-act="agp-hz"][data-v="5"]'); await H.dorme(400);
 /* entrar no item */
 await p.click('.agp-lst tr.agp-r[data-c="AC0005"]'); await H.dorme(900);
 const M=await p.evaluate(()=>{ const m=document.querySelector('.omodal'); if(!m) return null; return {t:m.innerText.replace(/\s+/g,' '),dias:[...m.querySelectorAll('.agp-dc')].map(c=>c.innerText.replace(/\s+/g,' ')),fu:m.querySelectorAll('.agp-dc.fu').length}; });
 ok('Clicar no item abre a janela do item com "Cargas × produção"', M&&/CARGAS × PRODUÇÃO/.test(M.t)&&/Ordem depois da carga/.test(M.t), M&&M.t.slice(0,300));
 ok('Dia a dia: Hoje sai 2.688, ordens +1.366, fica 246; o dia do furo diz "faltam 1.120 na hora da carga"', M&&/^Hoje Sai 2\.688 Ordens \+1\.366 Fica 246 faltam 1\.120 na hora da carga/.test(M.dias[0])&&M.fu===1, M&&JSON.stringify(M.dias.slice(0,3)));
 ok('Lista as cargas (cliente e quantidade) e as ordens (401678, 401679)', M&&/MUKA PEDRAS/.test(M.t)&&/COTRIPAL/.test(M.t)&&/401678/.test(M.t)&&/401679/.test(M.t), '');
 ok('Indicador "Pedidos" no lugar de "Carteira vencida": 19.166 agendado e "⚠ 1.515 acima do Perfil" (como na tela real)', M&&/PEDIDOS 19\.166 agendado 19\.166 · ⚠ 1\.515 acima do Perfil/.test(M.t)&&!/CARTEIRA VENCIDA/i.test(M.t), M&&M.t.slice(M.t.indexOf('PEDIDOS'),M.t.indexOf('PEDIDOS')+120));
 if(SH){ await p.screenshot({path:SH+'/item.png'}); await p.evaluate(()=>{ const b=document.querySelector('.omodal .obox'); b&&b.scrollIntoView(); const m=document.querySelector('.omodal'); m.scrollTop=420; }); await H.dorme(200); await p.screenshot({path:SH+'/item2.png'}); }
 await p.click('.omodal [data-act="anl-fechar"][data-x]'); await H.dorme(400);
 ok('Fecha a janela e continua na aba', await p.evaluate(()=>!document.querySelector('.omodal')&&Painel.S.view==='anlagp'));
 if(SH){ await p.setViewportSize({width:390,height:844}); await H.dorme(600); await p.screenshot({path:SH+'/aba-cel.png',fullPage:false}); }
 ok('Sem erros', !er.length, er.join(' | '));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
