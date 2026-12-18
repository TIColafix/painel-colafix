/* 18/12/2026 · "precisamos melhorar a organização dessa tela, o hoje, amanhã e outros dias ficam parecendo o mesmo; falta a informação de quantos faltam chegar". Base: teste-semcarga. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,350):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), AM=(()=>{ let x=new Date(); do{ x=new Date(x.getTime()+864e5); }while(x.getDay()===0||x.getDay()===6); return ymd(x); })() /* próximo dia útil (a TV só mostra dias úteis) */, T=m=>new Date(Date.now()-m*60000).toISOString();
 const gi=(c,q)=>({c,d:'ARGAMASSA '+c,q,ca:0,at:0,um:'SC',kg:q*20});
 const cg=(cli,fat)=>({dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat,peds:[{n:'1'+cli.length,cli,it:[gi('AC0005',96)]}]});
 D['cargasfocco/gerenciar']={lido:T(2),em:T(2),cargas:{'17120001':cg('CLIENTE FATURADO','Faturada total'),'17120002':cg('CLIENTE SEPARADO','Pendente'),'17120003':cg('CLIENTE JA FOI','Pendente'),'17120004':cg('CLIENTE PARCIAL','Faturada parcial')}};
 const ag=(id,carga,cli,dia)=>D['agendamentos/'+id]={pedido:'9'+id,carga,empresa:{cod:'1',nome:'COLAFIX'},cliente:cli,rep:'REP',status:'agendado',aberto:true,data:dia||HJ,hora:'09:00',itens:[],hist:[]};
 ag('a1','17120001','CLIENTE FATURADO'); ag('a2','17120002','CLIENTE SEPARADO'); ag('a3','17120003','CLIENTE JA FOI'); ag('a4','17120004','CLIENTE PARCIAL',AM); { const x=new Date(Date.now()+3*864e5); ag('a7','17120001','CLIENTE DEPOIS',ymd(x)); }
 D['agendamentos/a5']={pedido:'1'+'CLIENTE PARCIAL'.length,carga:'',empresa:{cod:'1',nome:'COLAFIX'},cliente:'SEM NUMERO MAS NO FOCCO',status:'agendado',aberto:true,data:HJ,hora:'10:00',itens:[],hist:[]};
 D['agendamentos/a6']={pedido:'999777',carga:'',empresa:{cod:'1',nome:'COLAFIX'},cliente:'SOLAR CASA',status:'agendado',aberto:true,data:HJ,hora:'11:00',itens:[{cod:'AC0005',desc:'X',un:'SC',qtd:10,pend:10}],hist:[]};
 D['sepantes/17120002']={num:'17120002',dia:HJ,em:T(60),por:'faturamento',its:[]};
 D['bordosol/s1']={peds:['94'],cli:'CLIENTE PARCIAL',repId:'r1',repNome:'Rep',st:'liberado',aberto:true,origem:'painel',recebido:T(900),prazoConf:HJ+'T12:00:00',prazoCarr:AM,quer:{dia:AM},lib:{dia:AM,hora:'09:00',agId:'a4'},hist:[]};
 D['agendamentos/a4'].pedido='94';
 const B=await H.abrir({viewport:{width:1890,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(3000);
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1500); await p.click('[data-act="bd-tvaba"][data-v="agend"]').catch(()=>{}); await H.dorme(900);
 const rows=()=>p.evaluate(()=>[...document.querySelectorAll('.bd-tvtab tbody tr')].map(t=>t.innerText.replace(/\s+/g,' ')));
 const dias=await p.evaluate(()=>[...document.querySelectorAll('.bd-tvtab tr.dia')].map(r=>({c:r.className,t:r.innerText.replace(/\s+/g,' '),bg:getComputedStyle(r.querySelector('td')).backgroundColor})));
 ok('Três estilos de dia: hoje (azul escuro), amanhã (azul) e outros (claro)', dias.length>=3&&dias[0].c.includes('d0')&&dias.some(d=>d.c.includes('d1'))&&dias.some(d=>d.c.includes('dn'))&&new Set(dias.map(d=>d.bg)).size>=3, JSON.stringify(dias));
 ok('Hoje mostra "Faltam chegar" no cabeçalho do dia', /HOJE · .*Faltam chegar \d+/i.test(dias[0].t), dias[0].t);
 ok('Próximo dia útil escrito como "Amanhã" ou "Próximo dia"', /^(AMANHÃ|PRÓXIMO DIA) ·/i.test(dias[1].t), dias.map(d=>d.t).join(' | '));
 const kp=await p.evaluate(()=>[...document.querySelectorAll('.bd-tvk span')].map(s=>s.innerText.replace(/\s+/g,' ')));
 ok('Topo: "Faltam chegar" logo depois de "Agendados hoje"', /Agendados hoje/.test(kp[0])&&/Faltam chegar/.test(kp[1]), kp.join(' | '));
 await p.screenshot({path:'/home/claude/shots/tv-ag-dias.png'});
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
