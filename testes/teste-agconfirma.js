/* 19/12/2026 · "só o meu login marca o dia do agendamento; faturamento e analista comercial podem reagendar e pedir agendamento".
   Confirmar o 1º dia: só o dono e quem ele liga em Ajustes (config/agendamentos.confirmam). Reagendar quem já está agendado: quem edita. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
const srv=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs);
(async()=>{ const {d}=H.seed(); const D=d.docs, hj=new Date(), HJ=ymd(hj), F1=ymd(new Date(hj.getTime()+3*864e5)), F2=ymd(new Date(hj.getTime()+5*864e5));
 d.users['juliana@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'Juliana Faturamento'}; D['perfis/uFAT']={nome:'Juliana Faturamento',usuario:'juliana'}; D['acessos/uFAT']={perfil:'outro',mods:['bordo','agend'],locais:[],ativo:true};
 D['config/agendamentos']=Object.assign({transps:[],pp:{}},D['config/agendamentos']||{});
 const sol=(id,peds)=>({peds,cli:'CLIENTE '+id,repNome:'Marina',st:'recebido',aberto:true,em:new Date().toISOString(),prazoCarr:F2});
 D['bordosol/sNova']=sol('NOVA',['147100']); D['bordosol/sReag']=sol('REAG',['147200']);
 D['agendamentos/p147200']={pedido:'147200',pedidos:['147200'],cliente:'CLIENTE REAG',status:'agendado',aberto:true,data:F1,hora:'08:00',itens:[],hist:[]};
 const B=await H.abrir({viewport:{width:1600,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'juliana','fat123'); await H.dorme(3000);
 ok('Faturamento não é quem confirma', await p.evaluate(()=>Painel.agConfirma()===false));
 let r=await p.evaluate(([d])=>Painel.bordoLibera('sNova',{dia:d,hora:'09:00',veic:'TRUCK'}),[F1]); await H.dorme(700); let s=await srv(p);
 ok('Faturamento NÃO confirma o 1º dia de uma solicitação nova (nenhum agendamento criado)', r==='nao'&&!Object.keys(s).some(k=>k.startsWith('agendamentos/p147100'))&&s['bordosol/sNova'].st==='recebido', r+' '+Object.keys(s).filter(k=>k.startsWith('agendamentos/')).join(','));
 r=await p.evaluate(([d])=>Painel.bordoLibera('sReag',{dia:d,hora:'10:00',veic:'TRUCK'}),[F2]); await H.dorme(700); s=await srv(p);
 ok('Faturamento PODE reagendar quem já está agendado (147200 vai para o novo dia)', r!=='nao'&&s['agendamentos/p147200'].data===F2&&(s['agendamentos/p147200'].reag||[]).some(x=>x.de===F1), JSON.stringify(s['agendamentos/p147200']).slice(0,200));
 /* o dono libera a Juliana em Ajustes */
 await p.evaluate(()=>{ const v=JSON.parse(localStorage.getItem('__srv')); v.docs['config/agendamentos'].confirmam=['uFAT']; localStorage.setItem('__srv',JSON.stringify(v)); });
 await p.reload(); await H.dorme(3200);
 ok('Liberada em Ajustes: passa a confirmar', await p.evaluate(()=>Painel.agConfirma()===true));
 r=await p.evaluate(([d])=>Painel.bordoLibera('sNova',{dia:d,hora:'09:00',veic:'TRUCK'}),[F1]); await H.dorme(800); s=await srv(p);
 ok('Liberada: confirma a solicitação nova', r!=='nao'&&Object.entries(s).some(([k,v])=>k.startsWith('agendamentos/p147100')&&v.data===F1&&v.status==='agendado'), r);
 /* dono vê a lista em Ajustes */
 const B2=await H.abrir({viewport:{width:1600,height:950}}); const q=B2.page; const s2=await srv(p); d.docs=s2;
 await H.preparar(q,d); await q.goto(H.BASE); await H.entrar(q,'iasmyn','senha123'); await H.dorme(3000);
 ok('Dono confirma', await q.evaluate(()=>Painel.agConfirma()===true));
 await q.evaluate(()=>__T.go('agendamentos')); await H.dorme(1200); await q.click('[data-act="ag-ajustes"]'); await H.dorme(700);
 const aj=await q.evaluate(()=>{ const c=document.querySelector('.ag-confl'); return c?c.innerText.replace(/\s+/g,' ')+' | marcada='+!!document.querySelector('.ag-conf[value="uFAT"]:checked'):'sem lista'; });
 ok('Ajustes do Agendamento (dono): "Quem confirma o dia" com a Juliana marcada', /Juliana Faturamento/.test(aj)&&/marcada=true/.test(aj), aj);
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); await B2.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
