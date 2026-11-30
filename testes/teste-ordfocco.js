/* Material das ordens (30/11): robô lê "Ordens por rancho"; painel diz se tem material para apontar e se sobra premix. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=H.seed(); const D=d.docs, t=new Date().toISOString();
 const dm=(c,ds,p,um,a,s)=>({c,d:ds,p,um,a,s,w:s<p?1:0});
 D['ordensfocco/e1']={emp:1,em:t,lido:t,ordens:{
  '900001':{r:'1301200001',tp:'OFA',dt:'2026-11-28',c:'ZZ0001',ds:'ARGAMASSA TESTE A 20 KG',q:100,p:100,dm:[dm('AR9001','AREIA TESTE',600,'KG','2',5000),dm('E09001','SACARIA TESTE',100,'UN','2',40),dm('M09001','PREMIX TESTE A',1,'UN','2',1)]},
  '900002':{r:'1301200002',tp:'OFA',dt:'2026-11-29',c:'ZZ0002',ds:'ARGAMASSA TESTE B 20 KG',q:500,p:500,dm:[dm('AR9001','AREIA TESTE',3000,'KG','2',5000),dm('M09002','PREMIX TESTE B',5,'UN','2',8.5)]},
  '900003':{r:'1301200003',tp:'OFA',dt:'2026-11-30',c:'ZZ0003',ds:'ARGAMASSA TESTE C 20 KG',q:300,p:300,dm:[dm('M09003','PREMIX TESTE C',3,'UN','2',5),dm('E09003','ETIQUETA',300,'UN','2',900)]},
  '900004':{r:'1301200003',tp:'OFA',dt:'2026-11-30',c:'ZZ0004',ds:'ARGAMASSA TESTE D 20 KG',q:200,p:200,dm:[dm('M09003','PREMIX TESTE C',2,'UN','2',5)]} }};
 const hj=new Date(); const HJ=hj.getFullYear()+'-'+String(hj.getMonth()+1).padStart(2,'0')+'-'+String(hj.getDate()).padStart(2,'0');
 D['ordens/o9001']={num:'900001',produto:'ZZ0001 - ARGAMASSA TESTE A 20KG',linha:'Linha 1',data:HJ,turno:'Dia todo',total:100,status:'aberta',criadaEm:t};
 D['ordens/o9002']={num:'900002',produto:'ZZ0002 - ARGAMASSA TESTE B 20KG',linha:'Linha 1',data:HJ,turno:'Dia todo',total:500,status:'aberta',criadaEm:t};
 D['ordensfocco/lista']={em:t,lido:t,ordens:[{n:'900001',c:'ZZ0001',d:'ARGAMASSA TESTE A 20 KG',q:100,dt:'2026-11-28'},{n:'900002',c:'ZZ0002',d:'ARGAMASSA TESTE B 20 KG',q:500,dt:'2026-11-29'},{n:'900005',c:'ZZ0005',d:'PREMIX TESTE E',q:72,dt:'2026-11-30'},{n:'900003',c:'ZZ0003',d:'ARGAMASSA TESTE C 20 KG',q:300,dt:'2026-11-30'}]};
 D['apontpend/ap1']={status:'pendente',num:'900001',ordem:'x',linha:'Linha 1',produto:'ARGAMASSA TESTE A',qtd:50,em:t,operador:'OPERADOR'};
 const B=await H.abrir({viewport:{width:1440,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(2600);
 await p.evaluate(()=>__T.go('ordfocco')); await H.dorme(1500);
 const g=await p.evaluate(()=>({c:[...document.querySelectorAll('.of-c')].map(a=>({n:a.querySelector('.of-n b').innerText,st:a.className,s:a.querySelector('.of-st').innerText})),chips:[...document.querySelectorAll('.of-chip')].map(b=>b.innerText)}));
 const st=n=>(g.c.find(x=>x.n==='Ordem '+n)||{}).s||'';
 ok('Mostra as 4 ordens', g.c.length===4, JSON.stringify(g.c));
 ok('Ordem sem sacaria suficiente = Falta 1 item', /Falta 1 item/.test(st('900001')), st('900001'));
 ok('Premix com mais do que a ordem pede = Sobra premix', /Sobra premix/.test(st('900002')), st('900002'));
 ok('Premix guardado para duas ordens não é sobra (3 + 2 = 5)', /Tem o material/.test(st('900003'))&&/Tem o material/.test(st('900004')), st('900003')+' / '+st('900004'));
 ok('Contadores dos filtros', /4 ordens/.test(g.chips[0])&&/^1 com falta/.test(g.chips[1])&&/^1 com sobra/.test(g.chips[2])&&/^2 com tudo/.test(g.chips[3]), g.chips.join(' | '));
 await p.click('[data-act="of-ab"][data-v="900001"]'); await H.dorme(500);
 const det=await p.evaluate(()=>(document.querySelector('.of-c.ab .of-det')||{}).innerText||'');
 ok('Detalhe diz o que falta e quanto', /Não aponte ainda/.test(det)&&/Falta 60/.test(det), det.replace(/\n/g,' | ').slice(0,300));
 await p.fill('#of-q','900002'); await H.dorme(700);
 const gr=await p.evaluate(()=>(document.querySelector('.of-grande')||{}).innerText||'');
 ok('Bipar o nº da ordem mostra o quadro grande', /Ordem 900002/.test(gr)&&/Sobra 3,5/.test(gr)&&/Confira/.test(gr), gr.replace(/\n/g,' | ').slice(0,300));
 await p.fill('#of-q','m09003'); await H.dorme(500);
 const vis=await p.evaluate(()=>[...document.querySelectorAll('.of-c')].filter(a=>!a.hidden).length);
 ok('Busca por material filtra sem redesenhar', vis===2, vis);
 await p.click('[data-act="of-f"][data-v="falta"]').catch(()=>{}); await H.dorme(400);
 await p.evaluate(()=>__T.go('apconf')); await H.dorme(2500);
 const ap=await p.evaluate(()=>(document.querySelector('.of-mini')||{}).innerText||'');
 ok('Conferir apontamentos mostra o selo do material', /Falta material/.test(ap), ap);
 await p.evaluate(()=>__T.go('programacao')); await H.dorme(2500);
 const pr=await p.evaluate(()=>[...document.querySelectorAll('.orow')].map(r=>(r.querySelector('.of-mini')||{}).innerText||'').filter(Boolean));
 ok('Programação: selo do material na linha de cada ordem', pr.some(x=>/Falta material/.test(x))&&pr.some(x=>/Sobra premix/.test(x)), JSON.stringify(pr));
 await p.evaluate(()=>{ const b=[...document.querySelectorAll('.orow .of-mini')].find(x=>/Falta/.test(x.innerText)); b&&b.click(); }); await H.dorme(700);
 const jn=await p.evaluate(()=>{ const d=document.querySelector('dialog[open]'); return d?d.innerText:''; });
 ok('Tocar no selo abre a janela com o material, sem abrir a ordem', /Falta 60/.test(jn), jn.replace(/\n/g,' | ').slice(0,200));
 await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close())); await H.dorme(300);
 await p.evaluate(()=>{ const r=[...document.querySelectorAll('.orow')].find(x=>/900002/.test(x.innerText)); r&&r.click(); }); await H.dorme(900);
 const md=await p.evaluate(()=>(document.querySelector('.obox .of-qo')||{}).innerText||'');
 ok('Janela da ordem tem o quadro Material no Focco', /MATERIAL NO FOCCO/.test(md)&&/Sobra 3,5/.test(md), md.replace(/\n/g,' | ').slice(0,200));
 if(process.env.SHOT){ await p.screenshot({path:'/tmp/ordfocco-modal.png'}); await p.evaluate(()=>{ const b=document.querySelector('[data-act="o-fechar-modal"][data-x]'); b&&b.click(); }); await H.dorme(500); await p.screenshot({path:'/tmp/ordfocco-prog.png'}); }
 await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close())); await p.evaluate(()=>{ const b=document.querySelector('[data-act="o-fechar-modal"][data-x]'); b&&b.click(); }); await H.dorme(500);
 const rb=await p.evaluate(()=>[...document.querySelectorAll('.divbar')].map(x=>x.innerText).join(' || '));
 const nb=await p.evaluate(()=>document.querySelectorAll('.divbar').length);
 ok('Programação: UMA faixa só, a conferência com o Focco (sem a da última importação)', nb===1&&/Conferência com o Focco/.test(rb)&&/2 novas no Focco/.test(rb)&&/fechadas? no Focco/.test(rb)&&/Conferir e trazer/.test(rb)&&!/última importação/.test(rb), nb+' · '+rb.replace(/\n/g,' | '));
 await p.click('[data-act="of-div"]'); await H.dorme(500);
 const vl=await p.evaluate(()=>(document.querySelector('.divbar .divlist')||{}).innerText||'');
 ok('Ver mostra as novas e as fechadas no Focco', /900005/.test(vl)&&/900003/.test(vl)&&/5001/.test(vl), vl.replace(/\n/g,' | ').slice(0,300));
 if(process.env.SHOT){ const bx=await p.evaluate(()=>{ const r=document.querySelector('.divbar').getBoundingClientRect(); return {x:r.x-10,y:r.y-10+window.scrollY,width:r.width+20,height:Math.min(500,r.height+20)}; }); await p.screenshot({path:'/tmp/ordfocco-barra.png',clip:bx,fullPage:true}); }
 const tg=await p.evaluate(()=>[...document.querySelectorAll('.orow')].filter(r=>/fechada no Focco/.test(r.innerText)).length);
 ok('Etiqueta da ordem também vem do Focco', tg>=1, tg);
 const tx=await p.evaluate(()=>window.Painel.ordensRobo.texto());
 ok('Texto no formato do CSV: total da Ordens por rancho, nova sem rancho entra com o pendente', /900001\tZZ0001\t.*\t28\/11\/2026\t100\t100\t1301200001/.test(tx)&&/900005\tZZ0005\tPREMIX TESTE E\t30\/11\/2026\t72\t72\t$/m.test(tx), tx.slice(0,400));
 await p.click('.divbar [data-act="of-imp-robo"]'); await H.dorme(1200);
 const pv=await p.evaluate(()=>{ const I=__T.S().imp; return I&&I.prev?{t:I.prev.total,nv:I.prev.novas.map(x=>x.num+':'+x.total),fora:I.prev.fora.length,nome:I.nome}:null; });
 ok('"Conferir e trazer" abre a conferência do Importar ordens com a leitura do robô', pv&&pv.t===4&&pv.nv.includes('900005:72')&&pv.fora>0&&/Robô/.test(pv.nome), JSON.stringify(pv));
 const bl=await p.evaluate(()=>(document.querySelector('.of-impr')||{}).innerText||'');
 ok('Quadro Importar ordens tem "Usar a leitura do robô"', /Usar a leitura do robô/.test(bl), bl);
 await p.click('[data-act="o-imp-conf"]'); await H.dorme(2500);
 const nova=await p.evaluate(()=>{ const o=(__T.S().ordens||[]).find(x=>String(x.num)==='900005'); return o?{t:o.total,st:o.status,p:o.pendSistema}:null; });
 ok('Importar e conferir grava a ordem nova (só depois do botão)', nova&&nova.t===72&&nova.p===72, JSON.stringify(nova));
 if(process.env.SHOT){ await p.evaluate(()=>{ __T.S().ord.div=false; window.Painel.ordensRobo.usar(); }); await H.dorme(800); await p.evaluate(()=>window.scrollTo(0,0)); await p.screenshot({path:'/tmp/ordfocco-imp.png'}); }
 const cel=await p.evaluate(()=>{ return document.body.scrollWidth<=window.innerWidth+2; });
 ok('Sem erros', !er.length, er.join(' | '));
 if(process.env.SHOT){ await p.evaluate(()=>{ window.__ordfocco.q='900001'; window.__ordfocco.ab={}; window.__ordfocco.f='todas'; __T.go('ordfocco'); }); await H.dorme(800); await p.screenshot({path:'/tmp/ordfocco.png',fullPage:true}); await p.setViewportSize({width:390,height:844}); await H.dorme(600); await p.screenshot({path:'/tmp/ordfocco-cel.png',fullPage:true}); }
 const fl=res.filter(x=>!x.ok).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); await B.browser.close(); process.exit(fl?1:0); })();
