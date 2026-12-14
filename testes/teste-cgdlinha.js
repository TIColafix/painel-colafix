/* 14/12/2026 · Cargas do dia: sem o vermelho nos itens em falta, filtro por linha (14/12: a aba virou o "Controle PCP" da TV do diário, teste-tvpcp). Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,400):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, now=new Date(), t=now.toISOString(), HJ=ymd(now), cp=HJ.slice(0,7);
 Object.keys(D).filter(k=>k.startsWith('ordens/')||k.startsWith('agendamentos/')).forEach(k=>delete D[k]);
 const IT={AC0005:{d:'ARGAMASSA AC3 20 KG',a3:100,ln:['Linha 2']},AC0003:{d:'ARGAMASSA AC2 20 KG',a3:5000,ln:['Linha 1']},RA0010:{d:'REJUNTE 1 KG',a3:50,ln:[]}};
 const l={}; for(const c in IT){ l[c]={sal:1,a30:0,d:IT[c].d,a3:IT[c].a3,seg:0}; D['itens/'+c]={codigo:c,descricao:IT[c].d,linhas:IT[c].ln,ativo:true}; }
 D['pcpbase/itens']={l,atual:{SALDO:t},em:t}; D['pcpbase/meta']={em:t,hist:[]}; D['pcpbase/vendas']={mensal:{}};
 D['config/agendamentos']={transps:[],pp:{AC0005:96,AC0003:96}};
 const it=(c,q)=>({cod:c,desc:IT[c].d,un:'SC',qtd:q,pend:q});
 D['agendamentos/a1']={pedido:'1',carga:'0712202601',empresa:{cod:'1',nome:'COLAFIX'},cliente:'CLI A',status:'agendado',aberto:true,data:HJ,itens:[it('AC0005',500),it('AC0003',200),it('RA0010',80)],hist:[]};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'Fátima'}; D['perfis/uFAT']={nome:'Fátima',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1600,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('anlcgd')); await H.dorme(2000);
 const st=()=>p.evaluate(()=>({rows:[...document.querySelectorAll('.cgd-lst tr.cgd-r')].filter(r=>!r.hidden).map(r=>r.querySelector('.cgd-cd').innerText.replace(/\s+/g,' ')),lins:[...document.querySelectorAll('[data-act="cgd-lin"]')].map(b=>b.innerText.replace(/\s+/g,' ')),
   red:[...document.querySelectorAll('.cgd-lst tr.cgd-r td, .cgd-neg, .cgd-fal button, .cgd-fal b')].some(e=>{ const cs=getComputedStyle(e), rgb=s=>(s.match(/\d+/g)||[]).map(Number), red=c=>{ const [r,g,b,a]=rgb(c); return a!==0&&r>150&&g<120&&b<120; }; return red(cs.color)||red(cs.backgroundColor)||/inset/.test(cs.boxShadow); }),
   neg:(document.querySelector('.cgd-neg')||{}).innerText||''}));
 let s=await st();
 ok('AC0005 sem saldo continua avisado (−400), mas sem vermelho', s.neg==='−400'&&!s.red, JSON.stringify(s));
 ok('Filtro por linha: Todas · Linha 1 · Linha 2 · Sem linha', s.lins.join('|')==='Todas|Linha 1 1|Linha 2 1|Sem linha 1', s.lins.join('|'));
 ok('A linha aparece embaixo do código', s.rows.some(x=>/AC0005 Linha 2/.test(x)), s.rows.join(','));
 await p.click('[data-act="cgd-lin"][data-v="Linha 2"]'); await H.dorme(500); s=await st();
 ok('Linha 2: só o AC0005', s.rows.length===1&&/AC0005/.test(s.rows[0]), s.rows.join(','));
 await p.click('[data-act="cgd-lin"][data-v="_sem"]'); await H.dorme(500); s=await st();
 ok('Sem linha: só o RA0010', s.rows.length===1&&/RA0010/.test(s.rows[0]), s.rows.join(','));
 ok('PDF fala do filtro', await p.evaluate(()=>/deste filtro/.test(document.querySelector('.cgd-pdf').innerText)));
 await p.click('[data-act="cgd-lin"][data-v=""]'); await H.dorme(400);
 await p.click('.cgd-lst tr.cgd-r'); await H.dorme(800); await p.screenshot({path:'/home/claude/shots/cgd-diario.png'});
 await B.browser.close();
 ok('Sem erros', !er.length, er.join('|'));
 const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
