/* Diário de bordo · 03/12/2026 ("do nada ele veio pra cá, ele é de ontem"). Dados inventados.
   Caminhão de ontem já finalizado que foi puxado para hoje por engano volta para o dia dele, e as duas listas se renumeram. */
process.env.DATA=process.env.DATA||'2026-12-03T08:30';
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=H.seed(); const D=d.docs; const HJ='2026-12-03', ONT='2026-12-02';
 d.users['juliana@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'Juliana Faturamento'}; D['perfis/uFAT']={nome:'Juliana Faturamento',usuario:'juliana'}; D['acessos/uFAT']={perfil:'outro',mods:['bordo'],locais:[],ativo:true};
 D['config/bordo']={reps:[],lim:{mix:60,fat:30,carr:60,fim:30}};
 const base={veic:'TRUCK',tipo:'carrega',peds:[],repId:'',repNome:'',agIds:[],agKind:'sem',agData:null,al:{},des:null,etPor:{}};
 const fim=(h)=>({mix:ONT+'T'+h,fat:ONT+'T'+h,carr:ONT+'T'+h,fim:ONT+'T'+h});
 D['bordo/o1']=Object.assign({},base,{dia:ONT,ord:1,placa:'AAA1A11',mot:'Primeiro Ontem',cheg:ONT+'T10:00:00.000Z',et:fim('11:00:00.000Z')});
 D['bordo/errado']=Object.assign({},base,{dia:HJ,ord:1,ficouDe:[ONT],placa:'BBB2B22',mot:'Puxado Errado',cheg:ONT+'T13:55:00.000Z',et:fim('20:59:00.000Z')});
 D['bordo/o3']=Object.assign({},base,{dia:ONT,ord:2,placa:'CCC3C33',mot:'Terceiro Ontem',cheg:ONT+'T15:00:00.000Z',et:fim('16:00:00.000Z')});
 D['bordo/h1']=Object.assign({},base,{dia:HJ,ord:2,placa:'DDD4D44',mot:'Hoje Um',cheg:HJ+'T10:17:00.000Z',et:{}});
 D['bordo/h2']=Object.assign({},base,{dia:HJ,ord:3,placa:'EEE5E55',mot:'Hoje Dois',cheg:HJ+'T10:51:00.000Z',et:{}});
 const B=await H.abrir({viewport:{width:1440,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'juliana','fat123'); await H.dorme(2600);
 await p.evaluate(()=>__T.go('bordo')); await H.dorme(3500);
 const s=await p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs);
 ok('Volta para ontem e sai o "ficou de"', s['bordo/errado'].dia===ONT&&!(s['bordo/errado'].ficouDe||[]).length, JSON.stringify(s['bordo/errado']).slice(0,200));
 ok('Hoje renumera (1, 2)', s['bordo/h1'].ord===1&&s['bordo/h2'].ord===2, [s['bordo/h1'].ord,s['bordo/h2'].ord].join());
 ok('Ontem renumera pela chegada (1, 2, 3)', s['bordo/o1'].ord===1&&s['bordo/errado'].ord===2&&s['bordo/o3'].ord===3, [s['bordo/o1'].ord,s['bordo/errado'].ord,s['bordo/o3'].ord].join());
 const txt=await p.evaluate(()=>document.body.innerText);
 ok('Não aparece mais na fila de hoje', !/Puxado Errado/i.test(txt));
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
