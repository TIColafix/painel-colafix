/* 15/12/2026 · "marcar o horário que foi montada a carga hoje": robô grava vistaEm (1ª vez que viu a carga no Gerenciar cargas) e o
   cartão do Focco mostra "montada hoje às hh:mm". Dados inventados. */
const H=require('./harness'), fs=require('fs'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{
 /* 1) robô: marcaVista (tirada do arquivo) */
 const src=fs.readFileSync(__dirname+'/../robo-cargas.js','utf8'), pega=nome=>{ const i=src.indexOf('function '+nome+'('); let d=0,j=src.indexOf('{',i); for(;j<src.length;j++){ if(src[j]==='{') d++; else if(src[j]==='}'){ d--; if(!d) break; } } return src.slice(i,j+1); };
 const fsF={w:0,writeFileSync(){ this.w++; }}; const TEMPOS='x';
 const todasDe=c=>[c].concat(c.outras||[]), empDe=e=>/fixcol/i.test(e)?'9':'1';
 const mk=new Function('TP','fs','TEMPOS','todasDe','empDe',pega('marcaVista')+'; return marcaVista;');
 const TP={}; const mv=mk(TP,fsF,TEMPOS,todasDe,empDe);
 const g1={'1512202601':{emp:'Empresa 1 - COLAFIX',peds:[]}}; mv(g1,'2026-12-15T12:00:00.000Z');
 ok('Robô, 1ª vez desta versão: carga que já existia fica sem hora (não inventa)', !g1['1512202601'].vistaEm&&TP['1512202601'].vista==='?'&&!!TP._vistaIni, JSON.stringify(TP));
 const g2={'1512202601':{emp:'Empresa 1 - COLAFIX',peds:[]},'1612202604':{emp:'Empresa 1 - COLAFIX',peds:[],outras:[{emp:'Empresa 9 - FIXCOL',peds:[]}]}}; mv(g2,'2026-12-15T19:24:00.000Z');
 ok('Carga nova recebe vistaEm = a leitura em que apareceu (nas duas empresas)', g2['1612202604'].vistaEm==='2026-12-15T19:24:00.000Z'&&g2['1612202604'].outras[0].vistaEm==='2026-12-15T19:24:00.000Z'&&!g2['1512202601'].vistaEm, JSON.stringify(g2));
 const g3={'1612202604':{emp:'Empresa 1 - COLAFIX',peds:[]}}; mv(g3,'2026-12-15T19:40:00.000Z');
 ok('Leituras seguintes mantêm a 1ª hora', g3['1612202604'].vistaEm==='2026-12-15T19:24:00.000Z');
 /* 2) painel */
 const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T=m=>new Date(Date.now()-m*60000).toISOString(), AM=ymd(new Date(Date.now()+864e5)), V=T(14);
 const gi=(c,q)=>({c,d:'ARGAMASSA '+c,q,ca:0,at:0,um:'SC'});
 D['cargasfocco/gerenciar']={lido:T(1),em:T(1),cargas:{'16122604':{dia:AM,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',vistaEm:V,peds:[{n:'146877',cli:'MADEIREIRA TESTE',it:[gi('AC0005',96)]}]},'16122605':{dia:AM,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',peds:[{n:'146900',cli:'SEM HORA',it:[gi('AC0001',48)]}]}}};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1700,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(4000);
 const card=n=>p.evaluate(n=>{ const c=[...document.querySelectorAll('.bd-cdfoc')].find(x=>x.innerText.includes(n)); return c?c.innerText.replace(/\s+/g,' '):''; },n);
 const hh=new Date(V), hhm=String(hh.getHours()).padStart(2,'0')+':'+String(hh.getMinutes()).padStart(2,'0');
 const c1=await card('16122604'), c2=await card('16122605');
 ok('Cartão do Focco: "montada hoje às '+hhm+'"', c1.includes('montada hoje às '+hhm), c1);
 ok('Carga sem hora registrada não mostra hora', !/montada (hoje|\d)/.test(c2), c2);
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
