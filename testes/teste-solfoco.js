/* 30/11/2026 · "não reconheceu que a carga veio do sistema": a solicitação vai para "Carga montada" quando o robô acha a carga no Focco
   (Gerenciar cargas), mesmo antes de ela virar agendamento. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), AM=ymd(new Date(Date.now()+2*864e5)), t=new Date().toISOString();
 D['config/bordo']={reps:[{id:'r1',nome:'Rep Teste',tok:'tok-teste-0000000000001',ativo:true}]};
 D['bordosol/s1']={peds:['170172'],cli:'CLIENTE FOCCO',repId:'r1',repNome:'Rep Teste',st:'recebido',aberto:true,origem:'painel',recebido:t,prazoConf:HJ+'T12:00:00',prazoCarr:AM,quer:{dia:HJ},hist:[]};
 D['bordosol/s2']={peds:['170300','170301'],cli:'CLIENTE PARCIAL',repId:'r1',repNome:'Rep Teste',st:'recebido',aberto:true,origem:'painel',recebido:t,prazoConf:HJ+'T12:00:00',prazoCarr:AM,quer:{dia:HJ},hist:[]};
 D['bordosol/s4']={peds:['170400'],cli:'CLIENTE FATURADO',repId:'r1',repNome:'Rep Teste',st:'recebido',aberto:true,origem:'painel',recebido:t,prazoConf:HJ+'T12:00:00',prazoCarr:AM,quer:{dia:HJ},hist:[]};
 D['bordosol/s3']={peds:['999999'],cli:'CLIENTE SEM CARGA',repId:'r1',repNome:'Rep Teste',st:'recebido',aberto:true,origem:'painel',recebido:t,prazoConf:HJ+'T12:00:00',prazoCarr:AM,quer:{dia:HJ},hist:[]};
 const gi=c=>({c,d:'PRODUTO '+c+' 20 KG',um:'SC',q:96,at:0,sd:96,ca:0,kg:1920});
 D['cargasfocco/gerenciar']={lido:t,em:t,cargas:{'3011202610':{dia:HJ,emp:'Empresa 9 - FIXCOL',sit:'Aberta',peds:[{n:'170172',cli:'CLIENTE FOCCO',it:[gi('AA0001')]}]},
   '3011202612':{dia:HJ,emp:'Empresa 9 - FIXCOL',sit:'Fechada',fat:'Faturada totalmente',peds:[{n:'170400',cli:'CLIENTE FATURADO',it:[gi('AA0003')]}]},
   '3011202611':{dia:HJ,emp:'Empresa 9 - FIXCOL',sit:'Aberta',peds:[{n:'170300',cli:'CLIENTE PARCIAL',it:[gi('AA0002')]}]}}};
 const ONT=ymd(new Date(Date.now()-2*864e5));
 D['bordosol/s5']={peds:['170500'],cli:'CLIENTE JA CARREGOU',repId:'r1',repNome:'Rep Teste',st:'recebido',aberto:true,origem:'painel',recebido:t,prazoConf:HJ+'T12:00:00',prazoCarr:AM,quer:{dia:HJ},hist:[]};
 D['bordo/b1']={dia:ONT,ord:4,placa:'ABC1D23',mot:'MOTORISTA TESTE',peds:['170500'],cheg:ONT+'T08:00:00.000Z',et:{fim:ONT+'T10:30:00.000Z'}};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1440,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message)); p.on('dialog',x=>x.accept());
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(1400);
 const col=n=>p.evaluate(n=>{ const c=[...document.querySelectorAll('[data-bd-drag]')].find(e=>e.innerText.includes(n)); if(!c) return ''; const z=c.closest('[data-bd-drop]'); return (z&&z.dataset.bdDrop)||''; },n);
 const card=n=>p.evaluate(n=>{ const c=[...document.querySelectorAll('[data-bd-drag]')].find(e=>e.innerText.includes(n)); return c?c.innerText.replace(/\s+/g,' '):''; },n);
 ok('Carga achada no Focco: a solicitação vai para "Carga montada"', await col('CLIENTE FOCCO')==='carga', await col('CLIENTE FOCCO'));
 const c1=await card('CLIENTE FOCCO');
 ok('Cartão diz a carga do Focco e manda avaliar no Agendamentos', /Carga 3011202610 montada no Focco/.test(c1)&&/Agendar a carga/.test(c1)&&!/Falta montar a carga/.test(c1), c1);
 const c2=await card('CLIENTE PARCIAL');
 ok('Carga com só parte dos pedidos: avisa quais faltam', /carga parcial: faltam os pedidos 170301/.test(c2), c2);
 const c4=await card('CLIENTE FATURADO'); ok('Carga já faturada (lida com as faturadas de 7 dias): continua em "Carga montada" e diz que faturou', await col('CLIENTE FATURADO')==='carga'&&/3011202612 \(já faturada\)/.test(c4), c4);
 ok('Sem carga no Focco continua em "recebidas"', await col('CLIENTE SEM CARGA')==='rec');
 /* pesquisar (30/11) */
 const vis=()=>p.evaluate(()=>[...document.querySelectorAll('.bd-cd')].filter(e=>e.style.display!=='none').map(e=>e.innerText.split('\n')[0]));
 await p.fill('#bd-sq','170301'); await H.dorme(300); let v=await vis(); ok('Pesquisar pelo pedido deixa só a solicitação dele', v.length===1&&/CLIENTE PARCIAL/.test(v[0]), JSON.stringify(v));
 await p.fill('#bd-sq','3011202610'); await H.dorme(300); v=await vis(); ok('Pesquisar pelo número da carga do Focco (acha a solicitação e o cartão da carga na coluna do Focco, desde 03/12)', v.some(x=>/CLIENTE FOCCO/.test(x))&&v.every(x=>/CLIENTE FOCCO|Carga 3011202610/.test(x)), JSON.stringify(v));
 await p.fill('#bd-sq','sem carga'); await H.dorme(300); v=await vis(); const cont=await p.evaluate(()=>[...document.querySelectorAll('.bd-colh span')].map(e=>e.textContent).join('|'));
 ok('Pesquisar pelo cliente e a contagem mostra "N de M"', v.length===1&&/1 de/.test(cont), JSON.stringify(v)+' '+cont);
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(600); v=await vis(); ok('A pesquisa continua depois de redesenhar', v.length===1&&await p.inputValue('#bd-sq')==='sem carga');
 await p.fill('#bd-sq',''); await H.dorme(300);
 await p.evaluate(()=>{ const c=[...document.querySelectorAll('[data-bd-drag]')].find(e=>e.innerText.includes('CLIENTE FOCCO')); c.querySelector('[data-act="bd-s-irag"]').click(); }); await H.dorme(1500);
 const ag=await p.evaluate(()=>({sq:(document.getElementById('bd-sq')||{}).value||'',escondidos:[...document.querySelectorAll('#view .bd-cd')].filter(x=>x.style.display==='none').length,quadro:!!document.querySelector('#view .bd-cols'),lista:!!document.querySelector('#view .ag-head'),jan:!!window.__agend.ed,txt:[...document.querySelectorAll('dialog[open],.pc-jan,.ag-jan,#ag-diario')].map(e=>e.innerText.replace(/\s+/g,' ').slice(0,200)).join(' | ')}));
 ok('"Agendar a carga" (04/12) abre a janela de agendar em cima do quadro, sem ir para a Lista e sem filtrar o quadro', ag.quadro&&!ag.lista&&ag.jan&&/3011202610/.test(ag.txt)&&!ag.sq&&!ag.escondidos, JSON.stringify(ag));
 await p.evaluate(()=>{ try{ window.__agend.jan&&window.__agend.jan.fechar(); }catch(e){} });
 await H.dorme(4500); await p.evaluate(()=>__T.go('agsol')); await H.dorme(800);
 const cc=await p.evaluate(()=>{ const c=[...document.querySelectorAll('.bd-cd')].find(e=>e.innerText.includes('CLIENTE JA CARREGOU')); return c?{col:(c.closest('[data-bd-drop]')||{}).dataset.bdDrop,t:c.innerText.replace(/\s+/g,' ')}:null; });
 const sv=await p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs['bordosol/s5']);
 if(process.env.SHOT){ await p.setViewportSize({width:1600,height:900}); await H.dorme(400); await p.screenshot({path:'/tmp/sh/sol-4col.png'}); }
 ok('Pedido finalizado no diário de bordo de outro dia: solicitação vai para "Carregada"', cc&&cc.col==='carr'&&/Carregado/.test(cc.t)&&/Diário nº 4/.test(cc.t)&&sv.carregado&&sv.aberto===false, JSON.stringify(cc)+' '+JSON.stringify({c:sv.carregado,a:sv.aberto}));
 ok('Sem erros', !er.length, er.join(' | '));
 const f=res.filter(r=>!r.ok).length; console.log(f?f+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); await B.browser.close(); process.exit(f?1:0); })();
