/* 15/12/2026 · "vincular e-mail do Outlook no agendamento e disparar automático as respostas" (Carga confirmada e Reagendado, para o
   representante, saindo da caixa do faturamento). O Outlook é simulado (OneDrive.envio). Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T=new Date().toISOString();
 let x=new Date(); const ut=[]; while(ut.length<3){ x=new Date(x.getTime()+864e5); if(![0,6].includes(x.getDay())) ut.push(ymd(x)); }
 D['config/bordo']={reps:[{id:'r1',nome:'Marina Duarte',em:'marina@rep.test',tok:'a'.repeat(32),topico:'colafix-rep-teste',ativo:true},{id:'r2',nome:'Sem Email',tok:'b'.repeat(32),ativo:true}],email:{ativo:true,conf:true,reag:true,cc:'fat@colafix.test'}};
 D['config/geral']=Object.assign(D['config/geral']||{},{onedrive:{ativo:true,clientId:'00000000-test'}});
 const sol=(id,rep,peds)=>({peds,cli:'PISOS TESTE',repId:rep,repNome:rep==='r1'?'Marina Duarte':'Sem Email',st:'avaliacao',aberto:true,montada:true,em:T,prazoConf:T,prazoCarr:ut[2],hist:[],origem:'fat'});
 D['bordosol/s1']=sol('s1','r1',['146700']); D['bordosol/s2']=sol('s2','r2',['146800']);
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1600,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>{ window.__env=[]; Object.assign(window.OneDrive.envio,{conectado:()=>true,conta:()=>'faturamento@colafix.test',enviar:async o=>{ window.__env.push(o); return true; }}); });
 await p.evaluate(()=>__T.go('bordosol')); await H.dorme(2000);
 const srv=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs);
 await p.evaluate(d=>Painel.bordoLibera('s1',{dia:d,hora:'09:00',veic:'TRUCK'}),ut[0]); await H.dorme(2500);
 let env=await p.evaluate(()=>window.__env), s=await srv(), fila=Object.entries(s).filter(([k])=>k.startsWith('emailfila/')).map(([k,v])=>v);
 ok('Carga confirmada: 1 e-mail para o representante, com cópia, saindo da caixa conectada', env.length===1&&env[0].para==='marina@rep.test'&&env[0].cc==='fat@colafix.test'&&/Carga confirmada · pedido 146700 · PISOS TESTE/.test(env[0].assunto), JSON.stringify(env).slice(0,300));
 ok('Corpo do e-mail: saudação, pedido, cliente, dia e horário', /Olá Marina/.test(env[0].html)&&/146700/.test(env[0].html)&&new RegExp(ut[0].slice(8,10)+'/'+ut[0].slice(5,7)).test(env[0].html)&&/09:00/.test(env[0].html), env[0].html.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').slice(0,300));
 ok('Fila marca enviado (quem, quando, de qual conta)', fila.length===1&&fila[0].st==='ok'&&fila[0].de==='faturamento@colafix.test'&&!!fila[0].enviadoEm&&fila[0].tipo==='conf', JSON.stringify(fila));
 await p.evaluate(d=>Painel.bordoLibera('s1',{dia:d,hora:'14:00',veic:'TRUCK'}),ut[1]); await H.dorme(2500);
 env=await p.evaluate(()=>window.__env);
 ok('Mudou o dia: e-mail "Agendamento alterado" com o dia de antes', env.length===2&&/Agendamento alterado/.test(env[1].assunto)&&/Antes era/.test(env[1].html)&&/14:00/.test(env[1].html), env[1]&&env[1].assunto);
 await p.evaluate(d=>Painel.bordoLibera('s2',{dia:d,hora:'10:00',veic:'TRUCK'}),ut[0]); await H.dorme(2000);
 env=await p.evaluate(()=>window.__env);
 ok('Representante sem e-mail no cadastro: não manda', env.length===2);
 /* desligado */
 await p.evaluate(()=>window.Painel.db().doc('config/bordo').set({email:{ativo:true,conf:true,reag:false}},{merge:true})); await H.dorme(800);
 await p.evaluate(d=>Painel.bordoLibera('s1',{dia:d,hora:'15:00',veic:'TRUCK'}),ut[2]); await H.dorme(2000);
 env=await p.evaluate(()=>window.__env);
 ok('"Reagendado" desmarcado nos Ajustes: mudança de dia não manda', env.length===2, env.length);
 /* erro de envio */
 await p.evaluate(()=>{ window.OneDrive.envio.enviar=async()=>{ throw new Error('Outlook respondeu 403'); }; });
 await p.evaluate(()=>window.Painel.db().doc('config/bordo').set({email:{ativo:true,conf:true,reag:true}},{merge:true})); await H.dorme(800);
 await p.evaluate(d=>Painel.bordoLibera('s1',{dia:d,hora:'16:00',veic:'TRUCK'}),ut[0]); await H.dorme(2500);
 s=await srv(); fila=Object.entries(s).filter(([k])=>k.startsWith('emailfila/')).map(([k,v])=>v);
 ok('Falha do Outlook fica como erro na fila (com o motivo)', fila.some(f=>f.st==='erro'&&/403/.test(f.erro)), JSON.stringify(fila.map(f=>f.st+':'+(f.erro||''))));
 await p.click('[data-act="bd-saba"][data-v="ajustes"]'); await H.dorme(800);
 const aj=await p.evaluate(()=>(document.querySelector('.bd-emaj')||{}).innerText||'');
 ok('Ajustes mostra a conta conectada, opções, quem não tem e-mail e os últimos envios (com "Tentar de novo")', /Conectado: faturamento@colafix\.test/.test(aj)&&/Sem e-mail no cadastro \(não recebem\): Sem Email/.test(aj)&&/enviado/.test(aj)&&/erro/.test(aj)&&/Tentar de novo/.test(aj), aj.replace(/\s+/g,' ').slice(0,500));
 await p.screenshot({path:'/home/claude/shots/email-ajustes.png',fullPage:true});
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
