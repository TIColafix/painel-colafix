/* 03/12/2026 · TV Comercial (layout de teste): representantes, meta, pedidos hoje, faturado, projeção. Analista e gestor veem; dados inventados com aviso. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=H.seed(); const D=d.docs;
 d.users['ana@painel-colafix.app']={uid:'uANA',pass:'ana123',nome:'Ana Comercial'}; D['perfis/uANA']={nome:'Ana Comercial',usuario:'ana'}; D['acessos/uANA']={perfil:'comercial',mods:['comercial'],locais:[],ativo:true};
 d.users['gil@painel-colafix.app']={uid:'uGIL',pass:'gil123',nome:'Gil Gestor'}; D['perfis/uGIL']={nome:'Gil Gestor',usuario:'gil'}; D['acessos/uGIL']={perfil:'comgestor',mods:['comercial'],locais:[],ativo:true};
 const er=[];
 for(const [u,s,w] of [['ana','ana123',1920],['gil','gil123',390]]){ const B=await H.abrir({viewport:{width:w,height:w>800?1000:844}}); const p=B.page; p.on('pageerror',e=>er.push(u+': '+e.message));
  await H.preparar(p,JSON.parse(JSON.stringify(d))); await p.goto(H.BASE); await H.entrar(p,u,s); await H.dorme(2500);
  const lk=await p.evaluate(()=>{ const a=[...document.querySelectorAll('#navlist a')].find(x=>/TV Comercial/.test(x.innerText)); return a?{h:a.getAttribute('href'),t:a.target}:null; });
  ok(u+': "TV Comercial" no menu abre numa aba nova (?tv=comercial)', lk&&/\?tv=comercial$/.test(lk.h)&&lk.t==='_blank', JSON.stringify(lk));
  await p.evaluate(()=>__T.go('comtv')); await H.dorme(1200);
  const r=await p.evaluate(()=>({teste:!!document.querySelector('.ctv-teste'), linhas:document.querySelectorAll('.ctv-tab tbody tr, .ctv-cd').length, txt:document.querySelector('.ctv')?document.querySelector('.ctv').innerText.replace(/\s+/g,' '):'', hs:document.documentElement.scrollWidth>innerWidth+1}));
  ok(u+': aviso de "Layout de teste" com valores inventados', r.teste&&/inventados/.test(r.txt));
  ok(u+': 10 representantes com meta, pedidos hoje, faturado e projeção', r.linhas===10&&/Meta/.test(r.txt)&&/Pedidos hoje/.test(r.txt)&&/Faturado/.test(r.txt)&&/Projeção/.test(r.txt), r.linhas);
  if(w>800){ const ord=await p.evaluate(()=>[...document.querySelectorAll('.ctv-tab tbody tr .ctv-st')].map(x=>+x.innerText.match(/(\d+)%/)[1])); ok('Ordenado da melhor projeção para a pior', ord.every((v,i)=>!i||ord[i-1]>=v), ord.join(','));
    ok('Linha de total', await p.$('.ctv-tab tfoot'));
    await p.goto(H.BASE+'?tv=comercial'); await H.dorme(3500);
    const so=await p.evaluate(()=>({v:__T.S().view,side:!!document.querySelector('.side')&&document.querySelector('.side').checkVisibility(),cheia:!!document.querySelector('.ctv.cheia')}));
    ok('Aba ?tv=comercial abre direto na TV, em tela inteira, sem o menu', so.v==='comtv'&&!so.side&&so.cheia, JSON.stringify(so)); await p.screenshot({path:'/tmp/comtv.png'});
    const ex=await p.evaluate(()=>({hero:!!document.querySelector('.ctv-hero .ctv-term'),sp:document.querySelectorAll('.ctv-tab tbody .ctv-sp').length,fd:/Falta por dia útil/.test(document.querySelector('.ctv-tab thead').innerText),tk:!!document.querySelector('.ctv-tk'),al:document.querySelectorAll('.ctv-al').length}));
    ok('Termômetro do mês, minigráfico de 7 dias, falta por dia, faixa de pedidos e alerta de quem está sem pedido', ex.hero&&ex.sp===10&&ex.fd&&ex.tk&&ex.al>=1, JSON.stringify(ex));
    await p.click('.ctv-tab tbody tr:nth-child(3)'); await H.dorme(500);
    const sh=await p.evaluate(()=>{ const a=document.querySelector('.ctv-sh'); return a?a.innerText.replace(/\s+/g,' '):''; });
    ok('Tocar no representante abre o painel com detalhes (meta, falta por dia, 7 dias, pedidos de hoje)', /Meta do mês/.test(sh)&&/Precisa por dia útil/.test(sh)&&/últimos 7 dias/.test(sh)&&/Pedidos de hoje/.test(sh), sh.slice(0,160));
    await p.screenshot({path:'/tmp/comtv-sh.png'}); await p.click('.ctv-shg'); await H.dorme(300); ok('Clicar dentro do painel não fecha', !!(await p.$('.ctv-sh')));
    await p.keyboard.press('Escape'); await H.dorme(300); ok('Esc fecha o painel', !(await p.$('.ctv-sh')));
    await p.evaluate(()=>window.ComTV.dados([{rep:'Fulano Real',reg:'Sul',meta:100000,pedHoje:5000,fat:50000}])); await H.dorme(400);
    const r2=await p.evaluate(()=>({teste:!!document.querySelector('.ctv-teste'),n:document.querySelectorAll('.ctv-tab tbody tr').length}));
    ok('Com dados de verdade (ComTV.dados) o aviso some', !r2.teste&&r2.n===1, JSON.stringify(r2)); }
  else { ok('Celular: cartões, sem rolar para o lado', !r.hs&&await p.$('.ctv-cd'), r.hs); await p.screenshot({path:'/tmp/comtv-cel.png',fullPage:true}); }
  await B.browser.close(); }
 ok('Sem erros', !er.length, er.join('|'));
 const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
