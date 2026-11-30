/* Meu menu (30/11): com o Meu dia escondido, o painel abre no 1º módulo do menu. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,200):'')); };
(async()=>{ const {d}=H.seed(); const D=d.docs; const uid=Object.keys(D).filter(k=>/^perfis\//.test(k)).map(k=>[k,D[k]]).find(([k,v])=>/iasmyn/i.test(JSON.stringify(v)));
 if(uid) D[uid[0]].menuOculto=['inicio']; 
 const B=await H.abrir({viewport:{width:1440,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(3000);
 const v=await p.evaluate(()=>__T.S().view);
 ok('Meu dia escondido: abre em outra tela', !!uid&&v!=='meudia'&&v!=='inicio', (uid?uid[0]:'sem perfil')+' · '+v);
 await p.evaluate(()=>__T.go('meudia')); await H.dorme(600); const v2=await p.evaluate(()=>__T.S().view);
 ok('Ainda dá para abrir o Meu dia por link', v2==='meudia', v2);
 ok('Sem erros', !er.length, er.join(' | '));
 const fl=res.filter(x=>!x.ok).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); await B.browser.close(); process.exit(fl?1:0); })();
