/* 13/12/2026 · foto do produto no cadastro de itens (itemfotos/<código>). Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const PNG='iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGP4z8CAFWEXHbQSACj/P8Fu7N9hAAAAAElFTkSuQmCC';
(async()=>{ const {d}=H.seed(); const D=d.docs;
 D['itens/AC0005']={codigo:'AC0005',descricao:'ARGAMASSA CINZA AC3 20 KG',ativo:true,palete:48,linhas:[]};
 const B=await H.abrir({viewport:{width:1400,height:900}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message)); p.on('dialog',x=>x.accept());
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(2500);
 /* foto no cadastro de itens */
 await p.evaluate(()=>__T.go('itens')); await H.dorme(1200); await p.click('[data-act="it-abrir"][data-id="AC0005"]'); await H.dorme(800);
 ok('Cadastro do item tem o campo Foto do produto', /FOTO DO PRODUTO/.test(await p.evaluate(()=>document.querySelector('.it-foto').innerText)));
 const fs=require('fs'); fs.writeFileSync('/tmp/prod.png',Buffer.from(PNG,'base64'));
 await (await p.$$('.it-foto-in'))[0].setInputFiles('/tmp/prod.png'); await H.dorme(1500);
 let s=await p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs['itemfotos/AC0005']);
 ok('Escolher foto grava em itemfotos/AC0005 (JPEG)', s&&/^data:image\/jpeg;base64,/.test(s.f)&&s.f.length<230000, s&&s.f.slice(0,40));
 ok('A foto aparece no cadastro', await p.evaluate(()=>!!document.querySelector('.it-foto img')));
 await p.click('[data-act="it-foto-x"]'); await H.dorme(800); s=await p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs['itemfotos/AC0005']);
 ok('Tirar a foto apaga', !s);
 await p.screenshot({path:'/home/claude/shots/itemfoto.png'});
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
