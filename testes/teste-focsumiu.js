/* 02/12/2026 · carga que sumiu do Focco e não tem solicitação sai do Do Focco (vai para "Sumiram do Focco"). Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), AM=ymd(new Date(Date.now()+864e5)), T0=new Date().toISOString(), ant=new Date(Date.now()-6*3600e3).toISOString();
 const it=[{c:'AC0001',d:'ARG',um:'SC',q:96,at:0,sd:96,ca:0}];
 D['cargasfocco/gerenciar']={lido:T0,em:T0,cargas:{'1111111':{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',peds:[{n:'700001',cli:'CLIENTE NORMAL',it}]},
   '312202604':{dia:AM,emp:'Empresa 9 - FIXCOL',sit:'Aberta',fat:'Pendente',naoEnc:ant,peds:[{n:'700002',cli:'CLIENTE SUMIU',it}]},
   '3333333':{dia:AM,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',naoEnc:ant,peds:[{n:'700003',cli:'CLIENTE SUMIU COM PEDIDO',it}]}}};
 D['bordosol/s1']={peds:['700003'],cli:'CLIENTE SUMIU COM PEDIDO',repId:'r1',repNome:'Rep Teste',st:'recebido',aberto:true,origem:'painel',recebido:T0,quer:{dia:AM},hist:[]};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1500,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>{ window.__agend.aba='focco'; __T.go('agendamentos'); }); await H.dorme(2500);
 const cs=await p.evaluate(()=>[...document.querySelectorAll('.ag-fl2')].map(x=>x.querySelector('.ag-fl2t b').innerText)); const t=await p.evaluate(()=>document.querySelector('#ag-corpo').innerText.replace(/\s+/g,' '));
 ok('Carga que sumiu e sem solicitação sai da lista', !cs.includes('Carga 312202604'), cs.join(','));
 ok('Carga que sumiu mas tem solicitação continua', cs.includes('Carga 3333333'), cs.join(','));
 ok('Carga normal continua', cs.includes('Carga 1111111'));
 ok('"Sumiram do Focco (1)" recolhido no fim', /Sumiram do Focco \(1\)/.test(t), t.slice(-300));
 const tab=await p.evaluate(()=>[...document.querySelectorAll('.ag-br1 button, .ag-br1 [data-act]')].map(b=>b.innerText).find(x=>/Do Focco/.test(x))||''); ok('Contador do Do Focco não conta a sumida', /Do Focco\s*2/.test(tab), tab);
 ok('Sem erros no console', !er.length, er.join(' | ')); await B.browser.close();
 const f=res.filter(r=>!r.ok).length; console.log('\n'+(res.length-f)+'/'+res.length+' passaram'); process.exit(f?1:0); })();
