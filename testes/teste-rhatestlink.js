/* RH · link do atestado: mensagem do WhatsApp, cartaz A4 e imagem (30/11/2026). Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,200):'')); };
(async()=>{ const {d}=H.seed(); const B=await H.abrir({viewport:{width:1366,height:900}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'rh','rh1234'); await H.dorme(3000);
 const t=await p.evaluate(()=>window.RHAtestLink.waTxt());
 ok('Mensagem do WhatsApp com passo a passo e o link', /Como mandar/.test(t)&&/1️⃣/.test(t)&&/4️⃣/.test(t)&&/atestado\.html\?v=2/.test(t)&&/protocolo/.test(t), t.slice(0,80));
 const h=await p.evaluate(()=>window.RHAtestLink.cartazHtml());
 ok('Cartaz A4: logo, QR, 4 passos, tipos e o link', /@page\{size:A4/.test(h)&&/<svg/.test(h)&&(h.match(/class="ps"/g)||[]).length===4&&/Declaração de comparecimento/.test(h)&&/atestado\.html/.test(h)&&/<img src="data:image/.test(h));
 const n=await p.evaluate(async()=>{ const b=await window.RHAtestLink.cartazImg(); return b?b.size:0; });
 ok('Imagem para o WhatsApp (PNG 1080×1350)', n>20000, n+' bytes');
 ok('Sem erros', !er.length, er.join(' | '));
 const f=res.filter(r=>!r.ok).length; console.log(f?f+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); await B.browser.close(); process.exit(f?1:0); })();
