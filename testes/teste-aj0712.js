/* 07/12/2026 · pedidos de ajuste: sem a aba Painel da Produção, aba "Análise PCP" depois de Programação, sem os cartões de cima da Programação. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), t=new Date().toISOString();
 Object.keys(D).filter(k=>k.startsWith('ordens/')).forEach(k=>delete D[k]);
 D['ordens/a']={num:'401335',produto:'AC0005 - ARGAMASSA CINZA AC3 EMB PAPEL 20 KG',linha:'Linha 2',data:HJ,turno:'Dia todo',total:7200,status:'aberta',criadaEm:t,hist:[]};
 D['ordens/f']={num:'401399',produto:'AC0003 - ARGAMASSA CINZA AC2 EMB PAPEL 20 KG',linha:'',data:'',turno:'Dia todo',total:3000,status:'aberta',criadaEm:t,hist:[]}; /* sem linha */
 d.users['op@painel-colafix.app']={uid:'uOP',pass:'op123',nome:'operador'}; D['perfis/uOP']={nome:'operador',usuario:'op'}; D['acessos/uOP']={perfil:'producao',mods:['producao'],ativo:true};
 const B=await H.abrir({viewport:{width:1600,height:900}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(2500);
 await p.click('[data-mod="producao"]').catch(async()=>{ await p.evaluate(()=>{ const b=document.querySelector('[data-mod="producao"]'); b&&b.click(); }); }); await H.dorme(1200);
 const tabs=()=>p.evaluate(()=>[...document.querySelectorAll('nav.tabs .tab')].map(b=>b.textContent.trim()));
 ok('Abrir a Produção cai na Programação (não no Painel)', await p.evaluate(()=>Painel.S.view)==='programacao', await p.evaluate(()=>Painel.S.view));
 let tb=await tabs(); ok('Abas: sem "Painel", "Análise PCP" logo depois de Programação e "Importar dados" no fim', !tb.includes('Painel')&&tb[tb.indexOf('Programação')+1]==='Análise PCP'&&tb[tb.length-1]==='Importar dados', JSON.stringify(tb));
 const top=await p.evaluate(()=>({k:!!document.querySelector('.prog-k'),fila:!!document.querySelector('.pfila'),filtros:!!document.querySelector('.ofil')}));
 ok('Programação sem os cartões Abertas/Para hoje/Pendente/Sem linha; a fila das sem linha e os filtros continuam', !top.k&&top.fila&&top.filtros, JSON.stringify(top));
 await p.click('nav.tabs .tab[data-go="prodanl"]'); await H.dorme(1200);
 ok('A aba "Análise PCP" abre O que precisa produzir', await p.evaluate(()=>Painel.S.view)==='anlest', await p.evaluate(()=>Painel.S.view));
 const st=async()=>p.evaluate(()=>({v:Painel.S.view,mod:Painel.S.mod,tabs:[...document.querySelectorAll('nav.tabs .tab')].map(b=>b.textContent.trim()),cur:(document.querySelector('nav.tabs .tab[aria-current="page"]')||{}).textContent,sub:[...document.querySelectorAll('.navsub button')].map(b=>b.textContent.trim()),crumb:document.querySelector('#crumb').textContent,side:[...document.querySelectorAll('#navlist [aria-current="page"]')].map(b=>b.textContent.trim())}));
 let s1=await st(); ok('Continua na Produção: mesmas abas, "Análise PCP" marcada, menu em Produção (igual ao Calendário)', s1.mod==='producao'&&s1.tabs.includes('Calendário')&&s1.tabs.includes('Programação')&&s1.cur.trim()==='Análise PCP'&&/^Produção/.test(s1.crumb)&&s1.side.some(x=>/Produção/.test(x)), JSON.stringify(s1));
 ok('As telas da Análise ficam numa linha abaixo das abas (sem o Importar)', s1.sub.length>1&&!s1.sub.some(x=>/Base de dados|Importar/.test(x)), JSON.stringify(s1.sub));
 if(s1.sub.length>1){ await p.click('.navsub button:nth-child(2)'); await H.dorme(900); const s2=await st(); ok('Trocar de tela da Análise continua dentro da Produção', s2.mod==='producao'&&s2.v!=='anlest'&&s2.cur.trim()==='Análise PCP', JSON.stringify(s2)); }
 await p.click('nav.tabs .tab[data-go="calendario"]'); await H.dorme(800);
 ok('Volta para o Calendário pela mesma barra', await p.evaluate(()=>Painel.S.view)==='calendario');
 await p.click('nav.tabs .tab[data-go="prodimp"]'); await H.dorme(1200);
 const s3=await st(); ok('"Importar dados" abre o upload do sistema dentro da Produção', s3.v==='anlbase'&&s3.mod==='producao'&&s3.cur.trim()==='Importar dados'&&s3.side.some(x=>/Produção/.test(x))&&!s3.side.some(x=>/Importar dados/.test(x)), JSON.stringify(s3));
 await p.screenshot({path:'/home/claude/shots/aj0812-imp.png'});
 const lat=await p.evaluate(()=>[...document.querySelectorAll('#navlist button')].map(b=>b.textContent.trim()));
 ok('Menu lateral sem "Análise PCP" e sem "Importar dados" (nem em Outros)', !lat.some(x=>/^Análise PCP$|^Importar dados$/.test(x)), JSON.stringify(lat));
 await p.evaluate(()=>__T.go('programacao')); await H.dorme(400); await p.evaluate(()=>{ Painel.S.mod='comercial'; __T.go('anlmes'); }); await H.dorme(900);
 const s4=await st(); ok('Ir para uma tela da Análise por outro caminho (busca, aviso) também abre dentro da Produção', s4.mod==='producao'&&s4.cur&&s4.cur.trim()==='Análise PCP', JSON.stringify(s4));
 await p.click('nav.tabs .tab[data-go="prodanl"]').catch(()=>{}); await p.evaluate(()=>__T.go('programacao')); await H.dorme(500); await p.click('nav.tabs .tab[data-go="prodanl"]'); await H.dorme(1000);
 await p.evaluate(()=>__T.go('prodpainel')); await H.dorme(800);
 ok('Link antigo do Painel da produção vai para a Programação', await p.evaluate(()=>Painel.S.view)==='programacao');
 await p.screenshot({path:'/home/claude/shots/aj0712.png'});
 ok('Sem erros', !er.length, er.join(' | '));
 /* quem não vê a Análise não ganha a aba */
 const B2=await H.abrir({viewport:{width:1400,height:900}}); const q=B2.page; await H.preparar(q,d); await q.goto(H.BASE); await H.entrar(q,'op','op123'); await H.dorme(2000);
 await q.evaluate(()=>__T.go('programacao')); await H.dorme(1000);
 const t2=await q.evaluate(()=>[...document.querySelectorAll('nav.tabs .tab')].map(b=>b.textContent.trim()));
 ok('Sem acesso à Análise: sem a aba "Análise PCP" (e sem Painel)', !t2.includes('Análise PCP')&&!t2.includes('Painel'), JSON.stringify(t2));
 await B2.browser.close(); await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
