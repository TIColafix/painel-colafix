/* 14/12/2026 12h10 · Controle PCP com muitas linhas ("está cortando as outras linhas") e a ordem abrindo por cima da TV ("quando aperto na ordem sai da tela de TV"). Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,400):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, now=new Date(), t=now.toISOString(), HJ=ymd(now);
 Object.keys(D).filter(k=>k.startsWith('ordens/')||k.startsWith('agendamentos/')).forEach(k=>delete D[k]);
 const LS=['Linha 1','Linha 2','Linha 3','Área líquida','Fixcol','Linha 6','Linha 7']; D['config/geral'].linhasOrdem=LS;
 const l={}, its=[]; let n=0;
 LS.slice(0,5).forEach((ln,li)=>{ for(let j=0;j<7;j++){ const c='X'+li+'00'+j; l[c]={sal:1,a30:0,d:'PRODUTO TESTE '+c+' EMB PAPEL 20 KG',a3:j<6?10:99999,seg:0}; D['itens/'+c]={codigo:c,descricao:l[c].d,linhas:[ln],ativo:true}; its.push(c);
   if(j<6){ n++; D['ordens/7'+li+j]={num:'7'+li+j+'00',produto:c+' - '+l[c].d,linha:ln,data:HJ,total:1000,status:'aberta',criadaEm:t}; } } });
 D['pcpbase/itens']={l,atual:{SALDO:t},em:t}; D['pcpbase/meta']={em:t,hist:[]}; D['pcpbase/vendas']={mensal:{}};
 D['agendamentos/a1']={pedido:'1',carga:'0712202601',empresa:{cod:'1',nome:'COLAFIX'},cliente:'CLI A',status:'agendado',aberto:true,data:HJ,itens:its.map(c=>({cod:c,desc:l[c].d,un:'SC',qtd:500,pend:500})),hist:[]};
 const B=await H.abrir({viewport:{width:1920,height:1080}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE+'?tv=bordo'); await H.entrar(p,'iasmyn','senha123'); await H.dorme(4000);
 await p.click('.bd-tvt [data-v="pcp"]'); await H.dorme(2000);
 const m=await p.evaluate(()=>{ const ft=document.querySelector('.bd-tvf').getBoundingClientRect().top; const cs=[...document.querySelectorAll('.tpc-l')]; return {n:cs.map(c=>c.querySelector('h3').innerText),fora:cs.filter(c=>c.getBoundingClientRect().bottom>ft+1).map(c=>c.querySelector('h3').innerText),par:(document.querySelector('.tpc-par')||{}).innerText||'',linhas:new Set(cs.map(c=>Math.round(c.getBoundingClientRect().top))).size,fs:getComputedStyle(document.querySelector('.tpc')).fontSize}; });
 ok('As 5 linhas com movimento numa fileira só', m.n.join()==='Linha 1,Linha 2,Linha 3,Área líquida,Fixcol'&&m.linhas===1, JSON.stringify(m));
 ok('Nada cortado: todos os cartões acabam antes do rodapé', !m.fora.length, JSON.stringify(m));
 ok('Linhas sem nada (Linha 6, Linha 7) só no rodapé da tela', /Linha 6 · Linha 7/.test(m.par), m.par);
 await p.screenshot({path:'/home/claude/shots/tv-pcp-cheia.png'});
 await p.click('.tpc-op'); await H.dorme(900);
 const j=await p.evaluate(()=>({v:Painel.S.view,jan:!!document.querySelector('#tpc-jan[open]'),t:(document.querySelector('#tpc-jan')||{}).innerText||''}));
 ok('Tocar na ordem abre a janela da OP por cima, sem sair da TV', j.v==='bordotv'&&j.jan&&/OP 70000/.test(j.t)&&/Feito/.test(j.t)&&/Falta/.test(j.t), JSON.stringify(j).slice(0,300));
 await p.screenshot({path:'/home/claude/shots/tv-pcp-op.png'});
 await p.keyboard.press('Escape'); await H.dorme(400);
 ok('Fechou e continua no Controle PCP', await p.evaluate(()=>Painel.S.view==='bordotv'&&!!document.querySelector('.tpc')&&!document.querySelector('#tpc-jan')));
 const mais=await p.$(".tpc-l:first-child .tpc-fl ~ [data-act=\"tpc-mais\"]"); if(mais){ await mais.click(); await H.dorme(800); }
 ok('"+N itens" mostra todos os itens da linha', !!mais&&await p.evaluate(()=>[...document.querySelectorAll('.tpc-l')][0].querySelectorAll('.tpc-fl').length===6));
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
