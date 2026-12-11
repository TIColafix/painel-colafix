/* 10/12/2026 · "o horário da última atualização bem pequeno no canto de baixo da tv". Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
const hm=x=>{ const d=new Date(x); return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); };
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), LIDO=new Date(Date.now()-25*60000).toISOString();
 D['cargasfocco/gerenciar']={lido:LIDO,em:LIDO,cargas:{}};
 D['bordo/t1']={dia:HJ,ord:1,placa:'IJF1H91',mot:'ELEMAR',cli:'CLIENTE',peds:['700001'],cheg:new Date(Date.now()-3600000).toISOString(),et:{},tipo:'carrega'};
 const B=await H.abrir({viewport:{width:1600,height:900}}); const p=B.page; await H.semMaiusc(p); const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1500);
 const a=await p.evaluate(()=>{ const e=document.querySelector('.bd-tvat'), t=document.querySelector('.bd-tv'); if(!e) return null; const r=e.getBoundingClientRect(), rt=t.getBoundingClientRect(); return {txt:e.innerText,fs:parseFloat(getComputedStyle(e).fontSize),dir:rt.right-r.right,baixo:rt.bottom-r.bottom,velho:!!e.querySelector('.velho')}; });
 ok('Mostra a hora da atualização e a leitura do Focco', a&&/^Atualizado \d\d:\d\d · Focco /.test(a.txt)&&a.txt.includes('Focco '+hm(Date.parse(new Date(Date.now()-25*60000)))), JSON.stringify(a));
 ok('Pequeno e no canto de baixo à direita', a&&a.fs<=12&&a.dir>=0&&a.dir<20&&a.baixo>=0&&a.baixo<8, JSON.stringify(a));
 ok('Leitura do Focco antiga (mais de 15 min) fica destacada', a&&a.velho);
 { const r=await p.evaluate(()=>{ const b=document.querySelector('.bd-tv').getBoundingClientRect(); return [b.right,b.bottom]; }); await p.screenshot({path:'/home/claude/shots/tv-atu.png',clip:{x:r[0]-700,y:r[1]-90,width:700,height:90}}); }
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
