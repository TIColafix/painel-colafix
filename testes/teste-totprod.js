/* 16/12/2026 · Totais do dia: saldo em estoque e "O que precisa produzir" ("pode incluir o saldo em estoque? vou usar para saber o que vai precisar produzir no dia, então precisa ser visual"). Base: teste-estoque. · Estoque do Focco (robô lê o "Gerenciar cargas" com o almox. 3): coluna Estoque na janela da carga e nos Totais do dia,
   em vermelho com "faltam X" quando o que falta carregar passa do estoque daquela empresa. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T=m=>new Date(Date.now()-m*60000).toISOString();
 const gi=(c,q,es)=>({c,d:'ARGAMASSA '+c,q,ca:0,at:0,um:'SC',es});
 D['cargasfocco/gerenciar']={lido:T(2),em:T(2),cargas:{'0499999901':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',est:'Sem estoque: 1 item',peds:[{n:'790001',cli:'CLIENTE ESTOQUE',it:[gi('AC0005',960,675),gi('AC0003',48,72)]}],
   outras:[{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',est:'Estoque suficiente',peds:[{n:'690001',cli:'CLIENTE ESTOQUE',it:[gi('AC0005',96,100)]}]}]}}};
 D['bordo/e1']={dia:HJ,ord:1,placa:'EST1A11',mot:'MOTORISTA ESTOQUE',cli:'CLIENTE ESTOQUE',peds:['790001','690001'],cheg:T(30),et:{},agKind:'sem',veic:'carreta',tipo:'carrega'};
 D['config/agendamentos']=Object.assign({},D['config/agendamentos']||{},{pp:{AC0003:48,AC0005:96}});
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1700,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1200); await p.click('[data-act="bd-tvaba"][data-v="diario"]'); await H.dorme(600);
 await p.click('[data-act="bd-tvit"][data-v="e1"]'); await H.dorme(600);
 const lin=c=>p.evaluate(c=>[...document.querySelectorAll('.bd-tvit tbody tr')].filter(r=>r.innerText.includes(c)).map(r=>r.innerText.replace(/\s+/g,' ')),c);
 const th=await p.evaluate(()=>[...document.querySelectorAll('.bd-tvit th')].map(x=>x.innerText));
 ok('Janela da carga tem a coluna Estoque', th.includes('Estoque'), th.join('|'));
 let l=await lin('AC0005'); ok('Fixcol AC0005: 960 para carregar, estoque 675 → "faltam 285"; Colafix: 100 sem falta', l.some(x=>/Fixcol.*675 −285/.test(x))&&l.some(x=>/^Colafix.* 100 /.test(x)&&!/−/.test(x)), JSON.stringify(l));
 l=await lin('AC0003'); ok('AC0003 com estoque suficiente (72 ≥ 48)', l.some(x=>/ 72 /.test(x+' ')&&!/−/.test(x)), JSON.stringify(l));
 await p.screenshot({path:'/tmp/estoque-carga.png'});
 await p.click('.bd-tvit .bd-tvitc'); await H.dorme(300); await p.click('[data-act="bd-tot"]'); await H.dorme(800);
 ok('Sem o quadro vermelho "O que precisa produzir"', !(await p.$('.bd-prd')));
 const th2=await p.evaluate(()=>[...document.querySelectorAll('.bd-tvitt th')].map(x=>x.innerText.replace(/\s+/g,' ')));
 ok('Tabela: "Saldo em estoque" e "Produzir" logo depois da Quantidade', th2[3]==='Saldo em estoque'&&th2[4]==='Produzir', th2.join('|'));
 const rows=await p.evaluate(()=>[...document.querySelectorAll('.bd-tvitt tbody tr')].map(r=>({f:r.classList.contains('bd-prfalta'),t:r.innerText.replace(/\s+/g,' ')})));
 ok('Saldo ao lado: AC0005 estoque 775 → produzir 281 (3 pal.); AC0003 "✓ tem"; ordem e cor das linhas como antes', rows.some(r=>/AC0005.*775.*281.*3 pal\./.test(r.t))&&rows.some(r=>/AC0003.*72.*✓ tem/.test(r.t))&&!rows.some(r=>r.f), JSON.stringify(rows));
 await p.screenshot({path:'/home/claude/shots/tot-produzir.png'});
 await p.click('[data-act="bd-totver"][data-v="foi"]'); await H.dorme(500);
 ok('Em "Já carregou" não aparece o quadro de produzir', !(await p.$('.bd-prd')));
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
