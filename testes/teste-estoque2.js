/* 04/12/2026 · Estoque do Focco em mais lugares: selo nos cartões do quadro, janela de agendar, Totais "falta produzir",
   avisos no Meu dia e "sem estoque" na TV do diário. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T=m=>new Date(Date.now()-m*60000).toISOString();
 const gi=(c,q,es)=>({c,d:'ARGAMASSA '+c,q,ca:0,at:0,um:'SC',es});
 D['cargasfocco/gerenciar']={lido:T(2),em:T(2),cargas:{
   '0488888801':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[{n:'780001',cli:'CLIENTE SEM AGENDA',it:[gi('AC0001',96,0)]}]},
   '0488888802':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[{n:'780002',cli:'CLIENTE OK',it:[gi('AC0005',96,675)]}]},
   '0488888803':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[{n:'780003',cli:'CLIENTE AGENDADO',it:[gi('AC0001',48,0)]}]}}};
 const it=(c,q)=>({cod:c,desc:'ARGAMASSA '+c,un:'SC',qtd:q,atend:0,canc:0,pend:q,valor:0});
 D['agendamentos/a3']={pedido:'780003',carga:'0488888803',empresa:{cod:'9',nome:'FIXCOL'},cliente:'CLIENTE AGENDADO',status:'agendado',aberto:true,data:HJ,itens:[it('AC0001',48)],hist:[]};
 D['bordo/e1']={dia:HJ,ord:1,placa:'EST1A11',mot:'MOTORISTA SEM',cli:'CLIENTE AGENDADO',peds:['780003'],agIds:['a3'],cheg:T(30),et:{},agKind:'agendado',agData:HJ,veic:'carreta',tipo:'carrega'};
 D['config/agendamentos']=Object.assign({},D['config/agendamentos']||{},{pp:{AC0001:48,AC0005:96}});
 const B=await H.abrir({viewport:{width:1800,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(3000);
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(2500);
 const card=t=>p.evaluate(t=>{ const c=[...document.querySelectorAll('.bd-cols .bd-cd')].find(x=>x.innerText.includes(t)); return c?c.innerText.replace(/\s+/g,' '):''; },t);
 let c=await card('CLIENTE SEM AGENDA'); ok('Quadro · carga do Focco sem estoque: selo "Sem estoque: AC0001"', /Sem estoque: AC0001/.test(c), c);
 c=await card('CLIENTE OK'); ok('Quadro · carga com estoque: "✓ Estoque ok"', /Estoque ok/.test(c), c);
 c=await card('CLIENTE AGENDADO'); ok('Quadro · agendamento direto sem estoque também mostra o selo', /Sem estoque: AC0001/.test(c), c);
 await p.screenshot({path:'/tmp/estoque-quadro.png'});
 await p.evaluate(()=>window.Painel&&window.Painel.agAbrir?window.Painel.agAbrir('a3'):null); await H.dorme(1200);
 const jan=await p.evaluate(()=>{ const x=document.querySelector('.ag-estf'); return x?x.innerText.replace(/\s+/g,' '):''; });
 ok('Janela de agendar mostra o que falta no estoque do Focco', /Estoque no Focco.*falta 1 item/.test(jan)&&/AC0001 · precisa 48, tem 0 → faltam 48/.test(jan), jan);
 await p.evaluate(()=>{ try{ window.__agend.jan&&window.__agend.jan.fechar(); }catch(e){} }); await H.dorme(300);
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1500); await p.click('[data-act="bd-tvaba"][data-v="diario"]'); await H.dorme(800);
 const cel=await p.evaluate(()=>{ const r=[...document.querySelectorAll('.bd-tvtab tbody tr')].find(x=>x.innerText.includes('MOTORISTA SEM')); return r?r.innerText.replace(/\s+/g,' '):''; });
 ok('TV do diário: "sem estoque" embaixo da carga do caminhão no pátio', /sem estoque/.test(cel), cel);
 await p.click('[data-act="bd-tvaba"][data-v="agend"]'); await H.dorme(600); await p.click('[data-act="bd-tot"]'); await H.dorme(600);
 await p.click('[data-act="bd-tot"][data-v="prox"]'); await H.dorme(600);
 const tot=await p.evaluate(()=>{ const x=document.querySelector('.bd-tvit[aria-label="Totais do dia"]'); return x?x.innerText.replace(/\s+/g,' '):''; });
 ok('Totais · "Hoje até … · falta produzir" com o resumo do que falta', /falta produzir/.test(tot)&&/1 material sem estoque suficiente para os próximos dias: AC0001 Fixcol faltam 48/.test(tot), tot.slice(0,400));
 await p.click('.bd-tvit .bd-tvitc'); await H.dorme(300);
 await p.evaluate(()=>__T.go('meudia')); await H.dorme(2000);
 const md=await p.evaluate(()=>document.querySelector('#view').innerText.replace(/\s+/g,' '));
 ok('Meu dia: carga agendada para hoje sem estoque', /1 carga agendada para hoje sem estoque/.test(md), (md.match(/.{0,80}sem estoque.{0,80}/g)||[]).join(' | '));
 ok('Meu dia: caminhão no pátio esperando item sem estoque', /1 caminhão no pátio esperando item sem estoque/.test(md), '');
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
