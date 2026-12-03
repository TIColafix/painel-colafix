/* 02/12/2026 · TV Agendados com muitas cargas: nenhuma some (a que já chegou também). Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()); let a=new Date(); do{ a=new Date(a.getTime()+864e5); }while([0,6].includes(a.getDay())); const AM=ymd(a);
 for(let i=0;i<26;i++) D['agendamentos/m'+i]={pedido:String(500000+i),carga:String(212202600+i),empresa:{cod:i%2?'9':'1',nome:i%2?'FIXCOL':'COLAFIX'},cliente:'CLIENTE NUMERO '+i+' MATERIAIS DE CONSTRUCAO LTDA'+(i%3?'':' / OUTRO CLIENTE LTDA'),status:'agendado',aberto:true,data:i<4?HJ:AM,itens:[{cod:'AC0001',desc:'ARGAMASSA AC1 20 KG',un:'SC',qtd:480,pend:480}],hist:[],chegou:i===5?new Date().toISOString():null};
 D['config/agendamentos']=Object.assign({},D['config/agendamentos']||{},{pp:{AC0001:48}});
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1920,height:1080}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1200); await p.click('[data-act="bd-tvaba"][data-v="agend"]'); await H.dorme(1500);
 const r=await p.evaluate(()=>{ const rs=[...document.querySelectorAll('.bd-tvtab.ag2 tbody tr:not(.dia):not(.vz)')]; return {n:rs.length,vis:rs.filter(x=>!x.hidden&&x.offsetHeight>0).length,cheg:rs.some(x=>/No pátio/.test(x.innerText)&&!x.hidden),fs:getComputedStyle(document.querySelector('.bd-tvtab.ag2')).fontSize,h:document.querySelector('.bd-tvtab.ag2').getBoundingClientRect().bottom,ih:innerHeight}; });
 ok('As 26 cargas aparecem, inclusive a que já chegou', r.n===26&&r.vis===26&&r.cheg, JSON.stringify(r));
 ok('Cabe na tela', r.h<=r.ih, JSON.stringify(r));
 const lin=await p.evaluate(()=>{ const x=document.querySelector('.bd-tvtab.ag2 tbody tr:not(.dia)'); return x.getBoundingClientRect().height; }); ok('Linha numa altura só (sem 2 linhas)', lin<45, String(lin));
 await p.screenshot({path:'/tmp/tvagmuitas.png'});
 ok('Sem erros no console', !er.length, er.join(' | ')); await B.browser.close();
 const f=res.filter(r=>!r.ok).length; console.log('\n'+(res.length-f)+'/'+res.length+' passaram'); process.exit(f?1:0); })();
