const H=require('./harness');
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, now=Date.now(), HJ=ymd(new Date()), T=m=>new Date(now-m*60000).toISOString();
 const dd=k=>ymd(new Date(now+k*864e5)); const cods=[]; for(let i=1;i<=60;i++) cods.push('AC'+String(i).padStart(4,'0'));
 const cargas={}; let n=0;
 for(let k=-7;k<=30;k++) for(let j=0;j<12;j++){ n++; const num=String(1e9+n); const peds=[]; for(let p=0;p<5;p++){ const it=[]; for(let q=0;q<8;q++){ const c=cods[(n*7+p*3+q*11)%60]; it.push({c,d:'ARGAMASSA '+c+' EMB PAPEL 20 KG',q:48+q*12,ca:0,at:k<0?48:0,um:'SC',kg:960,es:500+(n%7)*100}); } peds.push({n:String(170000+n*5+p),cli:'CLIENTE '+n+'-'+p+' MATERIAIS DE CONSTRUCAO LTDA',it}); }
   cargas[num]={dia:dd(k),emp:j%2?'Empresa 9 - FIXCOL ARGAMASSAS':'Empresa 1 - COLAFIX',sit:'Fechada',fat:k<0?'Faturada total':'Pendente',peds}; }
 D['cargasfocco/gerenciar']={lido:T(1),em:T(1),cargas};
 const ks=Object.keys(cargas); let a=0;
 ks.forEach((num,i)=>{ const c=cargas[num]; if(i%3===0) return; a++; D['agendamentos/g'+a]={pedido:c.peds[0].n,pedidos:c.peds.map(p=>p.n),carga:num,empresa:{cod:/FIXCOL/.test(c.emp)?'9':'1',nome:/FIXCOL/.test(c.emp)?'FIXCOL':'COLAFIX'},cliente:c.peds[0].cli,status:c.dia<HJ?'carregado':'agendado',aberto:c.dia>=HJ,data:c.dia,hora:'08:00',itens:[],hist:[]}; });
 for(let e=1;e<=25;e++) D['bordo/e'+e]={dia:HJ,ord:e,placa:'ABC'+e,mot:'MOT '+e,cli:cargas[ks[84+e]].peds[0].cli,peds:cargas[ks[84+e]].peds.map(p=>p.n),cheg:T(300-e*5),et:e<10?{mix:T(100),fat:T(50),fim:T(20)}:{},agKind:'ag',veic:'truck',tipo:'carrega'};
 for(let s=1;s<=30;s++){ const c=cargas[ks[200+s*3]]; D['bordosol/s'+s]={peds:c.peds.map(p=>p.n),cli:c.peds[0].cli,repId:'r1',repNome:'Rep',st:s%3?'liberado':'montada',aberto:true,origem:'painel',recebido:T(900),prazoConf:HJ+'T12:00:00',prazoCarr:HJ,quer:{dia:HJ},lib:s%3?{dia:c.dia,hora:'09:00'}:undefined,hist:[]}; }
 console.log('cargas',ks.length,'ags',a, 'tam KB', Math.round(JSON.stringify(D['cargasfocco/gerenciar']).length/1024));
 const B=await H.abrir({viewport:{width:1900,height:1060}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(4000);
 const mede=async(nome,fn)=>{ const r=await p.evaluate(async(fn)=>{ const ts=[]; for(let i=0;i<5;i++){ const t0=performance.now(); eval(fn); ts.push(Math.round(performance.now()-t0)); await new Promise(r=>setTimeout(r,50)); } return ts; },fn); console.log(nome,r.join(' ')); };
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(2000);
 await p.click('[data-act="bd-tvaba"][data-v="diario"]').catch(()=>{}); await H.dorme(800); await mede('TV diario render','Painel.render()');
 await p.click('[data-act="bd-tvaba"][data-v="agend"]').catch(()=>{}); await H.dorme(800); await mede('TV agendados render','Painel.render()');
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(2000); await mede('Quadro agsol render','Painel.render()');
 await p.evaluate(()=>__T.go('bordo')); await H.dorme(2000); await mede('Diario render','Painel.render()'); await p.evaluate(()=>__T.go('agendamentos')); await H.dorme(2500); await mede('Agendamentos render','Painel.render()'); await p.evaluate(()=>__T.go('calendario')); await H.dorme(2500); await mede('Calendario render','Painel.render()');
 if(process.argv[2]){ await p.evaluate(()=>__T.go(process.argv)); }
 // profile quadro
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(1000);
 const cdp=await p.context().newCDPSession(p); await cdp.send('Profiler.enable'); await cdp.send('Profiler.start');
 await p.evaluate(()=>{ for(let i=0;i<3;i++) Painel.render(); }); const {profile}=await cdp.send('Profiler.stop');
 const self={}; const byId={}; profile.nodes.forEach(n=>byId[n.id]=n); const dt=profile.timeDeltas; const cnt={}; profile.samples.forEach((s,i)=>{ cnt[s]=(cnt[s]||0)+(dt[i]||0); });
 Object.entries(cnt).forEach(([id,t])=>{ const n=byId[id], k=n.callFrame.functionName+' '+n.callFrame.url.split('/').pop()+':'+n.callFrame.lineNumber; self[k]=(self[k]||0)+t; });
 Object.entries(self).sort((a,b)=>b[1]-a[1]).slice(0,15).forEach(([k,t])=>console.log(Math.round(t/1000)+'ms',k));
 console.log('erros',er.slice(0,3).join('|')); await B.browser.close(); })();
