/* Pedidos de ajuste de 02/12/2026: busca do topo/lateral acha pessoas da equipe; logo da lateral recolhida na proporção; prévia do link no <head>. */
const H=require('./harness'); const {seedManut}=require('./manut-seed'); const fs=require('fs'), path=require('path'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=seedManut();
 // 3 · prévia do link: título e Open Graph antes do <body> (o WhatsApp só lê o <head>)
 const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'), b=html.indexOf('<body');
 ok('index.html: <title> e og:image dentro do <head>', b>0&&html.indexOf('<title>')<b&&html.indexOf('og:image')<b&&html.indexOf('twitter:card')<b&&html.indexOf('</head>')<b);
 const B=await H.abrir(); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(String(e)));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(1800);
 await p.evaluate(()=>__T.go('acessos')); await H.dorme(500);
 // 1a · busca da lateral
 await p.click('#gxs-q'); await p.keyboard.type('ana',{delay:40}); await H.dorme(300);
 const lat=await p.evaluate(()=>(document.getElementById('gxs-res')||{}).innerText||'');
 ok('Lateral: "ana" acha a Ana Operadora em Equipe do painel', /EQUIPE DO PAINEL|Equipe do painel/i.test(lat)&&/Ana Operadora/.test(lat), lat.replace(/\n/g,' | '));
 await p.keyboard.press('Escape');
 // 1b · busca do topo, pelo usuário, e tocar abre a tela filtrada
 await p.click('#tp-busca'); await H.dorme(200); await p.keyboard.type('tecnico',{delay:40}); await H.dorme(300);
 const topo=await p.evaluate(()=>(document.getElementById('tp-res')||{}).innerText||'');
 await p.evaluate(()=>{ const b=[...document.querySelectorAll('#tp-res .tp-it')].find(x=>/Pedro/.test(x.innerText)); b&&b.click(); }); await H.dorme(400);
 const st=await p.evaluate(()=>({v:__T.S().view,q:(document.getElementById('eq-q')||{}).value,n:[...document.querySelectorAll('.eq-grid .eq-p:not(.eu):not(.eq-add) .eq-pn b')].map(x=>x.textContent)}));
 ok('Topo: "tecnico" acha o Pedro e abre Equipe e cargos filtrado', /Pedro Técnico/.test(topo)&&st.v==='acessos'&&st.q==='Pedro Técnico'&&st.n.length===1&&st.n[0]==='Pedro Técnico', topo.replace(/\n/g,' | ')+' · '+JSON.stringify(st));
 // continua achando ordens e a busca da própria tela continua filtrando
 await p.fill('#eq-q',''); await p.click('#eq-q'); await p.keyboard.type('oper',{delay:40}); await H.dorme(300);
 const nm=await p.evaluate(()=>[...document.querySelectorAll('.eq-grid .eq-p:not(.eu):not(.eq-add) .eq-pn b')].map(x=>x.textContent));
 ok('Caixa da tela (Procurar pessoa…) continua filtrando', nm.length===1&&nm[0]==='Ana Operadora', JSON.stringify(nm));
 // 2 · logo na lateral recolhida
 await p.click('#side-min'); await H.dorme(500);
 const lg=await p.evaluate(()=>{ const i=document.querySelector('.side .brand img'); const r=i.getBoundingClientRect(); return {w:r.width,h:r.height}; });
 ok('Lateral recolhida: logo na proporção (300×80), sem espremer', Math.abs(lg.w/lg.h-3.75)<0.15&&lg.w<=60, JSON.stringify(lg));
 await p.click('#side-min'); await H.dorme(300);
 ok('Sem erro de JavaScript', !er.length, er.join(' | '));
 await B.browser.close(); process.exit(res.every(r=>r.ok)?0:1); })().catch(e=>{ console.error(e); process.exit(1); });
