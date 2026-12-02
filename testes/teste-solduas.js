/* 02/12/2026 · "o que ele faz quando o agendamento tem duas cargas, tem como ele considerar": a solicitação olha pedido por pedido;
   só fica pronta para confirmar quando todos têm dia, mostra o que falta e, ao confirmar, não muda o dia de cada carga. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), D1=ymd(new Date(Date.now()+864e5)), D2=ymd(new Date(Date.now()+2*864e5)), t=new Date().toISOString();
 D['config/bordo']={reps:[{id:'r1',nome:'Rep Teste',tok:'tok-teste-0000000000001',ativo:true}]};
 D['bordosol/s1']={peds:['500001','500002','500003'],cli:'CLIENTE DUAS CARGAS',repId:'r1',repNome:'Rep Teste',st:'avaliacao',aberto:true,origem:'painel',recebido:t,prazoConf:HJ+'T23:00:00',prazoCarr:D2,quer:{dia:D1},hist:[]};
 const gi=c=>({c,d:'PRODUTO '+c,um:'SC',q:96,at:0,sd:96,ca:0,kg:1920});
 D['cargasfocco/gerenciar']={lido:t,em:t,cargas:{'0212202601':{dia:HJ,sit:'Fechada',peds:[{n:'500001',it:[gi('AA1')]},{n:'500003',it:[gi('AA2')]}]},'0212202602':{dia:HJ,sit:'Aberta',peds:[{n:'500002',it:[gi('AA3')]}]}}};
 D['agendamentos/c0212202601']={pedido:'500001',pedidos:['500001','500003'],carga:'0212202601',cliente:'CLIENTE DUAS CARGAS',status:'agendado',aberto:true,data:D1,hora:'08:00',itens:[gi('AA1')],hist:[]};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1440,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message)); p.on('dialog',x=>x.accept());
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(1400);
 let t1=await p.evaluate(()=>(document.querySelector('.bd-avl')||{}).innerText||'');
 ok('Uma carga agendada e outra só no Focco: mostra o que tem dia e o que falta', /Agendado: carga 0212202601/.test(t1)&&/Falta: carga 0212202602 montada no Focco, falta agendar/.test(t1)&&/Confirmar só o que já tem dia/.test(t1)&&!/Confirmar ao representante/.test(t1), t1);
 await p.evaluate(d2=>window.Painel.db().collection('agendamentos').doc('c0212202602').set({pedido:'500002',carga:'0212202602',cliente:'CLIENTE DUAS CARGAS',status:'agendado',aberto:true,data:d2,hora:'10:00',itens:[],hist:[]}),D2); await H.dorme(1500);
 t1=await p.evaluate(()=>(document.querySelector('.bd-avl')||{}).innerText||'');
 ok('As duas cargas com dia: mostra as duas e libera o Confirmar', /2 cargas em horários diferentes/.test(t1)&&/carga 0212202601/.test(t1)&&/carga 0212202602/.test(t1)&&/Confirmar ao representante/.test(t1), t1);
 await p.click('[data-act="bd-s-conf"][data-v="s1"]'); await H.dorme(1500);
 const s=await p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs);
 ok('Confirmar guarda as duas cargas na solicitação', s['bordosol/s1'].st==='liberado'&&(s['bordosol/s1'].lib.cargas||[]).length===2&&s['bordosol/s1'].lib.dia===D1, JSON.stringify(s['bordosol/s1'].lib));
 ok('Confirmar não muda o dia de nenhuma carga', s['agendamentos/c0212202601'].data===D1&&s['agendamentos/c0212202601'].hora==='08:00'&&s['agendamentos/c0212202602'].data===D2&&s['agendamentos/c0212202602'].hora==='10:00', [s['agendamentos/c0212202601'].data,s['agendamentos/c0212202602'].data].join(' '));
 await p.click('[data-act="bd-s-ped"][data-v="s1"]'); await H.dorme(300); await p.fill('#bd-pe-s1','500001, 500003 500009'); await p.keyboard.press('Enter'); await H.dorme(1000);
 { const s2=await p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs); ok('Editar os pedidos da solicitação (Enter salva e fica no histórico)', s2['bordosol/s1'].peds.join(',')==='500001,500003,500009'&&/Pedidos alterados: 500001, 500002, 500003 → 500001, 500003, 500009/.test(JSON.stringify(s2['bordosol/s1'].hist)), s2['bordosol/s1'].peds.join(',')); }
 await p.click('[data-act="bd-s-ped"][data-v="s1"]'); await H.dorme(300); await p.fill('#bd-pe-s1','abc'); await p.click('[data-act="bd-s-pok"][data-v="s1"]'); await H.dorme(400);
 ok('Pedido vazio é recusado', /Digite pelo menos um número de pedido/.test(await p.evaluate(()=>document.body.innerText)));
 console.log('erros:',er); console.log(res.every(r=>r.ok)?'TODOS PASSARAM ('+res.length+')':'FALHOU ('+res.filter(r=>!r.ok).length+')'); await B.browser.close(); process.exit(0); })().catch(e=>{ console.error('ERRO',e); process.exit(1); });
