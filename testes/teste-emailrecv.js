/* 15/12/2026 · "vincular os e-mails recebidos com a carga, para criar uma resposta automática": o painel lê a caixa de entrada do
   faturamento, liga o e-mail (de qualquer remetente) ao pedido/carga pelo nº e a resposta automática vai na mesma conversa. Outlook simulado. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, T=new Date().toISOString();
 let x=new Date(); const ut=[]; while(ut.length<3){ x=new Date(x.getTime()+864e5); if(![0,6].includes(x.getDay())) ut.push(ymd(x)); }
 D['config/bordo']={reps:[{id:'r1',nome:'Marina Duarte',em:'marina@rep.test',tok:'a'.repeat(32),ativo:true}],email:{ativo:true,conf:true,reag:true,cc:''}};
 D['config/geral']=Object.assign(D['config/geral']||{},{onedrive:{ativo:true,clientId:'00000000-test'}});
 const sol=(rep,peds)=>({peds,cli:'PISOS TESTE',repId:rep,repNome:rep?'Marina Duarte':'',st:'avaliacao',aberto:true,montada:true,em:T,prazoConf:T,prazoCarr:ut[2],hist:[],origem:'fat'});
 D['bordosol/s1']=sol('r1',['146700']); D['bordosol/s2']=sol('',['146900']); D['bordosol/s3']=sol('r1',['147000']);
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1600,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>{ window.__env=[]; window.__resp=[]; const agora=new Date();
   Object.assign(window.OneDrive.envio,{conectado:()=>true,leitura:()=>true,conta:()=>'faturamento@colafix.test',enviar:async o=>{ window.__env.push(o); return true; },responder:async(id,o)=>{ window.__resp.push(Object.assign({id},o)); return true; },
     recebidos:async()=>[{id:'AAMk/1==',conv:'c1',de:'compras@cliente.test',deNome:'Compras Pisos',assunto:'Agendamento pedido 146700',em:new Date(agora-3600e3).toISOString(),prev:'Bom dia, precisamos carregar o pedido 146700 essa semana',texto:'Bom dia, precisamos carregar o pedido 146700 essa semana',link:'https://outlook.test/1'},
       {id:'AAMk/2==',conv:'c2',de:'spam@x.test',deNome:'Spam',assunto:'Promoção',em:new Date(agora-1800e3).toISOString(),prev:'oferta 123',texto:'oferta imperdível',link:''},
       {id:'AAMk/3==',conv:'c3',de:'transp@t.test',deNome:'Transportes T',assunto:'RE: coleta',em:new Date(agora-600e3).toISOString(),prev:'',texto:'Segue a placa para o pedido 146900. Obrigado',link:'https://outlook.test/3'}]}); });
 await p.evaluate(()=>__T.go('bordosol')); await H.dorme(2000);
 await p.evaluate(()=>Painel.bordoEmail.ler()); await H.dorme(1500);
 const srv=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs);
 let s=await srv(), rec=Object.values(s).filter((v,i)=>Object.keys(s)[i].startsWith('emailrec/'));
 ok('Lê a caixa e liga só os e-mails que citam pedido/carga do painel (2 de 3)', rec.length===2&&rec.some(r=>r.de==='compras@cliente.test'&&r.sols.includes('s1')&&r.peds.includes('146700'))&&rec.some(r=>r.de==='transp@t.test'&&r.sols.includes('s2')), JSON.stringify(rec.map(r=>[r.de,r.sols,r.peds])));
 await H.dorme(800);
 const chip=await p.evaluate(()=>(document.querySelector('#bd-cd-s1 .bd-emchip')||{}).innerText||'');
 ok('Cartão da solicitação mostra "✉ 1"', /✉ 1/.test(chip), chip);
 await p.evaluate(d=>Painel.bordoLibera('s1',{dia:d,hora:'09:00',veic:'TRUCK'}),ut[0]); await H.dorme(2500);
 let r=await p.evaluate(()=>({resp:window.__resp,env:window.__env}));
 ok('Carga confirmada vai COMO RESPOSTA do e-mail do cliente (mesma conversa), com o representante em cópia', r.resp.length===1&&r.resp[0].id==='AAMk/1=='&&/marina@rep\.test/.test(r.resp[0].cc)&&/Olá Compras/.test(r.resp[0].html)&&/09:00/.test(r.resp[0].html)&&r.env.length===0, JSON.stringify(r).slice(0,400));
 await p.evaluate(d=>Painel.bordoLibera('s2',{dia:d,hora:'10:00',veic:'TRUCK'}),ut[0]); await H.dorme(2500);
 r=await p.evaluate(()=>({resp:window.__resp,env:window.__env}));
 ok('Solicitação sem representante, mas com e-mail da transportadora: responde na conversa dela', r.resp.length===2&&r.resp[1].id==='AAMk/3=='&&!r.resp[1].cc, JSON.stringify(r.resp[1]||{}).slice(0,200));
 await p.evaluate(d=>Painel.bordoLibera('s3',{dia:d,hora:'11:00',veic:'TRUCK'}),ut[0]); await H.dorme(2500);
 r=await p.evaluate(()=>({resp:window.__resp,env:window.__env}));
 ok('Sem e-mail recebido: vai como e-mail novo para o representante', r.env.length===1&&r.env[0].para==='marina@rep.test', JSON.stringify(r.env).slice(0,200));
 s=await srv(); const fila=Object.entries(s).filter(([k])=>k.startsWith('emailfila/')).map(([k,v])=>v);
 ok('Fila registra para quem respondeu (na conversa)', fila.some(f=>f.st==='ok'&&f.respPara==='compras@cliente.test')&&fila.some(f=>f.st==='ok'&&f.respPara==='transp@t.test'), JSON.stringify(fila.map(f=>f.st+':'+(f.respPara||f.para))));
 await p.evaluate(()=>__T.go('agcal')); await H.dorme(300); await p.evaluate(()=>__T.go('bordosol')); await H.dorme(1200);
 const ch2=await p.evaluate(()=>{ const b=document.querySelector('.bd-emchip'); return b?b.innerText:''; });
 await p.click('.bd-emchip'); await H.dorme(600);
 const jan=await p.evaluate(()=>(document.querySelector('dialog.pc-jan .bd-emth')||{}).innerText||'');
 ok('Tocar no ✉ abre a conversa: recebido e a resposta automática', /Compras Pisos|Transportes T/.test(jan)&&/Resposta automática enviada/.test(jan)&&/na conversa/.test(jan), (ch2+' | '+jan).replace(/\s+/g,' ').slice(0,300));
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
