/* 02/12/2026 · o mesmo nº de carga na Colafix (empresa 1) e na Fixcol (empresa 9): o robô manda a 2ª em cargas[nº].outras.
   O painel mostra as duas no "Do Focco", agenda cada uma com a sua empresa e a solicitação acha o pedido da Fixcol. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), D2=ymd(new Date(Date.now()+2*864e5)), t=new Date().toISOString();
 const gi=c=>({c,d:'PRODUTO '+c,um:'SC',q:96,at:0,sd:96,ca:0,kg:20});
 D['cargasfocco/gerenciar']={lido:t,em:t,cargas:{'0212202604':{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',peds:[{n:'600001',cli:'CLIENTE COLAFIX',it:[gi('AC0001')]}],
   outras:[{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[{n:'700001',cli:'CLIENTE FIXCOL',it:[gi('FX0001')]}]}]}}};
 D['cargasfocco/'+HJ]={dia:HJ,lido:t,em:t,cargas:{'0212202604':{emp:'Empresa 1 - COLAFIX',sit:'Fechada',it:[Object.assign(gi('AC0001'),{pl:1920})],outras:[{emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',it:[Object.assign(gi('FX0001'),{pl:1920})]}]}}};
 D['bordo/b1']={dia:HJ,ord:7,placa:'IHE3382',mot:'LUCAS MACIEL',peds:['700001'],cheg:new Date().toISOString(),et:{},agKind:'sem'};
 D['bordo/b2']={dia:HJ,ord:8,placa:'RWF3D34',mot:'JAIRTON',peds:['600009'],cheg:new Date().toISOString(),et:{},agKind:'sem'};
 D['agendamentos/p600009']={pedido:'600009',carga:'0212202699',empresa:{cod:'1',nome:'COLAFIX'},cliente:'CLIENTE AG',status:'agendado',aberto:true,data:HJ,itens:[],hist:[]};
 D['config/bordo']={reps:[{id:'r1',nome:'Rep Teste',tok:'tok-teste-0000000000001',ativo:true}]};
 D['bordosol/s1']={peds:['700001'],cli:'CLIENTE FIXCOL',repId:'r1',repNome:'Rep Teste',st:'recebido',aberto:true,origem:'painel',recebido:t,prazoConf:HJ+'T23:00:00',prazoCarr:D2,quer:{dia:D2},hist:[]};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1440,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message)); p.on('dialog',x=>x.accept());
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(1400);
 const t1=await p.evaluate(()=>(document.querySelector('#bd-cd-s1')||{}).innerText||'');
 ok('Solicitação acha a carga da Fixcol com o mesmo nº', /Carga 0212202604 \(Fixcol\) montada no Focco/.test(t1), t1.replace(/\n/g,' | '));
 await p.evaluate(()=>{ window.__agend&&(window.__agend.aba='focco'); __T.go('agendamentos'); }); await H.dorme(1500);
 const lst=await p.evaluate(()=>[...document.querySelectorAll('[data-act="ag-focag"]')].map(b=>b.dataset.v));
 ok('Do Focco mostra as duas cargas (uma por empresa)', lst.includes('0212202604')&&lst.includes('0212202604~9'), JSON.stringify(lst));
 await p.click('[data-act="ag-focag"][data-v="0212202604~9"]'); await H.dorme(900);
 const jan=await p.evaluate(()=>document.body.innerText);
 ok('Sem agendamento, o nº do diário aparece pelo pedido (lista e janela)', /No diário de bordo hoje: caminhão nº 7/.test(await p.evaluate(()=>document.body.innerText))&&await p.evaluate(()=>(document.getElementById('ag-diario')||{}).value==='7')&&/Veio do Diário de bordo de hoje: caminhão nº 7/.test(jan), await p.evaluate(()=>(document.getElementById('ag-diario')||{}).value));
 ok('Agendar a da Fixcol abre com o pedido e o cliente da Fixcol', /700001/.test(jan)&&/CLIENTE FIXCOL/.test(jan), (jan.match(/CLIENTE FIXCOL[\s\S]{0,80}/)||[''])[0]);
 await p.evaluate(()=>{ try{ window.__agend.jan&&window.__agend.jan.fechar(); }catch(e){} }); await H.dorme(400);
 await p.evaluate(()=>__T.go('bordo')); await H.dorme(1500);
 const lk=await p.evaluate(()=>[...document.querySelectorAll('[data-act="bd-cg"]')].map(b=>b.dataset.v+':'+b.textContent.trim()));
 ok('Diário: atalho para a carga (pelo agendamento e pelo Do Focco)', lk.some(x=>/^b2:carga 0212202699/.test(x))&&lk.some(x=>/^b1:carga 0212202604 \(Fixcol\) \(Do Focco\)/.test(x)), JSON.stringify(lk));
 await p.click('[data-act="bd-cg"][data-v="b2"]'); await H.dorme(2500);
 ok('Atalho abre o agendamento da carga', await p.evaluate(()=>!!document.getElementById('ag-diario')&&window.__agend.ed&&window.__agend.ed.id==='p600009'), await p.evaluate(()=>[!!document.getElementById('ag-diario'),JSON.stringify((window.__agend.ed||{}).id),document.querySelectorAll('dialog,.pc-jan,.jan').length].join(' ')));
 await p.evaluate(()=>{ try{ window.__agend.jan&&window.__agend.jan.fechar(); }catch(e){} }); await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1500);
 ok('TV do diário mostra o nº da carga', /carga 0212202699/.test(await p.evaluate(()=>document.querySelector('.bd-tvtab').innerText)));
 await p.click('[data-act="bd-tvcong"]'); await H.dorme(300);
 ok('Congelar a TV para de trocar de aba (e fica guardado)', await p.evaluate(()=>localStorage.getItem('bdTvCong')==='diario'&&/Voltar a trocar/.test(document.querySelector('[data-act="bd-tvcong"]').textContent)));
 console.log('erros:',er); console.log(res.every(r=>r.ok)?'TODOS PASSARAM ('+res.length+')':'FALHOU ('+res.filter(r=>!r.ok).length+')'); await B.browser.close(); process.exit(0); })().catch(e=>{ console.error('ERRO',e); process.exit(1); });
