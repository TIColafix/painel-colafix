/* 02/12/2026 · esperando data com carga que saiu do Focco (sumiu ou faturada) e sem solicitação vai para "Saíram do Focco". Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=H.seed(); const D=d.docs, T0=new Date().toISOString(), ant=new Date(Date.now()-6*3600e3).toISOString();
 const ag=(id,c,cli,ped)=>D['agendamentos/'+id]={pedido:ped,pedidos:[ped],carga:c,empresa:{cod:'1',nome:'COLAFIX'},cliente:cli,origem:'focco',status:'aguardando',aberto:true,data:'',itens:[{cod:'AC0001',desc:'ARG',un:'SC',qtd:96,pend:96}],hist:[],criadoEm:T0};
 ag('a1','27112602','CLIENTE FATURADO','146542'); ag('a2','2711202616','CLIENTE SUMIU','170001'); ag('a3','2711202604','CLIENTE COM SOLICITACAO','170068'); ag('a4','3122609','CLIENTE NORMAL','170100');
 D['cargasfocco/gerenciar']={lido:T0,em:T0,cargas:{'27112602':{dia:'2026-11-27',emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Faturada total',peds:[{n:'146542',cli:'CLIENTE FATURADO',it:[]}]},
  '2711202616':{dia:'2026-11-27',emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',naoEnc:ant,peds:[{n:'170001',cli:'CLIENTE SUMIU',it:[]}]},
  '2711202604':{dia:'2026-11-27',emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',naoEnc:ant,peds:[{n:'170068',cli:'CLIENTE COM SOLICITACAO',it:[]}]},
  '3122609':{dia:'2026-12-03',emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',peds:[{n:'170100',cli:'CLIENTE NORMAL',it:[]}]}}};
 D['bordosol/s1']={peds:['170068'],cli:'CLIENTE COM SOLICITACAO',repId:'r1',repNome:'Rep',st:'montada',aberto:true,origem:'painel',recebido:T0,quer:{dia:'2026-12-03'},hist:[]};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1500,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message)); p.on('dialog',x=>x.accept());
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>{ window.__agend.aba='aguardando'; __T.go('agendamentos'); }); await H.dorme(2500); await p.evaluate(()=>{ __T.go('agendamentos'); }); await H.dorme(1200);
 const lista=await p.evaluate(()=>[...document.querySelectorAll('#ag-corpo > .ag-grp .ag-ln .ag-cl')].map(x=>x.innerText));
 ok('Na lista ficam só o normal e o que tem solicitação', lista.length===2&&lista.includes('CLIENTE NORMAL')&&lista.includes('CLIENTE COM SOLICITACAO'), lista.join(','));
 const t=await p.evaluate(()=>{ const x=document.querySelector('.ag-fora'); return x?x.innerText.replace(/\s+/g,' '):''; }); ok('"Saíram do Focco (2)" com o motivo', /Saíram do Focco \(2\)/.test(t), t.slice(0,120));
 const tab=await p.evaluate(()=>[...document.querySelectorAll('.ag-br1 [data-act]')].map(b=>b.innerText).find(x=>/Esperando data/.test(x))||''); ok('Contador "Esperando data 2"', /Esperando data\s*2/.test(tab), tab);
 await p.evaluate(()=>document.querySelector('.ag-fora').open=true); await H.dorme(200); const t2=await p.evaluate(()=>document.querySelector('.ag-fora').innerText.replace(/\s+/g,' '));
 ok('Mostra o motivo de cada um', /já faturada no Focco/.test(t2)&&/não está mais no Focco/.test(t2), t2.slice(0,400));
 await p.click('[data-act="ag-foracanc"]'); await H.dorme(1500); const s=await p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs);
 ok('"Cancelar todas" cancela os 2 com o motivo', s['agendamentos/a1'].status==='cancelado'&&s['agendamentos/a2'].status==='cancelado'&&s['agendamentos/a3'].status==='aguardando'&&s['agendamentos/a4'].status==='aguardando', [1,2,3,4].map(i=>s['agendamentos/a'+i].status).join(','));
 ok('Sem erros no console', !er.length, er.join(' | ')); await B.browser.close();
 const f=res.filter(r=>!r.ok).length; console.log('\n'+(res.length-f)+'/'+res.length+' passaram'); process.exit(f?1:0); })();
