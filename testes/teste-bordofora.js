/* 04/12/2026 · Pedidos fora do Focco ("no sem carga temos clientes que não são do Focco: colocar Nop Cimento e o número dos pedidos").
   Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T0=new Date(Date.now()-20*60000).toISOString();
 D['bordo/v1']={dia:HJ,ord:1,placa:'VIT1A11',mot:'MOTORISTA FORA',cli:'CLIENTE FORA',peds:['551122'],cheg:T0,et:{},agKind:'sem',veic:'hr',tipo:'pit'};
 D['bordo/v2']={dia:HJ,ord:2,placa:'VIT2B22',mot:'MOTORISTA FOCCO',cli:'',peds:['661122'],cheg:T0,et:{},agKind:'sem',veic:'hr',tipo:'pit'};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1900,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 const row=pl=>p.evaluate(pl=>{ const r=[...document.querySelectorAll('.bd-tvtab tbody tr')].find(x=>x.innerText.includes(pl)); return r?[...r.children].map(c=>c.innerText.replace(/\s+/g,' ').trim()):null; },pl);
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1200); await p.click('[data-act="bd-tvaba"][data-v="diario"]'); await H.dorme(800);
 ok('Antes: aparece "sem carga"', (await row('VIT1A11')).includes('sem carga'));
 await p.click('.bd-tvtab tr:has-text("VIT1A11") [data-act="bd-ed"]'); await H.dorme(800);
 ok('Formulário tem a origem dos pedidos (Focco · Nop Cimento · Outro)', await p.evaluate(()=>[...document.querySelectorAll('[data-act="bd-f-fora"]')].map(b=>b.innerText).join('|')==='Focco|Nop Cimento|Outro'));
 await p.click('[data-act="bd-f-fora"][data-v="Nop Cimento"]'); await H.dorme(400);
 const info=await p.evaluate(()=>document.body.innerText.includes('fora do Focco')); ok('Avisa que não procura carga no Focco', info);
 await p.evaluate(()=>{ const b=[...document.querySelectorAll('button')].find(x=>/^Salvar/.test(x.innerText.trim())); b&&b.click(); }); await H.dorme(1200);
 const doc=await p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs['bordo/v1']);
 ok('Grava a origem Nop Cimento com o pedido', doc.fora==='Nop Cimento'&&doc.peds.includes('551122'), JSON.stringify({fora:doc.fora,peds:doc.peds}));
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1000);
 let r=await row('VIT1A11'); ok('TV mostra "Nop Cimento" e o pedido no lugar de "sem carga"', r&&r.some(x=>/^Nop Cimento 551122$/.test(x))&&!r.includes('sem carga'), JSON.stringify(r));
 r=await row('VIT2B22'); ok('Os outros continuam com "sem carga"', r&&r.includes('sem carga'), JSON.stringify(r));
 await p.screenshot({path:'/tmp/bordofora.png'});
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
