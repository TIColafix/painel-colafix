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
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1440,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message)); p.on('dialog',x=>x.accept());
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(1400);
 const col=n=>p.evaluate(n=>{ const c=[...document.querySelectorAll('[data-bd-drag]')].find(e=>e.innerText.includes(n)); if(!c) return ''; const z=c.closest('[data-bd-drop]'); return (z&&z.dataset.bdDrop)||''; },n);
 const card=n=>p.evaluate(n=>{ const c=[...document.querySelectorAll('[data-bd-drag]')].find(e=>e.innerText.includes(n)); return c?c.innerText.replace(/\s+/g,' '):''; },n);
 ok('Carga achada no Focco: a solicitação vai para "Carga montada"', await col('CLIENTE FOCCO')==='carga', await col('CLIENTE FOCCO'));
 const c1=await card('CLIENTE FOCCO');
 ok('Cartão diz a carga do Focco e manda avaliar no Agendamentos', /Carga 3011202610 montada no Focco/.test(c1)&&/Avaliar no Agendamentos/.test(c1)&&!/Falta montar a carga/.test(c1), c1);
 const c2=await card('CLIENTE PARCIAL');
 ok('Carga com só parte dos pedidos: avisa quais faltam', /carga parcial: faltam os pedidos 170301/.test(c2), c2);
 const c4=await card('CLIENTE FATURADO'); ok('Carga já faturada (lida com as faturadas de 7 dias): continua em "Carga montada" e diz que faturou', await col('CLIENTE FATURADO')==='carga'&&/3011202612 \(já faturada\)/.test(c4), c4);
 ok('Sem carga no Focco continua em "recebidas"', await col('CLIENTE SEM CARGA')==='rec');
 /* pesquisar (30/11) */
 const vis=()=>p.evaluate(()=>[...document.querySelectorAll('.bd-cd')].filter(e=>e.style.display!=='none').map(e=>e.innerText.split('\n')[0]));
 await p.fill('#bd-sq','170301'); await H.dorme(300); let v=await vis(); ok('Pesquisar pelo pedido deixa só a solicitação dele', v.length===1&&/CLIENTE PARCIAL/.test(v[0]), JSON.stringify(v));
 await p.fill('#bd-sq','3011202610'); await H.dorme(300); v=await vis(); ok('Pesquisar pelo número da carga do Focco', v.length===1&&/CLIENTE FOCCO/.test(v[0]), JSON.stringify(v));
 await p.fill('#bd-sq','sem carga'); await H.dorme(300); v=await vis(); const cont=await p.evaluate(()=>[...document.querySelectorAll('.bd-colh span')].map(e=>e.textContent).join('|'));
 ok('Pesquisar pelo cliente e a contagem mostra "N de M"', v.length===1&&/1 de/.test(cont), JSON.stringify(v)+' '+cont);
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(600); v=await vis(); ok('A pesquisa continua depois de redesenhar', v.length===1&&await p.inputValue('#bd-sq')==='sem carga');
 await p.fill('#bd-sq',''); await H.dorme(300);
 await p.evaluate(()=>{ const c=[...document.querySelectorAll('[data-bd-drag]')].find(e=>e.innerText.includes('CLIENTE FOCCO')); c.querySelector('[data-act="bd-s-irag"]').click(); }); await H.dorme(1500);
 const ag=await p.evaluate(()=>({aba:window.__agend.aba,q:(document.getElementById('ag-q')||{}).value,vis:[...document.querySelectorAll('.ag-fl')].filter(e=>e.style.display!=='none').map(e=>e.innerText.slice(0,30))}));
 ok('"Avaliar no Agendamentos" abre Do Focco já na carga', ag.aba==='focco'&&ag.q==='3011202610'&&ag.vis.length===1&&/3011202610/.test(ag.vis[0]), JSON.stringify(ag));
 ok('Sem erros', !er.length, er.join(' | '));
 const f=res.filter(r=>!r.ok).length; console.log(f?f+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); await B.browser.close(); process.exit(f?1:0); })();
