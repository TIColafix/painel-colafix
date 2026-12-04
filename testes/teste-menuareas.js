/* 04/12/2026 · Lei de Hick: lateral da administradora em áreas (Meu dia · Fábrica · Expedição · Comercial · RH · Gestão · Sistema no pé)
   e abas da Visão do gestor / Manutenção em seções. Nenhuma tela some. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=H.seed(); const B=await H.abrir({viewport:{width:1600,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(3000);
 const topo=()=>p.evaluate(()=>[...document.querySelectorAll('#navlist > .navbtn, #navlist > .sba-pe > .navbtn')].map(b=>b.innerText.trim()));
 const t=await topo(); ok('Primeiro nível com no máximo 8 escolhas', t.length<=8, t.join(' | '));
 ok('Áreas: Fábrica, Expedição, Gestão, Sistema', ['Fábrica','Expedição','Gestão','Sistema'].every(x=>t.includes(x)), t.join(' | '));
 const todos=await p.evaluate(()=>[...document.querySelectorAll('#navlist [data-mod],#navlist [data-go]')].map(b=>b.dataset.mod||b.dataset.go));
 ok('Nenhum módulo sumiu (estão nas áreas)', ['producao','silos','premix','manut','bordo','agend','portaria','carros','motorista','frota','comercial','rh','gestor','telas','meumenu','backup'].every(m=>todos.includes(m)), todos.join(','));
 const fech=await p.evaluate(()=>{ const c=document.querySelector('[data-areab="exp"]'); return c&&c.hidden; }); ok('Área sem a tela aberta começa fechada', fech);
 await p.click('.side [data-area="exp"]'); await H.dorme(300);
 ok('Tocar na área abre', await p.evaluate(()=>!document.querySelector('[data-areab="exp"]').hidden));
 await p.click('.side [data-area="ges"]'); await H.dorme(300);
 ok('Abrir outra área fecha a anterior', await p.evaluate(()=>document.querySelector('[data-areab="exp"]').hidden&&!document.querySelector('[data-areab="ges"]').hidden));
 await p.evaluate(()=>document.querySelector('#navlist [data-mod="gestor"]').click()); await H.dorme(1500);
 let ab=await p.evaluate(()=>[...document.querySelectorAll('#view nav.tabs button')].map(b=>b.innerText.trim()).filter(Boolean));
 ok('Visão do gestor: 5 seções no lugar de 19 abas', ab.length<=6&&ab.includes('Pessoas')&&ab.includes('Manutenção'), ab.join(' | '));
 await p.evaluate(()=>{ const b=[...document.querySelectorAll('#view nav.tabs button')].find(x=>x.innerText.trim()==='Pessoas'); b.click(); }); await H.dorme(1000);
 const sub=await p.evaluate(()=>[...document.querySelectorAll('#view .navsub button')].map(b=>b.innerText.trim()));
 ok('Seção Pessoas mostra as telas dela', sub.includes('Quem está na empresa')&&sub.includes('Hora extra')&&sub.includes('Uniformes'), sub.join(' | '));
 ok('Área da tela aberta (Gestão) fica aberta', await p.evaluate(()=>!document.querySelector('[data-areab="ges"]').hidden));
 await p.evaluate(()=>{ document.querySelector('.side [data-area="fab"]').click(); }); await H.dorme(300);
 await p.evaluate(()=>document.querySelector('#navlist [data-mod="manut"]').click()); await H.dorme(1500);
 ab=await p.evaluate(()=>[...document.querySelectorAll('#view nav.tabs button')].map(b=>b.innerText.trim()).filter(Boolean));
 ok('Manutenção: 5 seções no lugar de 15 abas', ab.length<=6&&ab.includes('Dia a dia'), ab.join(' | '));
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
