/* 21/12/2026 · Favoritos na lateral: ☆ ao lado do nome da tela → entra em "★ Favoritos" no alto do menu, sempre aberto; aperta de novo → sai.
   Guardado em perfis/{uid}.favs (volta depois de recarregar). */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=H.seed(); const B=await H.abrir({viewport:{width:1600,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(3000);
 const fav=async v=>{ await p.evaluate(v=>__T.go(v),v); await H.dorme(700); await p.click('#crumb .fav-st'); await H.dorme(500); };
 const ok1=await p.evaluate(()=>!!document.querySelector('#crumb .fav-st')); ok('Estrela "Favoritar" ao lado do nome da tela', ok1);
 const ids=await p.evaluate(()=>{ const r=[]; document.querySelectorAll('#navlist [data-go]').forEach(b=>r.push(b.dataset.go)); return r; });
 const alvo=ids.filter(v=>/silo|almox|bordo|prog/i.test(v)).slice(0,3); 
 for(const v of alvo) await fav(v);
 const blk=await p.evaluate(()=>{ const b=document.querySelector('#navlist>.fav-b'); return b?{prim:b===document.querySelector('#navlist').firstElementChild,itens:[...b.querySelectorAll('[data-go]')].map(x=>x.dataset.go),txt:b.innerText.replace(/\s+/g,' '),vis:b.offsetHeight>0}:null; });
 ok('Bloco ★ Favoritos no alto do menu, aberto, com as '+alvo.length+' telas na ordem', blk&&blk.prim&&blk.vis&&JSON.stringify(blk.itens)===JSON.stringify(alvo), JSON.stringify(blk)+' alvo='+alvo);
 await p.click('#navlist>.fav-b [data-go="'+alvo[0]+'"]'); await H.dorme(700);
 ok('Tocar no favorito abre a tela', await p.evaluate(v=>__T.S().view===v,alvo[0]));
 const st=await p.evaluate(()=>{ const b=document.querySelector('#crumb .fav-st'); return b?b.className+' '+b.innerText:''; }); ok('Na tela favorita a estrela aparece marcada', /on/.test(st)&&/Favorito/.test(st), st);
 const srv=await p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs); const pf=Object.entries(srv).find(([k])=>/^perfis\//.test(k)&&srv[k].favs);
 ok('Gravado no perfil (vale em todos os aparelhos)', pf&&JSON.stringify(pf[1].favs)===JSON.stringify(alvo), JSON.stringify(pf&&pf[1].favs));
 await p.reload(); await H.dorme(3500); const it2=await p.evaluate(()=>[...document.querySelectorAll('#navlist>.fav-b [data-go]')].map(x=>x.dataset.go));
 ok('Depois de recarregar continuam lá', JSON.stringify(it2)===JSON.stringify(alvo), JSON.stringify(it2));
 await p.evaluate(v=>__T.go(v),alvo[0]); await H.dorme(600); await p.click('#crumb .fav-st'); await H.dorme(500);
 const it3=await p.evaluate(()=>[...document.querySelectorAll('#navlist>.fav-b [data-go]')].map(x=>x.dataset.go)); ok('Apertar de novo tira dos favoritos', !it3.includes(alvo[0])&&it3.length===alvo.length-1, JSON.stringify(it3));
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
