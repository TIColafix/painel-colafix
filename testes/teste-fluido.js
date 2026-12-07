/* 07/12/2026 · "a tela anda travando, tem que ser o mais fluida possível": com a busca do quadro preenchida, a atualização do banco não pode mostrar
   os outros cartões nem por um quadro; a tela não é jogada fora (os mesmos elementos continuam) e a rolagem não volta. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, now=new Date(), HJ=ymd(now), T0=new Date(Date.now()-90*60000).toISOString();
 const it=[{cod:'AC0005',desc:'ARGAMASSA CINZA AC3 EMB PAPEL 20 KG',un:'SC',qtd:100,pend:100}];
 for(let i=0;i<80;i++) D['agendamentos/g'+i]={pedido:String(170000+i),carga:'0'+(712202000+i),data:HJ,status:i%4?'agendado':'aguardando',aberto:true,hist:[],itens:it,cliente:'CLIENTE '+i,empresa:{cod:'1',nome:'COLAFIX'}};
 D['agendamentos/alvo']={pedido:'146999',carga:'9122602',data:HJ,status:'agendado',aberto:true,hist:[],itens:it,cliente:'ARTUS MATERIAIS',empresa:{cod:'1',nome:'COLAFIX'}};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1600,height:900}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(1800);
 await p.fill('#bd-sq','9122602'); await H.dorme(300); await p.click('h1, .ph h2, .bd-colh', {position:{x:5,y:5}}).catch(()=>{}); await p.evaluate(()=>document.activeElement&&document.activeElement.blur()); await H.dorme(300);
 const vis0=await p.evaluate(()=>[...document.querySelectorAll('.bd-cd')].filter(c=>c.style.display!=='none').length);
 ok('Busca "9122602" mostra só o cartão dela', vis0===1, vis0);
 /* marca um cartão e começa a vigiar cada quadro (antes de pintar) */
 await p.evaluate(()=>{ const c=[...document.querySelectorAll('.bd-cd')].find(c=>c.style.display!=='none'); c.__marca=1; window.__fl={pisca:0,quadros:0,vivo:true}; const f=()=>{ if(!window.__fl.vivo) return; window.__fl.quadros++; const n=[...document.querySelectorAll('.bd-cd')].filter(c=>c.style.display!=='none').length; if(n>1) window.__fl.pisca++; requestAnimationFrame(f); }; requestAnimationFrame(f); });
 /* 6 atualizações vindas "de outro computador" */
 for(let i=0;i<6;i++){ await p.evaluate(i=>{ const s=JSON.parse(localStorage.getItem('__srv')); s.docs['agendamentos/g'+i].cliente='CLIENTE MUDOU '+i; s.docs['agendamentos/g'+i].hist=[{t:'x',em:new Date().toISOString()}]; localStorage.setItem('__srv',JSON.stringify(s)); window.__mockReconnect(); },i); await H.dorme(350); }
 const r=await p.evaluate(()=>{ window.__fl.vivo=false; const c=[...document.querySelectorAll('.bd-cd')].find(c=>c.style.display!=='none'); return {fl:window.__fl,mesmo:!!(c&&c.__marca),scroll:Math.round(window.scrollY),mudou:/CLIENTE MUDOU 5/.test(document.getElementById('view').innerText+[...document.querySelectorAll('.bd-cd')].map(c=>c.textContent).join(' '))}; });
 ok('Durante 6 atualizações nenhum quadro mostrou os outros cartões', r.fl.quadros>20&&r.fl.pisca===0, JSON.stringify(r.fl));
 ok('O cartão continua sendo o mesmo elemento (a tela não foi jogada fora)', r.mesmo);
 ok('A atualização chegou (o cartão mudado está na tela, mesmo escondido pela busca)', r.mudou);
 /* sem mudança nenhuma: não mexe na tela */
 const semMut=await p.evaluate(async()=>{ let n=0, q=[]; const mo=new MutationObserver(m=>{ n+=m.length; m.forEach(x=>q.push(x.type+':'+(x.target.className||x.target.nodeName)+':'+(x.attributeName||''))); }); mo.observe(document.getElementById('view'),{subtree:true,childList:true,attributes:true,characterData:true}); Painel.rerender(); await new Promise(r=>setTimeout(r,300)); mo.disconnect(); return {n,q:q.slice(0,8)}; });
 ok('Redesenhar sem nada mudar não toca na tela', semMut.n===0, JSON.stringify(semMut));
 /* busca vazia volta tudo; trocar de tela e voltar funciona */
 await p.fill('#bd-sq',''); await H.dorme(300); const todos=await p.evaluate(()=>[...document.querySelectorAll('.bd-cd')].filter(c=>c.style.display!=='none').length);
 ok('Limpar a busca mostra todos de novo', todos>50, todos);
 await p.evaluate(()=>window.scrollTo(0,400)); await H.dorme(200); const y0=await p.evaluate(()=>window.scrollY);
 for(let i=6;i<9;i++){ await p.evaluate(i=>{ const s=JSON.parse(localStorage.getItem('__srv')); s.docs['agendamentos/g'+i].cliente='CLIENTE MUDOU '+i; localStorage.setItem('__srv',JSON.stringify(s)); window.__mockReconnect(); },i); await H.dorme(400); }
 const y1=await p.evaluate(()=>window.scrollY); ok('Com tudo à mostra e a página rolada, as atualizações não mexem na rolagem', y0>=300&&y1===y0, y0+' → '+y1);
 await p.evaluate(()=>__T.go('agcal')); await H.dorme(800); await p.evaluate(()=>__T.go('agsol')); await H.dorme(800);
 ok('Trocar de tela e voltar desenha certo', await p.evaluate(()=>document.querySelectorAll('.bd-col').length>=4&&!!document.getElementById('bd-sq')));
 ok('Sem erros', !er.length, er.join(' | '));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
