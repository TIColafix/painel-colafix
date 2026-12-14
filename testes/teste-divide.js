/* 13/12/2026 · Tela dividida (Diário de bordo + Ranchos; TVs no modo TV), só a administradora. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date());
 D['bordo/b1']={dia:HJ,ord:1,placa:'AAA1A11',mot:'MOTORISTA UM',cli:'CLI',cheg:new Date(Date.now()-3600000).toISOString(),et:{},tipo:'carrega'};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'Fátima'}; D['perfis/uFAT']={nome:'Fátima',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1600,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(2500);
 ok('Botão DIVIDIR TELA no topo da administradora', !!(await p.$('header.top [data-act="dv-abrir"]')));
 await p.click('header.top [data-act="dv-abrir"]'); await H.dorme(9000);
 const fr=n=>p.frame({url:u=>/emb=1/.test(u)&&new RegExp('v='+n).test(u)});
 const fa=fr('bordo'), fb=fr('ranchos');
 ok('Duas metades: Diário de bordo e Ranchos', !!fa&&!!fb, p.frames().map(f=>f.url()).join(' | '));
 if(fa&&fb){ const sa=await fa.evaluate(()=>({v:Painel.S.view,side:getComputedStyle(document.querySelector('nav.side')).display,t:(document.getElementById('view')||{}).innerText||''}));
  const sb=await fb.evaluate(()=>({v:Painel.S.view}));
  ok('Metade 1 abre no Diário de bordo, sem o menu lateral', sa.v==='bordo'&&sa.side==='none'&&/MOTORISTA UM|Motorista Um/i.test(sa.t), JSON.stringify(sa).slice(0,200));
  ok('Metade 2 abre nos Ranchos', sb.v==='ranchos'||sb.v==='programacao', JSON.stringify(sb));
  await fa.evaluate(()=>{ window.__marca=1; });
  for(let i=0;i<3;i++){ await p.evaluate(()=>Painel.rerender()); await H.dorme(400); }
  ok('Redesenhar o painel não recarrega as metades', await fa.evaluate(()=>window.__marca===1).catch(()=>false));
  await p.selectOption('select[data-dv="b"]','agsol'); await H.dorme(6000);
  ok('Trocar a tela de um lado não recarrega o outro', await fa.evaluate(()=>window.__marca===1).catch(()=>false));
  ok('Lado 2 agora nos Agendamentos', !!fr('agsol')); }
 await p.screenshot({path:'/home/claude/shots/divide.png'});
 /* TVs: TV do diário + TV dos ranchos, modo TV */
 await p.selectOption('select[data-dv="a"]','tv:bordo'); await H.dorme(6000); await p.selectOption('select[data-dv="b"]','tela:monitor'); await H.dorme(8000);
 const ta=p.frame({url:u=>/emb=1&tv=bordo/.test(u)}), tb=p.frame({url:u=>/emb=1&tela=monitor/.test(u)});
 ok('TV do diário numa metade', !!ta && await ta.evaluate(()=>Painel.S.view==='bordotv'&&document.body.classList.contains('bd-tvon')).catch(()=>false));
 const tbx=tb?await tb.evaluate(()=>({v:Painel.S.view,tv:document.body.classList.contains('tv'),t:(document.getElementById('view')||{}).innerText.slice(0,120)})).catch(e=>String(e)):null; ok('TV dos ranchos na outra', tbx&&/^(diario|tvnmon)$/.test(tbx.v)&&tbx.tv&&/Ranchos/.test(tbx.t), JSON.stringify(tbx)+' '+p.frames().map(f=>f.url()).join(' '));
 const esc=await p.evaluate(()=>{ const f=document.getElementById('dv-if-a'), r=f.getBoundingClientRect(), fr=f.parentElement.getBoundingClientRect(); return {w:f.offsetWidth, vis:Math.round(r.width), fr:Math.round(fr.width)}; });
 ok('TV desenhada com largura de TV e reduzida para caber', esc.w>=1280&&Math.abs(esc.vis-esc.fr)<=2, JSON.stringify(esc));
 await p.click('[data-act="dv-tv"]'); await H.dorme(1500);
 const tvm=await p.evaluate(()=>({on:document.body.classList.contains('dv-tvm'), side:getComputedStyle(document.querySelector('nav.side')).display, top:document.querySelector('.dv-wrap').getBoundingClientRect().top}));
 ok('Modo TV: sem menu, ocupa a tela toda', tvm.on&&tvm.side==='none'&&tvm.top<=1, JSON.stringify(tvm));
 await p.screenshot({path:'/home/claude/shots/divide-tv.png'});
 await p.keyboard.press('Escape'); await H.dorme(500);
 ok('Esc sai do modo TV', !(await p.evaluate(()=>document.body.classList.contains('dv-tvm'))));
 await B.browser.close();
 const B2=await H.abrir({viewport:{width:1400,height:900}}); const q=B2.page; await H.preparar(q,d); await q.goto(H.BASE); await H.entrar(q,'fat','fat123'); await H.dorme(2500);
 ok('Faturamento não tem o botão', !(await q.$('header.top [data-act="dv-abrir"]'))); await B2.browser.close();
 ok('Sem erros', !er.length, er.join('|'));
 const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
