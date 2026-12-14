/* 14/12/2026 · "os finalizados ficam verdes": linha do caminhão finalizado verde na TV (clara e escura) e no Diário de bordo. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
const verde=c=>{ const [r,g,b]=(c.match(/\d+/g)||[]).map(Number); return g>r+15&&g>b+5; };
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T=m=>new Date(Date.now()-m*60000).toISOString();
 D['bordo/b1']={dia:HJ,ord:1,placa:'AAA1A11',mot:'FINALIZADO',cli:'CLI',cheg:T(120),et:{mix:T(110),fat:T(100),carr:T(60),fim:T(50)},tipo:'carrega'};
 D['bordo/b2']={dia:HJ,ord:2,placa:'BBB2B22',mot:'NO PATIO',cli:'CLI',cheg:T(30),et:{},tipo:'carrega'};
 const B=await H.abrir({viewport:{width:1920,height:1080}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.addInitScript(()=>{ try{ if(!localStorage.getItem('pfTemaTV')) localStorage.setItem('pfTemaTV','claro'); }catch(e){} }); await p.goto(H.BASE+'?tv=bordo'); await H.entrar(p,'iasmyn','senha123'); await H.dorme(4000);
 const cor=()=>p.evaluate(()=>{ const rs=[...document.querySelectorAll('.bd-tvtab tbody tr')]; const f=rs.find(r=>r.classList.contains('fim')), o=rs.find(r=>!r.classList.contains('fim')); return {f:f&&getComputedStyle(f).backgroundColor,o:o&&getComputedStyle(o).backgroundColor,esc:document.body.classList.contains('bd-esc')}; });
 let c=await cor(); ok('TV clara: finalizado verde, os outros não', verde(c.f)&&!verde(c.o)&&!c.esc, JSON.stringify(c));
 await p.evaluate(()=>{ localStorage.setItem('pfTemaTV','escuro'); }); await p.reload(); await H.dorme(4000);
 c=await cor(); ok('TV escura: finalizado verde, os outros não', verde(c.f)&&!verde(c.o)&&c.esc, JSON.stringify(c));
 await p.screenshot({path:'/home/claude/shots/tv-fim-verde.png',clip:{x:0,y:0,width:1920,height:330}});
 await p.goto(H.BASE); await H.dorme(2500); await p.evaluate(()=>__T.go('bordo')); await H.dorme(1500);
 const t=await p.evaluate(()=>{ const r=[...document.querySelectorAll('.bd-tab tbody tr')].find(x=>x.classList.contains('fim')); return r&&getComputedStyle(r.querySelector('td')).backgroundColor; });
 ok('Diário de bordo: finalizado verde', !!t&&verde(t), t);
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
