/* 15/12/2026 · Controle PCP: item de várias linhas aparece em todas, estoque de segurança e previsão do mês nas Decisões/Produção. Base: teste-tvpcp. "Controle PCP" (só a administradora) — por linha: agora/ordens de hoje, cargas hoje e amanhã, falta produzir com a ordem. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,400):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, now=new Date(), t=now.toISOString(), HJ=ymd(now);
 const ut=[HJ]; let x=new Date(now); while(ut.length<3){ x=new Date(x.getTime()+864e5); if(![0,6].includes(x.getDay())) ut.push(ymd(x)); }
 Object.keys(D).filter(k=>k.startsWith('ordens/')||k.startsWith('agendamentos/')).forEach(k=>delete D[k]);
 const IT={AC0005:{d:'ARGAMASSA AC3 20 KG',a3:100,ln:['Linha 2']},AC0003:{d:'ARGAMASSA AC2 20 KG',a3:5000,ln:['Linha 1','Linha 2']},AC0009:{d:'ARGAMASSA PIC 20 KG',a3:0,ln:['Linha 1']}};
 const l={}; for(const c in IT){ l[c]={sal:1,a30:0,d:IT[c].d,a3:IT[c].a3,seg:c==='AC0005'?2000:0}; D['itens/'+c]={codigo:c,descricao:IT[c].d,linhas:IT[c].ln,ativo:true}; }
 D['pcpbase/itens']={l,atual:{SALDO:t},em:t}; D['pcpbase/meta']={em:t,hist:[]}; const cp=HJ.slice(0,7); D['pcpbase/vendas']={mensal:{AC0003:{[cp]:[2000,2000]},AC0005:{[cp]:[100,100]}}}; D['pcpbase/prev']={mes:{[cp]:{AC0003:20000,AC0005:400}},est:{[cp]:{}}};
 D['config/agendamentos']={transps:[],pp:{AC0005:96,AC0003:96,AC0009:96}};
 const it=(c,q)=>({cod:c,desc:IT[c].d,un:'SC',qtd:q,pend:q});
 D['agendamentos/a1']={pedido:'1',carga:'0712202601',empresa:{cod:'1',nome:'COLAFIX'},cliente:'CLI A',status:'agendado',aberto:true,data:HJ,itens:[it('AC0005',300),it('AC0003',192)],hist:[]};
 D['agendamentos/a2']={pedido:'2',carga:'0712202602',empresa:{cod:'1',nome:'COLAFIX'},cliente:'CLI B',status:'agendado',aberto:true,data:ut[1],itens:[it('AC0005',200),it('AC0009',96)],hist:[]};
 D['ordens/6001']={num:'6001',produto:'AC0003 - '+IT.AC0003.d,linha:'Linha 1',data:HJ,turno:'Dia todo',total:1000,status:'aberta',criadaEm:t};
 D['ordens/6002']={num:'6002',produto:'AC0005 - '+IT.AC0005.d,linha:'Linha 2',data:ut[1],turno:'Dia todo',total:300,status:'aberta',criadaEm:t};
 D['ordens/6003']={num:'6003',produto:'AC0003 - '+IT.AC0003.d,linha:'Linha 1',data:ut[1],turno:'Dia todo',total:500,status:'aberta',criadaEm:t,rancho:'R1',rdb:{ent:{em:new Date(Date.now()-1800e3).toISOString()}}};
 D['entregas/e1']={ordem:'6001',num:'6001',linha:'Linha 1',em:new Date(Date.now()-3600e3).toISOString(),por:'uDONA',qtd:400};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'Fátima'}; D['perfis/uFAT']={nome:'Fátima',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1920,height:1080}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE+'?tv=bordo'); await H.entrar(p,'iasmyn','senha123'); await H.dorme(4000);
 await p.click('.bd-tvt [data-v="pcp"], .bd-tvt button:nth-child(3)'); await H.dorme(1800);
 const det=async v=>{ await p.click(`.tpc-bx[data-v="${v}"]`); await H.dorme(500); const x=await p.evaluate(()=>(document.querySelector('dialog.pc-jan .tpc-detj')||{}).innerText||''); await p.keyboard.press('Escape'); await H.dorme(300); return x; };
 const ler=async l=>{ await p.click(`.tpc-lsel [data-v="${l}"]`); await H.dorme(600); const cgd=await det('cg'), pvd=await det('pv').catch(()=>''); const r=await p.evaluate(()=>{ const g=document.querySelector('.tpc-g'); return {pvb:(g.querySelector('.tpc-bx[data-v="pv"]')||{}).innerText||'',dec:[...g.querySelectorAll('.tpc-dc')].map(x=>x.innerText.replace(/\s+/g,' ')),pvs:''}; }); r.cg=cgd; r.pv=pvd; return r; };
 const l2=await ler('Linha 2'), l1=await ler('Linha 1');
 ok('AC0003 (feito na Linha 1 e na Linha 2) aparece nas cargas das duas linhas', /AC0003/.test(l1.cg)&&/AC0003/.test(l2.cg), l2.cg.replace(/\s+/g,' '));
 ok('Na Linha 2 o AC0003 avisa que também é da Linha 1', /AC0003[\s\S]*também Linha 1/i.test(l2.cg), l2.cg.replace(/\s+/g,' '));
 const rs=await p.evaluate(()=>document.querySelector('.tpc-res').innerText.replace(/\s+/g,' '));
 ok('Totais do topo contam o item uma vez (sem saldo 1)', /Sem saldo hoje 1/i.test(rs), rs);
 ok('Linha 2: AC0005 abaixo do estoque de segurança nas Decisões (saldo × seg.)', l2.dec.some(x=>/AC0005/.test(x))&&l2.dec.some(x=>/FALTA P\/ CARGA.*AC0005.*abaixo do seg\. \(100 de 2\.000\)/i.test(x)), JSON.stringify(l2.dec));
 ok('Resumo Previsão do mês (% atendido, no ritmo) e o detalhe ao tocar', /PREVIS[ÃA]O DO M[ÊE]S/i.test(l1.pvb)&&/% atendido/i.test(l1.pvb)&&/no ritmo/i.test(l1.pvb)&&/% atendido/.test(l1.pv)&&/% no ritmo/.test(l1.pv), l1.pvb.replace(/\s+/g,' ')+' | '+l1.pv.replace(/\s+/g,' '));
 ok('Previsão em risco: AC0003 precisa produzir para atender o mês', /Para atender:.*AC0003/.test(l1.pv)||l1.dec.some(x=>/PREVIS[ÃA]O AC0003.*Produzir/i.test(x)), l1.pv.replace(/\s+/g,' ')+' | '+JSON.stringify(l1.dec));
 ok('Resumo do topo tem a Previsão do mês', /Previsão do mês \d+% atendido/i.test(rs), rs);
 await p.screenshot({path:'/home/claude/shots/tv-pcp-prev.png'});
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
