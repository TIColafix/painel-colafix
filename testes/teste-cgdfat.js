/* 18/12/2026 · (17h24) o pendente do pedido já caiu para 204 (faturado antes) mas a carga tem 300: vale a carga. · Faturado antecipado (Atendida do Focco) não tira o material da carga: AC0005 300 na carga com 96 já faturado continua 300 ("a carga é 2 paletes e está marcando 1"). Baseado no teste-cgdzerado (15/12) · Cargas do dia / Controle PCP: item zerado na carga do Focco não conta ("está aparecendo 1 carga só que a carga está com o item zerado"). Base: teste-tvpcp. "Controle PCP" (só a administradora) — por linha: agora/ordens de hoje, cargas hoje e amanhã, falta produzir com a ordem. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,400):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, now=new Date(), t=now.toISOString(), HJ=ymd(now);
 const ut=[HJ]; let x=new Date(now); while(ut.length<3){ x=new Date(x.getTime()+864e5); if(![0,6].includes(x.getDay())) ut.push(ymd(x)); }
 Object.keys(D).filter(k=>k.startsWith('ordens/')||k.startsWith('agendamentos/')).forEach(k=>delete D[k]);
 const IT={AC0005:{d:'ARGAMASSA AC3 20 KG',a3:100,ln:['Linha 2']},AC0003:{d:'ARGAMASSA AC2 20 KG',a3:5000,ln:['Linha 1']},AC0009:{d:'ARGAMASSA PIC 20 KG',a3:0,ln:['Linha 1']}};
 const l={}; for(const c in IT){ l[c]={sal:1,a30:0,d:IT[c].d,a3:IT[c].a3,seg:0}; D['itens/'+c]={codigo:c,descricao:IT[c].d,linhas:IT[c].ln,ativo:true}; }
 D['pcpbase/itens']={l,atual:{SALDO:t},em:t}; D['pcpbase/meta']={em:t,hist:[]}; D['pcpbase/vendas']={mensal:{}};
 D['config/agendamentos']={transps:[],pp:{AC0005:96,AC0003:96,AC0009:96}};
 const it=(c,q,pd)=>({cod:c,desc:IT[c].d,un:'SC',qtd:q,pend:pd==null?q:pd});
 D['agendamentos/a1']={pedido:'1',carga:'0712202601',empresa:{cod:'1',nome:'COLAFIX'},cliente:'CLI A',status:'agendado',aberto:true,data:HJ,itens:[it('AC0005',300,204),it('AC0003',192)],hist:[]};
 D['agendamentos/a2']={pedido:'2',carga:'0712202602',empresa:{cod:'1',nome:'COLAFIX'},cliente:'CLI B',status:'agendado',aberto:true,data:ut[1],itens:[it('AC0005',200),it('AC0009',96)],hist:[]};
 D['ordens/6001']={num:'6001',produto:'AC0003 - '+IT.AC0003.d,linha:'Linha 1',data:HJ,turno:'Dia todo',total:1000,status:'aberta',criadaEm:t};
 D['ordens/6002']={num:'6002',produto:'AC0005 - '+IT.AC0005.d,linha:'Linha 2',data:ut[1],turno:'Dia todo',total:300,status:'aberta',criadaEm:t};
 D['ordens/6003']={num:'6003',produto:'AC0003 - '+IT.AC0003.d,linha:'Linha 1',data:ut[1],turno:'Dia todo',total:500,status:'aberta',criadaEm:t,rancho:'R1',rdb:{ent:{em:new Date(Date.now()-1800e3).toISOString()}}};
 D['entregas/e1']={ordem:'6001',num:'6001',linha:'Linha 1',em:new Date(Date.now()-3600e3).toISOString(),por:'uDONA',qtd:400};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'Fátima'}; D['perfis/uFAT']={nome:'Fátima',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 D['cargasfocco/'+HJ]={dia:HJ,lido:t,em:t,cargas:{'0712202601':{emp:'Empresa 1 - COLAFIX',sit:'Fechada',it:[{c:'AC0005',d:'AC3',um:'SC',q:300,at:96,ca:0},{c:'AC0003',d:'AC2',um:'SC',q:0,at:0,ca:0}]}}};
 const B=await H.abrir({viewport:{width:1920,height:1080}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE+'?tv=bordo'); await H.entrar(p,'iasmyn','senha123'); await H.dorme(4000);
 await p.click('.bd-tvt [data-v="pcp"]'); await H.dorme(1800);
 const cg=async l=>{ await p.click(`.tpc-lsel [data-v="${l}"]`); await H.dorme(600); return p.evaluate(()=>(document.querySelector('.tpc-bx[data-v="cg"]')||{}).innerText.replace(/\s+/g,' ')); };
 const c1=await cg('Linha 1'), c2=await cg('Linha 2');
 ok('Linha 1: AC0003 está zerado na carga do Focco (pedido ainda pendente) → nada para carregar hoje', /nada para carregar/.test(c1), c1);
 ok('Linha 2: AC0005 continua (300 na carga)', /1 carga · 1 item/.test(c2)&&/falta/.test(c2), c2);
 const rs=await p.evaluate(()=>document.querySelector('.tpc-res').innerText.replace(/\s+/g,' '));
 ok('Topo: carregar hoje só os 300 sc do AC0005', /Carregar hoje [\d,]+ pal\. 300 sc · 1 carga/i.test(rs), rs);
 await p.goto(H.BASE); await H.dorme(3500); await p.evaluate(()=>__T.go('anlcgd')); await H.dorme(1500); await p.click('.cgd-dia[data-v="0"]'); await H.dorme(500);
 await p.click('tr.cgd-r[data-c="AC0005"]'); await H.dorme(800);
 const cs=await p.evaluate(()=>{ const j=document.querySelector('dialog#cgd-jan[open]'); return j?j.innerText.replace(/\s+/g,' '):'sem janela'; });
 ok('Cargas do dia: AC0005 hoje = 300 sc na carga (não 204) e mostra "já faturado 96"', /712202601[\s\S]*300 sc/.test(cs)&&/já faturado 96/.test(cs)&&!/712202601[^|]{0,80}204 sc/.test(cs), cs); /* 22/12: a janela agora traz a projeção da Análise (que usa o pendente), então só a linha da carga não pode ter 204 */
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
