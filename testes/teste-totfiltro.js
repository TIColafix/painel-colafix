/* 16/12/2026 · Totais do dia: filtros (empresa / precisa produzir / tem estoque), janela maior, e o já faturado não conta no saldo
   ("pode incluir filtros no o que falta carregar? pode deixar ele maior" · "mesmo que esteja faturado ele não conta né? pode colocar a informação do já faturado"). Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T=m=>new Date(Date.now()-m*60000).toISOString();
 const gi=(c,q,es)=>({c,d:'ARGAMASSA '+c,q,ca:0,at:0,um:'SC',es});
 D['cargasfocco/gerenciar']={lido:T(2),em:T(2),cargas:{'0499999901':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',est:'Sem estoque: 1 item',peds:[{n:'790001',cli:'CLIENTE ESTOQUE',it:[gi('AC0005',960,675),gi('AC0003',48,72)]}],
   outras:[{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',est:'Estoque suficiente',peds:[{n:'690001',cli:'CLIENTE ESTOQUE',it:[gi('AC0005',96,100)]}]}]},
   '0499999903':{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Faturada total',peds:[{n:'690009',cli:'CLIENTE JA FATURADO',it:[gi('AC0005',500,100)]}]}}};
 D['bordo/e1']={dia:HJ,ord:1,placa:'EST1A11',mot:'MOTORISTA ESTOQUE',cli:'CLIENTE ESTOQUE',peds:['790001','690001'],cheg:T(30),et:{},agKind:'sem',veic:'carreta',tipo:'carrega'};
 D['config/agendamentos']=Object.assign({},D['config/agendamentos']||{},{pp:{AC0003:48,AC0005:96}});
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 D['bordo/e2']={dia:HJ,ord:2,placa:'FAT2B22',mot:'MOTORISTA FATURADO',cli:'CLIENTE JA FATURADO',peds:['690009'],cheg:T(20),et:{mix:T(10),fat:T(10)},agKind:'sem',veic:'carreta',tipo:'carrega'};
 const B=await H.abrir({viewport:{width:1700,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1200); await p.click('[data-act="bd-tvaba"][data-v="diario"]'); await H.dorme(600);
 await p.click('[data-act="bd-tot"]'); await H.dorme(800);
 const rows=()=>p.evaluate(()=>[...document.querySelectorAll('.bd-tvitt tbody tr')].map(r=>r.innerText.replace(/\s+/g,' ')));
 const fl=k=>p.click(`[data-act="bd-totf"][data-k="${k[0]}"][data-v="${k[1]}"]`).then(()=>H.dorme(500));
 let r=await rows(); const a5=r.find(x=>/AC0005/.test(x))||'';
 ok('AC0005: 1.556 sc no total, "já faturado 500" na Quantidade', /1\.556/.test(a5)&&/já faturado 500/.test(a5), a5);
 ok('Faturado não conta: saldo 775 contra 1.056 não faturado → produzir 281 (não 781)', /775.*281/.test(a5)&&!/781/.test(a5), a5);
 const a3=r.find(x=>/AC0003/.test(x))||''; ok('AC0003 só em carga da Fixcol: saldo avisa "Colafix sem leitura"; AC0005 (nas duas) não avisa', /Colafix sem leitura/.test(a3)&&!/sem leitura/.test(a5), a3+' || '+a5);
 const bx=await p.evaluate(()=>{ const b=document.querySelector('.bd-totg .bd-tvitb').getBoundingClientRect(); return {w:b.width,fs:parseFloat(getComputedStyle(document.querySelector('.bd-totg')).fontSize)}; });
 ok('Janela maior: ~97% da largura e letra maior (1,4vw)', bx.w>1600&&bx.fs>23, JSON.stringify(bx));
 const fb=await p.evaluate(()=>[...document.querySelectorAll('.bd-totf button')].map(b=>b.innerText.trim()));
 ok('Barra de filtros: Todas as empresas, Colafix, Fixcol, Todos os materiais, Precisa produzir, Tem estoque', ['Todas as empresas','Colafix','Fixcol','Todos os materiais','Precisa produzir','Tem estoque'].every(t=>fb.includes(t)), fb.join('|'));
 await fl(['fE','Fixcol']); r=await rows();
 ok('Só Fixcol: AC0005 960, estoque só da Fixcol 675 → produzir 285; sem quadro de transferência', r.length===2&&/AC0005.*960.*675.*285/.test(r.find(x=>/AC0005/.test(x))||'')&&!(await p.$('.bd-transf')), r.join(' || '));
 ok('Mostra "2 de 2 materiais" e Limpar filtros', /2 de 2 materiais/.test(await p.evaluate(()=>document.querySelector('.bd-totf').innerText)));
 await fl(['fP','prod']); r=await rows();
 ok('Fixcol + Precisa produzir: só AC0005', r.length===1&&/AC0005/.test(r[0]), r.join(' || '));
 await p.click('[data-act="bd-totf"][data-k="limpa"]'); await H.dorme(500); await fl(['fP','tem']); r=await rows();
 ok('Tem estoque (todas): só AC0003', r.length===1&&/AC0003.*✓ tem/.test(r[0]), r.join(' || '));
 await fl(['fE','Colafix']); r=await rows(); const vz=await p.evaluate(()=>(document.querySelector('.bd-totvz')||{}).innerText||'');
 ok('Colafix + Tem estoque: AC0005 Colafix (96 não faturado, estoque 100) aparece', r.length===1&&/AC0005/.test(r[0]), r.join(' || ')+' '+vz);
 await p.click('[data-act="bd-totf"][data-k="limpa"]'); await H.dorme(500);
 await p.screenshot({path:'/home/claude/shots/tot-filtros.png'});
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl2=res.filter(x=>!x).length; console.log(fl2?fl2+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl2?1:0); })();
